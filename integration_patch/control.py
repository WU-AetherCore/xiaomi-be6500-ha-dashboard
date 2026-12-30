"""Local control engine for the MiWiFi Router integration (patch v2).

Adds router-backed control features on top of the read-only dashboard data:

* Per-device QoS speed limits (router native, KB/s, 0 = unlimited)
* Per-device internet access allow/block (router native, authority.wan)
* Per-device daily / monthly traffic quotas enforced by HA:
  \"soft cap\" — when usage (from HA recorder long-term statistics, the same
  numbers the dashboard shows) reaches the quota, the device is blocked with
  the router's set_mac_filter API; it is unblocked automatically next period.
* Per-device off-schedule (定时断网): block inside a weekday/time window.
* Global QoS switch and Wi-Fi toggles (MLO / TWT).

Everything is exposed as HA services and persisted in .storage/miwifi_router_control.
"""

from __future__ import annotations

import asyncio
import logging
import time
from datetime import datetime, timedelta
from typing import Any

import voluptuous as vol

from homeassistant.components.recorder import get_instance
from homeassistant.components.recorder.statistics import statistics_during_period
from homeassistant.config_entries import ConfigEntry
from homeassistant.core import HomeAssistant, ServiceCall, SupportsResponse
from homeassistant.exceptions import HomeAssistantError
from homeassistant.helpers import config_validation as cv
from homeassistant.helpers import entity_registry as er
from homeassistant.helpers.event import async_track_time_interval
from homeassistant.helpers.storage import Store
from homeassistant.util import dt as dt_util

from .const import DOMAIN, TOTAL_UNIT_FACTORS
from .coordinator import MiWiFiCoordinator

_LOGGER = logging.getLogger(__name__)

STORAGE_KEY = f"{DOMAIN}.control"
STORAGE_VERSION = 1

SERVICE_SET_QOS_LIMIT = "set_qos_limit"
SERVICE_SET_QOS_SWITCH = "set_qos_switch"
SERVICE_SET_INTERNET_ACCESS = "set_internet_access"
SERVICE_SET_QUOTA = "set_quota"
SERVICE_SET_SCHEDULE = "set_schedule"
SERVICE_SET_WIFI_FEATURE = "set_wifi_feature"

GB_BYTES = 1_000_000_000.0
HHMM = vol.Match(r"^([01]\d|2[0-3]):[0-5]\d$")


def _clean_mac(value: Any) -> str:
    return str(value or "").strip().upper()


def _parse_hhmm(text: Any) -> int | None:
    try:
        h, m = str(text).split(":")
        hh, mm = int(h), int(m)
        if 0 <= hh <= 23 and 0 <= mm <= 59:
            return hh * 60 + mm
    except Exception:  # noqa: BLE001
        pass
    return None


def _sum_change(rows: Any) -> float:
    total = 0.0
    if not rows:
        return total
    for row in rows:
        try:
            if isinstance(row, dict):
                total += float(row.get("change") or 0)
            else:
                total += float(getattr(row, "change", 0) or 0)
        except (TypeError, ValueError):
            continue
    return total


