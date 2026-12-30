# miwifi_router v1.6.3 本地补丁说明

本目录是对社区集成 [`tiejiang29/miwifi_router`](https://github.com/tiejiang29/miwifi_router) **v1.6.3** 的只读增强补丁，供本项目的仪表盘使用。补丁只调用路由器**只读接口**，不修改路由器任何设置，也不包含重启/关机接口调用。

## 一、改动清单

### 1. `const.py`

- `DEFAULT_SCAN_INTERVAL`：`10` → `2` 秒（实时速率更快刷新；注意 HA 集成配置项 `options.scan_interval` 会覆盖默认值，还需要把配置项也设为 2）。
- 新增常量：
  - `API_WIFI_CLIENTS = "/api/xqnetwork/wifi_connect_devices"`（设备信号与频段）
  - `API_WAN_INFO = "/api/xqnetwork/wan_info"`（外网连接信息）
  - `API_HOSTAP_MLO = "/api/xqnetwork/get_hostap_mlo"`（MLO / Wi-Fi 7 开关状态）

### 2. `api.py`

- `get_status()`：
  - 从 `/api/misystem/status` 解析 `uptime`（`upTime`）与 `temperature`。
  - 解析 `dev` 列表，带出每台设备的 `upspeed` / `downspeed` / 累计流量 / IP 等（用于设备级实时速率）。
- 新增 `get_wifi_clients()`：解析 `/api/xqnetwork/wifi_connect_devices` 返回的 `clients`（mac、wifiIndex、signal）。
- 新增 `get_wan_info()`：返回 WAN 连接状态、IP、网关、DNS、IPv6 等信息。
- 新增 `get_wifi_detail_all()`：解析双频 `bands`（SSID、band、channel、mode、encryption）。频段优先按信道判断（1~14 → 2.4G，≥36 → 5G），信道为 0（自动）时按 `wl1/wifi0`=2.4G、`wl0/wifi1`=5G 兜底。
- 新增 `get_hostap_mlo()`：只读 `/api/xqnetwork/get_hostap_mlo`，返回 `{enabled, supported}`。用于修正 BE6500 “Wi-Fi 7 硬件但固件单频段 `wifimode` 固定报 `11ax`” 的误判：MLO 未开启时双频实际跑 Wi-Fi 6，开启后才进入 Wi-Fi 7（802.11be）。
- `get_device_list()`：补充 `online_seconds`（取自 `statistics.online`，真实在线秒数）和 `wifi_dev`（`statistics.dev`，判断 2.4G/5G 的兜底）。

### 3. `coordinator.py`

- `MiWiFiRouterData` 增加 `extra` 缓存字典，用于放 `wifi_clients`、`wan`、`wifi`、`mlo`。`wifi_clients` 初始为 `None`，首次成功拉取后才变为字典，这样实体属性可以区分「还没拉到 Wi-Fi 列表」和「在线但不在 Wi-Fi 列表（= 有线）」。
- 轮询分层调整（本地补丁）：
  - 每个周期（2 秒）拉 `get_status()`，这是实时速率与设备级速率的数据来源。
  - `wifi_connect_devices`（信号/频段/判断有线）改为 **5 秒**一次；在线设备数量变化时会立刻刷新一次，避免新连上的 Wi-Fi 设备被短暂误判为有线。
  - `wan_info` 保持 **60 秒**一次；`wifi_detail_all` 与 `get_hostap_mlo` 共用独立的 60 秒计时（互不阻塞，失败也不会每 2 秒重试轰炸路由器）。
  - 设备列表保持 30 秒一次（在线数量变化时会立即触发一次）。
- `get_merged_devices()`：**始终使用 `status` 返回的每台设备速率**（`upspeed`/`downspeed`），不再只在设备列表速度为 0 时才覆盖。原因：`status` 每 2 秒拉一次，而 `device_list` 每 30 秒拉一次，原来设备级实时速率最多滞后 30 秒。

### 4. `device_tracker.py`

- 修复 `online_seconds` 取值：原来取 `self._dev_data.get("online", 0)`（部分接口返回 1，导致在线时长永远显示 1 秒），改为 `online_seconds` 字段并兜底 0。
- 新增额外属性：
  - `access`：接入方式，`wifi`（在 Wi-Fi 客户端列表中）或 `wired`（设备在线但不在 Wi-Fi 客户端列表中，判定为有线以太网接入）。
  - `band`：`2.4G` / `5G`（优先由 `wifi_connect_devices` 的 `wifiIndex` 判断，1=2.4G、2=5G；再用 `wifi_dev` 的 `wl1`/`wl0` 兜底，仅在非有线时使用）。
  - `signal_percent`：信号强度百分比（`signal / 127 * 100`，上限 100）。
  - `ssid`：设备连接的 Wi-Fi 名称（按频段从 Wi-Fi 详情匹配）。

### 5. `sensor.py`

- `online_devices` 传感器增加只读属性：
  - `uptime`：路由器运行时长（秒）。
  - `wan`：外网信息（连接类型、IPv4、网关、DNS 等，取自 `wan_info`）。
  - `wifi`：双频列表 `[{ssid, band, channel, mode, encryption, clients}]`（其中 `encryption` 与各频段在线设备数为本地补充）。
  - `mlo`：`{enabled, supported}`，来自 `get_hostap_mlo`，卡片据此显示「Wi-Fi 7」或「Wi-Fi 6 模式」并给出说明。

## 二、如何应用

### 方法 A：直接覆盖（最简单，推荐）

1. 先确认上游 `miwifi_router` v1.6.3 已安装并能正常工作。
2. 备份现有目录（示例）：

   ```bash
   cd /config/custom_components/miwifi_router
   cp -r . ~/miwifi_router_backup_$(date +%Y%m%d-%H%M%S)
   ```

3. 把本目录的 5 个文件复制到 `/config/custom_components/miwifi_router/`：

   ```bash
   cp const.py api.py coordinator.py device_tracker.py sensor.py /config/custom_components/miwifi_router/
   rm -rf /config/custom_components/miwifi_router/__pycache__
   ```

4. 重启 Home Assistant（1Panel：`docker restart 1Panel-home-assistant-NEGJ`；HAOS：设置 → 系统 → 重启）。
5. 把集成配置项 `scan_interval` 设为 2（见主 README 第 4 步）。

### 方法 B：使用补丁文件

在 HA 配置目录执行（需要原始 v1.6.3 未被改动）：

```bash
cd /config
patch -p1 --strip-trailing-cr < /path/to/miwifi_router_v1.6.3_local.patch
rm -rf custom_components/miwifi_router/__pycache__
```

`--strip-trailing-cr` 用于忽略 Windows/Unix 换行差异；如果 `patch` 提示已应用或偏移，说明你的文件版本与 v1.6.3 不一致，请改用手动合并。

## 三、应用后如何验证

1. 重启后到「设置 → 设备与服务 → MiWiFi Router」确认实体正常、没有报错。
2. 「开发者工具 → 状态」检查 `sensor.<你的路由器>_online_devices` 的属性中是否出现 `uptime`、`wan`、`wifi`、`mlo`（`wifi` 里应包含 `encryption`；`mlo` 应类似 `{"enabled": false, "supported": true}`，表示 BE6500 支持 Wi-Fi 7 但当前未开 MLO）。
3. 检查任意 `device_tracker.<设备>` 属性是否出现 `access`、`band`、`signal_percent`、`ssid`、`online_seconds`；其中 `access` 应为 `wifi` 或 `wired`，`wired` 的设备没有 `band`/`signal`。
4. 速率实体 `sensor.<你的路由器>_download_speed` 的 `last_updated` 大约每 2 秒有机会更新（实际可见数值变化约 5 秒一次，因为路由器接口 5 秒才刷新，见主 README）。

## 四、回滚

用方法 A 备份的目录覆盖回去，或重新从 HACS/上游仓库覆盖安装 `miwifi_router` v1.6.3，然后删除 `__pycache__` 并重启 HA。

## 五、注意

- 上游集成升级会直接覆盖本目录的文件，升级后需要重新打补丁。
- 本补丁不处理认证流程、登录加密算法，沿用上游实现。
- **切勿在探测脚本里请求 `/api/xqsystem/reboot` 等接口**——小米路由器这些接口是 GET 即可触发真实重启/关机的。
