# miwifi_router v1.6.3 本地增强补丁说明（数据增强 + 设备管控 v2.0）

本目录是对社区集成 [`tiejiang29/miwifi_router`](https://github.com/tiejiang29/miwifi_router) **v1.6.3** 的本地增强补丁，分两部分：

1. **只读数据增强**（v1.x）：让仪表盘拿到 WAN / Wi-Fi / 信号 / 接入方式 / MLO 等更完整的数据，并把实时轮询加快到 2 秒；
2. **设备管控**（v2.0 新增）：在 HA 里注册 6 个服务，支持单设备 QoS 限速、禁止 / 允许上网、流量配额（HA 软配额）、定时断网、QoS 总开关、TWT、MLO 开关，并由卡片提供完整操作界面。

> 安全边界：**轮询采集只调用只读接口**；**管控接口只会在你点击卡片按钮或调用 `miwifi_router.*` 服务时才会写入路由器**。补丁不包含、也不会调用 `/api/xqsystem/reboot`、`/shutdown`、`/reset` 等危险接口。

## 一、改动清单（8 个文件）

### 1. `const.py`

- `DEFAULT_SCAN_INTERVAL`：`10` → `2` 秒（实时速率更快刷新；注意 HA 集成配置项 `options.scan_interval` 会覆盖默认值，还需要把配置项也设为 2）。
- 新增只读接口常量：
  - `API_WIFI_CLIENTS = "/api/xqnetwork/wifi_connect_devices"`（设备信号与频段）
  - `API_WAN_INFO = "/api/xqnetwork/wan_info"`（外网连接信息）
  - `API_HOSTAP_MLO = "/api/xqnetwork/get_hostap_mlo"`（MLO / Wi-Fi 7 开关状态）
- 新增 v2.0 管控接口常量：
  - `API_QOS_INFO = "/api/misystem/qos_info"`、`API_QOS_LIMITS = "/api/misystem/qos_limits"`、`API_QOS_SWITCH = "/api/misystem/qos_switch"`
  - `API_MAC_FILTER = "/api/xqsystem/set_mac_filter"`
  - `API_TWT_GET = "/api/xqnetwork/get_twt"`、`API_TWT_SET = "/api/xqnetwork/set_twt"`、`API_HOSTAP_MLO_SET = "/api/xqnetwork/set_hostap_mlo"`

### 2. `api.py`

- `get_status()`：解析 `uptime`（`upTime`）与 `temperature`；解析 `dev` 列表带出每台设备的 `upspeed` / `downspeed` / 累计流量 / IP。
- `get_wifi_clients()`：解析 `/api/xqnetwork/wifi_connect_devices` 返回的 `clients`（mac、wifiIndex、signal）。
- `get_wan_info()`：返回 WAN 连接状态、IP、网关、DNS、IPv6 等。
- `get_wifi_detail_all()`：解析双频 `bands`（SSID、band、channel、mode、encryption）。频段优先按信道判断（1~14 → 2.4G，≥36 → 5G），信道为 0 时按 `wl1/wifi0`=2.4G、`wl0/wifi1`=5G 兜底。
- `get_hostap_mlo()`：只读 `/api/xqnetwork/get_hostap_mlo`，返回 `{enabled, supported}`。
- `get_device_list()`：补充 `online_seconds`、`wifi_dev`，并保留每台设备的 `authority`（`wan: 1/0` 表示是否允许访问外网）。
- **v2.0 新增管控方法**：
  - `get_qos_info()`：解析 `qos_info` 返回 `{on, mode, devices: {MAC: {name, ip, type, online, up, down, upspeed, downspeed}}}`（`up/down` 单位 KB/s，0 = 不限）。
  - `set_qos_limit(mac, up_kbps, down_kbps)`：先 `GET qos_info` **回读整表**，只替换目标 MAC 的 `maxup/maxdown`，再 `POST /api/misystem/qos_limits`（`data=<JSON 数组>`）；因为该接口要求整表提交，回读可避免覆盖其他设备的限速。
  - `set_qos_switch(enabled)`：`GET /api/misystem/qos_switch?on=0|1`。
  - `set_mac_filter(mac, allow)`：`GET /api/xqsystem/set_mac_filter?mac=<MAC>&wan=1|0`（禁止上网后设备仍可访问路由器后台与局域网）。
  - `get_twt()` / `set_twt(enabled)`、`set_mlo(enabled)`：TWT 与 MLO 多链路开关（关闭 / 开启 MLO 会重启 Wi-Fi 模块）。
  - `_api_request(method, endpoint, params, data)`：带 401/403 与业务 code 401 自动重新登录的请求封装，沿用原有 `stok` 机制。

### 3. `coordinator.py`

- `MiWiFiRouterData.extra` 缓存：`wifi_clients`、`wan`、`wifi`、`mlo`，v2.0 新增 `qos`、`twt`。
- 轮询分层：
  - 每周期（2 秒）拉 `get_status()`；
  - `wifi_connect_devices` **5 秒**一次（在线数变化时立刻刷新）；
  - `wan_info` 60 秒；`wifi_detail_all` 与 `get_hostap_mlo` 共用独立 60 秒计时；
  - **v2.0：`qos_info` 与 `get_twt` 每 30 秒拉一次**（失败不影响其它轮询，`finally` 节流避免 2 秒重试轰炸路由器）；
  - 设备列表 30 秒一次（在线数量变化或管控状态变化时立即触发，见 `control.py` 的 `_notify(force_device_poll=True)`）。
- `get_merged_devices()`：始终使用 `status` 返回的每台设备速率（`upspeed`/`downspeed`），避免设备级实时速率滞后 30 秒。

### 4. `control.py`（v2.0 新增，约 600 行）

`MiWiFiControlManager(hass, entry, coordinator)`，负责所有“需要记住 + 自动执行”的策略：

- **持久化**：`Store(hass, 1, "miwifi_router.control")` → `.storage/miwifi_router.control`，保存 `quotas`（每 MAC 的 `daily_gb` / `monthly_gb`）、`schedules`（`enabled` / `days[0..6]` / `start` / `end`）、`auto_blocked`（自动断网标记）。
- **用量统计**：从 HA 实体注册表找到每台设备的累计下载 / 上传传感器，调用 `recorder.statistics_during_period` 计算今日（5 分钟统计）与本月（日统计）已用字节，按传感器 `unit_of_measurement` 用 `TOTAL_UNIT_FACTORS` 换算为字节。
- **自动策略循环**：`async_track_time_interval(..., 30s)` 执行 `async_tick`：
  - 有配额 / 定时 / 自动断网标记的设备会刷新用量并判断是否超出日配额、月配额或处于定时时段（支持跨午夜）；
  - 状态变化时调用 `api.set_mac_filter(mac, False/True)`，同步本地设备列表里的 `authority.wan`，保存存储并强制 coordinator 立即刷新设备列表，使实体属性尽快反映；
  - 服务调用（设配额 / 设定时 / 允许上网等）会立即触发一次 tick，无需等 30 秒。
- **`summary()`**：生成每台设备的策略快照，供 `sensor` 的 `control` 属性与卡片使用：`{name, wan_allowed, qos_up, qos_down, daily_gb, monthly_gb, schedule, day_bytes, month_bytes, auto_blocked, block_reason}`。
- **服务实现与注册**（见下表）。

### 5. `__init__.py`

- 在 `async_setup_entry` 中创建并启动 `MiWiFiControlManager`（`async_load` → `coordinator.control = manager` → `async_register_services` → `async_start`），卸载时 `async_stop` 停止定时器。

### 6. `device_tracker.py`

- 修复 `online_seconds` 取值（原来取 `online` 恒为 1 秒，改为 `online_seconds`）。
- 新增额外属性：`access`（`wifi`/`wired`）、`band`（`2.4G`/`5G`）、`signal_percent`、`ssid`；v2.0 增加 `wan_allowed`、`qos_up`、`qos_down`。

### 7. `sensor.py`

- `online_devices` 传感器增加只读属性：
  - `uptime`、`wan`、`wifi`、`mlo`（v1.x）
  - **v2.0**：`qos: {on, mode, limits: {MAC: {up, down}}}`、`twt: {enabled}`、`control: manager.summary()`（每台设备完整策略快照）。属性写入有 try/except 保护，异常不会影响实体状态更新。

### 8. `services.yaml`（v2.0 新增）

- 为 6 个服务提供中文名称、描述与字段选择器（`text` / `number` / `boolean` / `select`），让 HA 开发者工具与服务界面可读，并消除日志里的 `Failed to load services.yaml` 报错。

## 二、新增 Home Assistant 服务（domain: `miwifi_router`）

| 服务 | 字段 | 说明 |
| --- | --- | --- |
| `set_qos_limit` | `mac`、`up_kbps`（0–1e8）、`down_kbps`（0–1e8） | 单设备限速，单位 **KB/s**，0 = 不限；回读整表后只改目标设备 |
| `set_qos_switch` | `enabled` | QoS 智能限速总开关 |
| `set_internet_access` | `mac`、`allow` | 允许 / 禁止该设备访问外网（MAC 过滤） |
| `set_quota` | `macs`（列表）、`daily_gb`、`monthly_gb`（默认 0） | 设置 / 清除流量配额；`daily_gb=0` 且 `monthly_gb=0` 表示清除该设备配额；超出后自动禁止上网，次日 / 次月自动恢复 |
| `set_schedule` | `mac`、`enabled`、`days`（0–6，周一=0，默认空=每天）、`start`（默认 `22:00`）、`end`（默认 `07:00`） | 设置定时断网时段（支持跨午夜）；`enabled=false` 关闭定时 |
| `set_wifi_feature` | `feature`（`mlo` / `twt`）、`enabled` | MLO 多链路（Wi-Fi 7）/ TWT 目标唤醒开关；**切换 MLO 会重启 Wi-Fi 模块** |

服务支持在 HA 自动化 / 脚本里调用，例如：

```yaml
service: miwifi_router.set_qos_limit
data:
  mac: "1C:42:7D:3F:8C:17"
  up_kbps: 100
  down_kbps: 500
```

或给某台设备设置每日 5 GB 配额：

```yaml
service: miwifi_router.set_quota
data:
  macs: ["1C:42:7D:3F:8C:17"]
  daily_gb: 5
  monthly_gb: 0
```

## 三、自动断网与恢复规则

- **自动断网**（`auto_blocked`）只会发生在：日配额已用完（`block_reason: quota_daily`）、月配额已用完（`quota_monthly`）、处于定时时段（`schedule`）。触发时调用 `set_mac_filter(mac, False)`。
- **自动恢复**：配额类在用量归零（次日 / 次月）后自动 `set_mac_filter(mac, True)`；定时类离开时段后自动恢复。手动「允许上网」会清除 `auto_blocked`，但如果配额 / 定时条件仍满足，下一次 30 秒检查会重新禁止（卡片会给出黄色提示）。
- **手动禁止上网**不会自动恢复，也不会被自动引擎解除；需手动点「允许上网」或「清除策略」。
- **清除策略**（卡片按钮）等价于对设备所有 MAC 依次执行：限速 0/0 → 允许上网 → 关闭定时，再清除配额。

## 四、如何应用

### 方法 A：直接覆盖（最简单，推荐）

1. 先确认上游 `miwifi_router` v1.6.3 已安装并能正常工作。
2. 备份现有目录（示例）：

   ```bash
   cd /config/custom_components/miwifi_router
   cp -r . ~/miwifi_router_backup_$(date +%Y%m%d-%H%M%S)
   ```

3. 把本目录的 8 个文件复制到 `/config/custom_components/miwifi_router/`：

   ```bash
   cd /config/custom_components/miwifi_router
   cp const.py api.py coordinator.py control.py __init__.py device_tracker.py sensor.py services.yaml .
   rm -rf __pycache__
   ```

4. 重启 Home Assistant（1Panel：`docker restart 1Panel-home-assistant-NEGJ`；HAOS：设置 → 系统 → 重启）。
5. 把集成配置项 `scan_interval` 设为 2（见主 README 第 4 步）。

### 方法 B：使用补丁文件

在 HA 配置目录执行（需要原始 v1.6.3 未被改动）：

```bash
cd /config
sudo patch -p1 --strip-trailing-cr < /path/to/integration_patch/miwifi_router_v1.6.3_local.patch
sudo rm -rf custom_components/miwifi_router/__pycache__
# 重启 Home Assistant
```

补丁相对上游 v1.6.3 的 8 个文件改动均已验证可干净应用（`patch -p1 --dry-run` 通过，产物与本目录 8 个文件逐字节一致）。

## 五、回滚

- 方法 A：用备份目录覆盖回去并重启 HA：

  ```bash
  rm -rf /config/custom_components/miwifi_router
  cp -r ~/miwifi_router_backup_<时间戳> /config/custom_components/miwifi_router
  ```

- 回滚后卡片（v2.0）里的设备管控会提示服务不存在 / 不支持；仪表盘的流量监控、设备详情等只读功能仍可正常使用。
- `.storage/miwifi_router.control` 只是策略存储，可保留或删除（删除后配额 / 定时 / 自动断网标记清空；已下发到路由器的限速 / 禁网不会自动恢复，请先「清除策略」或在路由器后台恢复）。

## 六、验证记录（真实环境）

- 环境：小米 BE6500（RN02，固件 1.0.64）+ 树莓派 5（HA 2026.11.1，1Panel Docker）。
- 服务：`GET /api/services` 确认 6 个服务均已注册。
- 设备管控全流程通过真实 HA 界面（浏览器自动化点击卡片弹窗）验证：限速设置 / 恢复、禁止上网 / 恢复、配额触发自动断网 / 清除后自动恢复、定时断网启用 / 关闭、QoS 开关关 / 开、TWT 开 / 关、MLO 关闭二次确认 / 取消、清除策略；并核对路由器 `qos_info`、`device_list.authority.wan`、`get_twt`、`get_hostap_mlo` 状态全部恢复初始值。
- 测试结束后所有测试策略均已清除，未改动路由器的长期设置（QoS on=1、模式=3、MLO 开启、TWT 关闭）。