class MiWiFiControlManager:
    """Stores per-device policies and enforces them on the router."""

    def __init__(self, hass: HomeAssistant, entry: ConfigEntry, coordinator: MiWiFiCoordinator) -> None:
        self.hass = hass
        self.entry = entry
        self.coordinator = coordinator
        self._store: Store = Store(hass, STORAGE_VERSION, STORAGE_KEY)
        self.quotas: dict[str, dict[str, float]] = {}
        self.schedules: dict[str, dict[str, Any]] = {}
        self.auto_blocked: dict[str, bool] = {}
        self.usage: dict[str, dict[str, Any]] = {}
        self._loaded = False
        self._lock = asyncio.Lock()
        self._last_usage_poll = 0.0
        self._usage_day = ""
        self._unsub_timer = None

    # ---------------- persistence ----------------

    async def async_load(self) -> None:
        data = await self._store.async_load() or {}
        self.quotas = {}
        for mac, q in (data.get("quotas") or {}).items():
            if not isinstance(q, dict):
                continue
            self.quotas[_clean_mac(mac)] = {
                "daily_gb": max(0.0, float(q.get("daily_gb", 0) or 0)),
                "monthly_gb": max(0.0, float(q.get("monthly_gb", 0) or 0)),
            }
        self.schedules = {}
        for mac, s in (data.get("schedules") or {}).items():
            if not isinstance(s, dict):
                continue
            self.schedules[_clean_mac(mac)] = {
                "enabled": bool(s.get("enabled")),
                "days": [int(d) for d in (s.get("days") or []) if str(d).isdigit() and 0 <= int(d) <= 6],
                "start": str(s.get("start", "22:00")),
                "end": str(s.get("end", "07:00")),
            }
        self.auto_blocked = {
            _clean_mac(mac): True for mac, flag in (data.get("auto_blocked") or {}).items() if flag
        }
        self._loaded = True
        _LOGGER.info(
            "MiWiFi control loaded: %d quota(s), %d schedule(s), %d auto-blocked",
            len(self.quotas), len(self.schedules), len(self.auto_blocked),
        )

    async def async_save(self) -> None:
        await self._store.async_save({
            "quotas": self.quotas,
            "schedules": self.schedules,
            "auto_blocked": self.auto_blocked,
        })

    async def async_start(self) -> None:
        if not self._loaded:
            await self.async_load()
        self._unsub_timer = async_track_time_interval(
            self.hass, self.async_tick, timedelta(seconds=30)
        )
        self.hass.async_create_task(self.async_tick())

    async def async_stop(self) -> None:
        if self._unsub_timer:
            self._unsub_timer()
            self._unsub_timer = None

    # ---------------- usage (HA recorder statistics) ----------------

    def _entity_ids_for(self, mac: str) -> tuple[str | None, str | None]:
        host = self.coordinator.api._host
        registry = er.async_get(self.hass)
        dl = registry.async_get_entity_id(
            "sensor", DOMAIN, f"{host}_device_{mac}_device_download_total"
        )
        ul = registry.async_get_entity_id(
            "sensor", DOMAIN, f"{host}_device_{mac}_device_upload_total"
        )
        return dl, ul

    async def _refresh_usage(self, now: datetime) -> None:
        tracked = set(self.quotas) | set(self.schedules) | set(self.auto_blocked)
        all_ids: set[str] = set()
        id_map: dict[str, tuple[str | None, str | None]] = {}
        for mac in tracked:
            dl, ul = self._entity_ids_for(mac)
            id_map[mac] = (dl, ul)
            if dl:
                all_ids.add(dl)
            if ul:
                all_ids.add(ul)
        if not all_ids:
            _LOGGER.debug("Quota usage: no entity ids resolved for %s (map=%s)", tracked, id_map)
            return
        day_start = dt_util.start_of_local_day(now)
        month_start = dt_util.start_of_local_day(now.replace(day=1))
        try:
            day_rows = await get_instance(self.hass).async_add_executor_job(
                statistics_during_period,
                self.hass, day_start, now, all_ids, "5minute", None, {"change"},
            )
            month_rows: dict[str, Any] = {}
            if month_start < day_start:
                month_rows = await get_instance(self.hass).async_add_executor_job(
                    statistics_during_period,
                    self.hass, month_start, day_start, all_ids, "day", None, {"change"},
                )
        except Exception as err:  # noqa: BLE001 - stats may be unavailable during startup
            _LOGGER.debug("Quota usage query failed: %s", err)
            return
        day_key = now.strftime("%Y-%m-%d")
        month_key = now.strftime("%Y-%m")

        def _factor(entity_id: str | None) -> float:
            """Recorder 'change' is in the sensor's native unit (B / kB / GB ...)."""
            if not entity_id:
                return 1.0
            state = self.hass.states.get(entity_id)
            unit = (state.attributes.get("unit_of_measurement") if state else "") or "B"
            return float(TOTAL_UNIT_FACTORS.get(unit, 1.0))

        for mac, (dl, ul) in id_map.items():
            today = 0.0
            if dl:
                today += _sum_change((day_rows or {}).get(dl)) * _factor(dl)
            if ul:
                today += _sum_change((day_rows or {}).get(ul)) * _factor(ul)
            month = today
            if dl:
                month += _sum_change((month_rows or {}).get(dl)) * _factor(dl)
            if ul:
                month += _sum_change((month_rows or {}).get(ul)) * _factor(ul)
            self.usage[mac] = {
                "day": day_key,
                "month": month_key,
                "day_bytes": int(max(0.0, today)),
                "month_bytes": int(max(0.0, month)),
                "updated": time.time(),
            }

    # ---------------- policy evaluation ----------------

    def _in_off_window(self, sched: dict[str, Any], now: datetime) -> bool:
        days = {int(d) for d in (sched.get("days") or [])}
        if not days:
            return False
        start = _parse_hhmm(sched.get("start"))
        end = _parse_hhmm(sched.get("end"))
        if start is None or end is None or start == end:
            return False
        cur = now.hour * 60 + now.minute
        today = now.weekday()  # Monday=0 .. Sunday=6
        if start < end:
            return today in days and start <= cur < end
        # window crosses midnight: days refer to the day the window starts
        if cur >= start:
            return today in days
        if cur < end:
            return ((today - 1) % 7) in days
        return False

    def _block_reason(self, mac: str, now: datetime) -> str:
        q = self.quotas.get(mac) or {}
        u = self.usage.get(mac) or {}
        daily = float(q.get("daily_gb", 0) or 0)
        monthly = float(q.get("monthly_gb", 0) or 0)
        if daily > 0 and u.get("day") == now.strftime("%Y-%m-%d") and u.get("day_bytes", 0) >= daily * GB_BYTES:
            return "quota_daily"
        if monthly > 0 and u.get("month") == now.strftime("%Y-%m") and u.get("month_bytes", 0) >= monthly * GB_BYTES:
            return "quota_monthly"
        sched = self.schedules.get(mac) or {}
        if sched.get("enabled") and self._in_off_window(sched, now):
            return "schedule"
        return ""

    def _devices(self) -> dict[str, dict[str, Any]]:
        return getattr(self.coordinator.router_data, "devices", {}) or {}

    def _is_allowed(self, mac: str) -> bool:
        dev = self._devices().get(mac) or {}
        auth = dev.get("authority")
        if isinstance(auth, dict):
            return str(auth.get("wan", 1)) != "0"
        return True

    def _set_local_allowed(self, mac: str, allow: bool) -> None:
        """Mirror router authority locally (merged devices + raw device_list)."""
        val = 1 if allow else 0
        devices = self._devices()
        dev = devices.get(mac)
        if isinstance(dev, dict):
            auth = dev.get("authority")
            auth = dict(auth) if isinstance(auth, dict) else {}
            auth["wan"] = val
            dev["authority"] = auth
        raw = getattr(self.coordinator.router_data, "device_list", {}) or {}
        for item in raw.get("dev") or []:
            if isinstance(item, dict) and str(item.get("mac", "")).upper() == mac:
                auth = item.get("authority")
                auth = dict(auth) if isinstance(auth, dict) else {}
                auth["wan"] = val
                item["authority"] = auth

    # ---------------- summary for entities / dashboard ----------------

    def summary(self) -> dict[str, dict[str, Any]]:
        now = dt_util.now()
        extra = getattr(self.coordinator.router_data, "extra", {}) or {}
        qos_devs = ((extra.get("qos") or {}).get("devices") or {})
        macs = set(self._devices()) | set(qos_devs) | set(self.quotas) | set(self.schedules)
        out: dict[str, dict[str, Any]] = {}
        for mac in sorted(macs):
            dev = self._devices().get(mac) or {}
            qdev = qos_devs.get(mac) or {}
            q = self.quotas.get(mac) or {}
            s = self.schedules.get(mac) or {}
            u = self.usage.get(mac) or {}
            day_ok = u.get("day") == now.strftime("%Y-%m-%d")
            month_ok = u.get("month") == now.strftime("%Y-%m")
            out[mac] = {
                "name": dev.get("name") or qdev.get("name") or mac,
                "wan_allowed": self._is_allowed(mac),
                "qos_up": round(float(qdev.get("up", 0) or 0), 2),
                "qos_down": round(float(qdev.get("down", 0) or 0), 2),
                "daily_gb": round(float(q.get("daily_gb", 0) or 0), 6),
                "monthly_gb": round(float(q.get("monthly_gb", 0) or 0), 6),
                "schedule": {
                    "enabled": bool(s.get("enabled")),
                    "days": list(s.get("days") or []),
                    "start": str(s.get("start", "")),
                    "end": str(s.get("end", "")),
                },
                "day_bytes": int(u.get("day_bytes", 0) or 0) if day_ok else 0,
                "month_bytes": int(u.get("month_bytes", 0) or 0) if month_ok else 0,
                "auto_blocked": bool(self.auto_blocked.get(mac)),
                "block_reason": self._block_reason(mac, now),
            }
        return out

    # ---------------- enforcement ----------------

    async def async_tick(self, now: Any = None) -> None:
        async with self._lock:
            await self._async_tick_locked()

    async def _async_tick_locked(self) -> None:
        if not self._loaded:
            await self.async_load()
        now = dt_util.now()
        tracked = sorted(set(self.quotas) | set(self.schedules) | set(self.auto_blocked))
        if not tracked:
            return
        day_key = now.strftime("%Y-%m-%d")
        if (
            time.time() - self._last_usage_poll >= 55
            or self._usage_day != day_key
            or not self.usage
        ):
            await self._refresh_usage(now)
            self._last_usage_poll = time.time()
            self._usage_day = day_key

        state_changed = False
        api = self.coordinator.api
        for mac in tracked:
            reason = self._block_reason(mac, now)
            want_block = bool(reason)
            cur_auto = bool(self.auto_blocked.get(mac))
            allowed = self._is_allowed(mac)
            try:
                if want_block:
                    if not cur_auto:
                        if allowed:
                            await api.set_mac_filter(mac, False)
                            self.auto_blocked[mac] = True
                            self._set_local_allowed(mac, False)
                            state_changed = True
                            _LOGGER.info("Auto-blocked %s (%s)", mac, reason)
                    elif allowed:
                        # Someone unblocked it manually but policy is still active
                        await api.set_mac_filter(mac, False)
                        self._set_local_allowed(mac, False)
                elif cur_auto:
                    await api.set_mac_filter(mac, True)
                    self.auto_blocked.pop(mac, None)
                    self._set_local_allowed(mac, True)
                    state_changed = True
                    _LOGGER.info("Auto-unblocked %s (policy no longer active)", mac)
            except Exception as err:  # noqa: BLE001 - retry next tick
                _LOGGER.warning("Auto access control failed for %s: %s", mac, err)

        if state_changed:
            await self.async_save()
            await self._notify(force_device_poll=True)
        else:
            # Keep dashboard quota attributes fresh (usage is recomputed every ~60s)
            self.coordinator.async_update_listeners()

    async def _notify(self, force_device_poll: bool = False) -> None:
        if force_device_poll:
            # Force the next coordinator update to re-read the device list (authority.wan)
            self.coordinator._last_device_poll = 0
        self.coordinator.async_update_listeners()
        self.hass.async_create_task(self.coordinator.async_request_refresh())

    # ---------------- service implementations ----------------

    async def async_set_qos_limit(self, mac: str, up_kbps: float, down_kbps: float) -> dict[str, Any]:
        mac = _clean_mac(mac)
        result = await self.coordinator.api.set_qos_limit(mac, up_kbps, down_kbps)
        extra = self.coordinator.router_data.extra
        qos = extra.setdefault("qos", {"on": True, "mode": 3, "devices": {}})
        devs = qos.setdefault("devices", {})
        info = devs.setdefault(mac, {})
        info["up"] = round(float(up_kbps), 2)
        info["down"] = round(float(down_kbps), 2)
        await self._notify()
        return result

    async def async_set_qos_switch(self, enabled: bool) -> dict[str, Any]:
        result = await self.coordinator.api.set_qos_switch(enabled)
        qos = self.coordinator.router_data.extra.setdefault("qos", {"devices": {}})
        qos["on"] = bool(enabled)
        await self._notify()
        return result

    async def async_set_internet_access(self, mac: str, allow: bool) -> dict[str, Any]:
        mac = _clean_mac(mac)
        result = await self.coordinator.api.set_mac_filter(mac, allow)
        self._set_local_allowed(mac, allow)
        if allow:
            # Clear auto flag; if a quota / schedule is still active the next tick re-blocks.
            if self.auto_blocked.pop(mac, None):
                await self.async_save()
        else:
            # A manual block is not managed by the auto engine (won't auto-unblock).
            if self.auto_blocked.pop(mac, None):
                await self.async_save()
        await self._notify(force_device_poll=True)
        return result

    async def async_set_quota(self, macs: list[str], daily_gb: float, monthly_gb: float) -> None:
        for raw in macs:
            mac = _clean_mac(raw)
            if not mac:
                continue
            if daily_gb <= 0 and monthly_gb <= 0:
                self.quotas.pop(mac, None)
            else:
                self.quotas[mac] = {
                    "daily_gb": round(max(0.0, float(daily_gb)), 8),
                    "monthly_gb": round(max(0.0, float(monthly_gb)), 8),
                }
        await self.async_save()
        self._last_usage_poll = 0
        await self.async_tick()
        await self._notify()

    async def async_set_schedule(
        self, mac: str, enabled: bool, days: list[int], start: str, end: str
    ) -> None:
        mac = _clean_mac(mac)
        self.schedules[mac] = {
            "enabled": bool(enabled),
            "days": sorted({int(d) for d in days if 0 <= int(d) <= 6}),
            "start": str(start),
            "end": str(end),
        }
        await self.async_save()
        await self.async_tick()
        await self._notify()

    async def async_set_wifi_feature(self, feature: str, enabled: bool) -> dict[str, Any]:
        extra = self.coordinator.router_data.extra
        if feature == "twt":
            result = await self.coordinator.api.set_twt(enabled)
            extra["twt"] = {"enabled": bool(enabled)}
        elif feature == "mlo":
            result = await self.coordinator.api.set_mlo(enabled)
            old = extra.get("mlo") or {}
            extra["mlo"] = {"enabled": bool(enabled), "supported": bool(old.get("supported", True))}
        else:
            raise HomeAssistantError(f"不支持的 Wi-Fi 选项: {feature}")
        await self._notify()
        return result


# ------------------------------------------------------------------ #
# Service registration
# ------------------------------------------------------------------ #

def _manager(hass: HomeAssistant) -> MiWiFiControlManager:
    for value in (hass.data.get(DOMAIN) or {}).values():
        mgr = getattr(value, "control", None)
        if isinstance(mgr, MiWiFiControlManager):
            return mgr
    raise HomeAssistantError("MiWiFi Router 集成尚未加载完成")


async def async_register_services(hass: HomeAssistant) -> None:
    """Register control services once per HA instance."""
    if hass.services.has_service(DOMAIN, SERVICE_SET_QOS_LIMIT):
        return

    async def handle_qos_limit(call: ServiceCall) -> dict[str, Any]:
        mgr = _manager(hass)
        try:
            return await mgr.async_set_qos_limit(
                call.data["mac"], float(call.data["up_kbps"]), float(call.data["down_kbps"])
            )
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"设置限速失败: {err}") from err

    async def handle_qos_switch(call: ServiceCall) -> dict[str, Any]:
        mgr = _manager(hass)
        try:
            return await mgr.async_set_qos_switch(bool(call.data["enabled"]))
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"切换 QoS 失败: {err}") from err

    async def handle_internet_access(call: ServiceCall) -> dict[str, Any]:
        mgr = _manager(hass)
        try:
            return await mgr.async_set_internet_access(call.data["mac"], bool(call.data["allow"]))
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"设置上网权限失败: {err}") from err

    async def handle_quota(call: ServiceCall) -> dict[str, Any]:
        mgr = _manager(hass)
        daily = float(call.data.get("daily_gb", 0) or 0)
        monthly = float(call.data.get("monthly_gb", 0) or 0)
        try:
            await mgr.async_set_quota(list(call.data["macs"]), daily, monthly)
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"设置流量配额失败: {err}") from err
        return {"ok": True, "daily_gb": daily, "monthly_gb": monthly}

    async def handle_schedule(call: ServiceCall) -> dict[str, Any]:
        mgr = _manager(hass)
        try:
            await mgr.async_set_schedule(
                call.data["mac"],
                bool(call.data.get("enabled", False)),
                list(call.data.get("days", [])),
                call.data.get("start", "22:00"),
                call.data.get("end", "07:00"),
            )
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"设置定时断网失败: {err}") from err
        return {"ok": True}

    async def handle_wifi_feature(call: ServiceCall) -> dict[str, Any]:
        mgr = _manager(hass)
        try:
            return await mgr.async_set_wifi_feature(call.data["feature"], bool(call.data["enabled"]))
        except Exception as err:  # noqa: BLE001
            raise HomeAssistantError(f"设置 Wi-Fi 选项失败: {err}") from err

    hass.services.async_register(
        DOMAIN, SERVICE_SET_QOS_LIMIT, handle_qos_limit,
        schema=vol.Schema({
            vol.Required("mac"): cv.string,
            vol.Required("up_kbps"): vol.All(vol.Coerce(float), vol.Range(min=0, max=100000000)),
            vol.Required("down_kbps"): vol.All(vol.Coerce(float), vol.Range(min=0, max=100000000)),
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_QOS_SWITCH, handle_qos_switch,
        schema=vol.Schema({vol.Required("enabled"): cv.boolean}),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_INTERNET_ACCESS, handle_internet_access,
        schema=vol.Schema({
            vol.Required("mac"): cv.string,
            vol.Required("allow"): cv.boolean,
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_QUOTA, handle_quota,
        schema=vol.Schema({
            vol.Required("macs"): vol.All(cv.ensure_list, [cv.string]),
            vol.Optional("daily_gb", default=0): vol.All(vol.Coerce(float), vol.Range(min=0, max=1000000)),
            vol.Optional("monthly_gb", default=0): vol.All(vol.Coerce(float), vol.Range(min=0, max=1000000)),
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_SCHEDULE, handle_schedule,
        schema=vol.Schema({
            vol.Required("mac"): cv.string,
            vol.Required("enabled"): cv.boolean,
            vol.Optional("days", default=[]): vol.All(cv.ensure_list, [vol.All(vol.Coerce(int), vol.Range(min=0, max=6))]),
            vol.Optional("start", default="22:00"): HHMM,
            vol.Optional("end", default="07:00"): HHMM,
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    hass.services.async_register(
        DOMAIN, SERVICE_SET_WIFI_FEATURE, handle_wifi_feature,
        schema=vol.Schema({
            vol.Required("feature"): vol.In(["mlo", "twt"]),
            vol.Required("enabled"): cv.boolean,
        }),
        supports_response=SupportsResponse.OPTIONAL,
    )
    _LOGGER.info("MiWiFi control services registered")
