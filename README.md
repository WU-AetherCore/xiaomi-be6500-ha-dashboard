# 小米 BE6500 + Home Assistant 家庭网络流量监控面板

> 用一台树莓派 5 + 小米 BE6500（Wi-Fi 7 路由器）+ Home Assistant，自建一个**深色、可交互、数据永久保留**的家庭网络流量监控大屏。
> 不依赖云服务，所有数据都在家里的局域网设备上；实时速率约 **2 秒级刷新**（路由器接口本身 5 秒更新一次，见下文说明）。

![仪表盘预览](docs/preview-dashboard.png)

## 目录

- [功能特性](#功能特性)
- [实际使用的硬件与软件环境](#实际使用的硬件与软件环境)
- [工作原理](#工作原理)
- [效果截图](#效果截图)
- [零部署预览](#零部署预览不需要-home-assistant)
- [完整部署步骤](#完整部署步骤)
- [自定义与实体对应关系](#自定义与实体对应关系)
- [路由器接口与已知限制](#路由器接口与已知限制)
- [数据准确性、断电与重启](#数据准确性断电与重启)
- [常见问题 FAQ](#常见问题-faq)
- [目录结构](#目录结构)
- [致谢与许可](#致谢与许可)

---

## 功能特性

- **4 个 KPI 卡片**：当前范围下载总量、上传总量（带环比上期 ↑/↓%、日均、迷你走势），以及实时下载/上传速率（带近 1 小时峰值）。
- **流量趋势图**：面积图 / 柱状图可切换；鼠标悬浮（桌面）或点按（触屏）显示当前时间点的下载、上传数值；支持今日按小时、本周/本月按天、今年按月，以及近 7 天 / 30 天 / 90 天 / 6 个月 / 8 个月 / 1 年 / 2 年 / 5 年 / 7 年 / 全部。
- **自定义日期范围**：开始日期 ~ 结束日期自由选择（≤120 天按天，更长按月，同一天按小时）。
- **设备流量排行**：下载/上传切换，前 5 / 前 8 / 全部，点击设备联动所有图表。
- **设备明细卡**：每台设备的总流量、下载/上传拆分、占比、实时速率、在线绿点、**明确的接入方式标签（5G Wi-Fi / 2.4G Wi-Fi / 有线）**、IP、信号百分比、在线时长。
- **设备重命名**：点击设备名旁的 ✎ 可自定义名称，改名后设备明细、实时在线、设备排行、趋势图标题、设备详情与 CSV 导出全部同步；并保存到 HA 账号，换浏览器/手机打开同样生效。
- **设备详情页（双击进入）**：双击任意设备卡片或实时在线卡片进入该设备的独立详情页——顶部 5 张汇总卡（今日 / 本周 / 本月 / 今年 / 累计，可按范围点击切换）、主曲线/柱状图、近 12 个月流量柱状图、设备信息（在线状态、接入方式、IP、MAC、信号、在线时长、数据起点）；支持鼠标/触屏悬浮查看每个时间点数值；详情页内也能直接改名。
- **实时在线设备面板**：按实时速率排序，离线设备置底变暗，点击联动；顶部汇总 Wi-Fi / 有线接入数量，每张卡片同样标出接入方式；双击同样进入设备详情。
- **路由器状态面板**：在线数量、CPU 核心与负载、内存、温度、运行时长、型号；外网连接状态 / WAN IP / 网关 / DNS / IPv6；双频 Wi-Fi（SSID、信道、加密方式、协议、在线设备数）。
- **Wi-Fi 7 / MLO 真实状态识别**：BE6500 是 Wi-Fi 7（802.11be）路由器，但固件在未开启 MLO 时会把每个频段的 `wifimode` 报成 `11ax`。卡片会额外读取路由器的 `get_hostap_mlo` 状态：**MLO 关闭时显示「Wi-Fi 6 模式」并给出提示，MLO 开启后自动显示「Wi-Fi 7」**，不再误判硬件能力。
- **设置面板**：时间范围快捷 chips、自定义日期、趋势图样式、排行榜数量、隐藏零流量设备、显示/隐藏实时面板、**导出当前范围 CSV**、恢复默认。
- **偏好记忆**：时间范围、图表样式、排行榜方向/数量、隐藏零流量、选中的设备、**自定义设备名**等都会记住；同时写入浏览器 localStorage 和 Home Assistant 账号（`frontend/set_user_data`），HA 重启、刷新、换浏览器、清缓存都能恢复。
- **数据永久保留**：基于 Home Assistant recorder 长期统计（statistics），不会被路由器重启或断电清零。
- **自动合并随机 MAC**：手机开启随机 MAC 导致同一设备出现多个实体时，按名称自动合并（去掉尾部 `-2`/`_2` 等编号）。
- **纯单文件前端**：一个 `network-traffic-card.js`，无构建、无外部 CDN、无 npm 依赖，Shadow DOM 隔离样式，自绘 SVG 图表。

## 实际使用的硬件与软件环境

这套东西是在下面这套真实环境里跑通并验证的，照着买/照着配基本可以 1:1 复现：

| 角色 | 实际设备 / 软件 | 说明 |
| --- | --- | --- |
| 路由器 | **小米路由器 BE6500**（型号 RN02，固件 1.0.64，LAN IP `192.168.1.1`） | 家庭主路由，负责拨号/ DHCP，提供 `misystem`、`xqnetwork`、`xqsystem` 接口 |
| 服务器 | **树莓派 5，4GB 内存**，Debian 13.7 (aarch64)，NVMe SSD | 内网固定 IP `192.168.1.102`，7×24 运行 Home Assistant |
| 容器/面板 | **1Panel** + Docker，Home Assistant **2026.11.1** 容器（容器名 `1Panel-home-assistant-NEGJ`） | 容器数据目录 `/opt/1panel/apps/home-assistant/home-assistant/data`（即 HA 的 `/config`） |
| HA 集成 | 社区集成 **tiejiang29/miwifi_router v1.6.3**（MIT） | 通过 HACS 或手动放进 `custom_components/miwifi_router`，本项目附带它的小补丁 |
| 前端 | 自写 Lovelace 自定义卡片 `network-traffic-card.js` | 放 `/config/www/`，通过 Lovelace Resource `/local/network-traffic-card.js` 加载 |
| 被监控设备 | 电脑（Windows）、OPPO 手机、小米 17 Pro、米家摄像头 C500、树莓派 5、小米插座、Cuco 插座、领普人体传感器等约 10 台设备 | 卡片会自动发现集成创建的所有设备实体 |

> 如果你用的是 HAOS（Home Assistant OS）或其它 Docker 部署方式，只需把路径里的 `/opt/1panel/apps/home-assistant/home-assistant/data` 换成你的 HA 配置目录（通常是 `/config` 或 `./config`）即可，其余步骤完全一致。

## 工作原理

```text
┌──────────────────────┐   HTTP 轮询（2 秒）   ┌───────────────────────────────┐
│ 小米 BE6500 路由器    │ ───────────────────▶ │ Home Assistant                │
│ 192.168.1.1          │  /api/misystem/status │  custom_components/           │
│                      │  /api/xqsystem/...    │    miwifi_router（含本地补丁） │
│ 速度/设备/Wi-Fi/外网  │                       │  → sensor / device_tracker 实体│
└──────────────────────┘                       └──────────────┬────────────────┘
                                                              │ 写入 recorder
                                                              ▼
                                              ┌───────────────────────────────┐
                                              │ HA 数据库（长期统计 statistics）│
                                              │ 每小时/天/月 change + 5min mean│
                                              └──────────────┬────────────────┘
                                                             │ WebSocket 查询
                                                             ▼
                                              ┌───────────────────────────────┐
                                              │ 浏览器：network-traffic-card.js│
                                              │  KPI / 趋势 / 设备 / 路由器状态 │
                                              └───────────────────────────────┘
```

- **实时速率**：卡片直接读实体当前状态（`sensor.xxx_download_speed` / `upload_speed`），不查历史；集成每 2 秒轮询一次，实体一更新，页面数字立刻变。
- **总流量/趋势/排行/月流量**：通过 WebSocket 调 `recorder/statistics_during_period` 查询长期统计。当天数据用 `period: '5minute', types: ['change']` 实时聚合（HA 的 `day`/`hour` 当前桶要到整点或跨天才更新，直接用会显示 0），历史数据用 `day` / `month`。
- **设备在线状态/接入方式/频段/信号/在线时长**：来自 `device_tracker` 实体的 `access`（`wifi` / `wired`）、`band`、`signal_percent`、`ssid`、`online_seconds` 属性与在线设备数传感器属性。在线但不在路由器 Wi-Fi 客户端列表中的设备会判定为**有线以太网接入**。
- **路由器状态**：来自 `sensor.xxx_online_devices` 的属性 `uptime`、`wan`、`wifi`。

## 效果截图

| 流量趋势（鼠标悬浮显示时间点数值） | 近 12 个月流量（柱状图 + 悬浮提示） |
| --- | --- |
| ![趋势悬浮](docs/hover-trend.png) | ![月流量悬浮](docs/hover-month.png) |

真实 Home Assistant 数据：

| 总览（接入方式 / 双击提示） | 设备详情页（双击设备卡片进入） |
| --- | --- |
| ![真实 HA](docs/real-ha.png) | ![设备详情](docs/device-detail.png) |

> 注：`preview-dashboard.png` 与上面两张悬浮图使用 `preview.html` 的内置模拟数据，仅用于视觉演示；`real-ha.png` 与 `device-detail.png` 为真实 Home Assistant 环境截图。

## 零部署预览（不需要 Home Assistant）

直接双击打开 `preview.html`（或用浏览器打开 `file:///你的路径/preview.html`），即可看到完整的界面和模拟数据，支持所有交互（切换范围、设置、点击设备、悬浮图表、CSV 导出）。也可以用查询参数调试：

```text
preview.html?period=month           # 今日/本周/本月/今年
preview.html?chart=bar              # 柱状图
preview.html?set=last7              # 快捷范围：last7/last30/last90/last6m/last8m/last1y...
preview.html?dev=wu                 # 默认选中某设备
preview.html?custom=30              # 自定义最近 30 天
preview.html?mlo=1                  # 模拟 MLO 已开启（Wi-Fi 7 模式）
```

预览页同样支持：单击设备选中趋势、**双击设备卡片进入设备详情**、点 ✎ 重命名、详情页内切换今日/本周/本月/今年/累计与曲线/柱状图。

## 完整部署步骤

### 第 1 步：准备 Home Assistant

在一台常年开机的 Linux 设备（我用的是树莓派 5 + Debian 13 + NVMe）上安装 Home Assistant：

- 最简单：安装 **Home Assistant OS**（官方镜像刷入树莓派/TF 卡或 SSD）。
- 或者 Docker 部署（我采用 1Panel 应用商店安装的 Home Assistant 容器）。核心是有一个可访问的 HA Web 界面（默认 `http://<树莓派IP>:8123`），并且你拥有配置文件目录的读写权限。

首次打开 HA 后创建你的管理员账号。本项目不修改 HA 核心，只增加一个自定义集成补丁、一个前端 JS 和一个仪表盘配置。

### 第 2 步：安装 miwifi_router 集成

HA 需要能通过 SSH/局域网访问小米路由器管理后台（`http://192.168.1.1`，管理密码即路由器 Wi-Fi 管理密码）。

1. 安装社区集成 [tiejiang29/miwifi_router](https://github.com/tiejiang29/miwifi_router) 的 **v1.6.3**：
   - 如果安装了 HACS：HACS → 集成 → 搜索 `miwifi_router` 安装，重启 HA。
   - 或者手动：把上游仓库的 `custom_components/miwifi_router` 整个目录复制到你的 HA 配置目录的 `custom_components/miwifi_router`。
2. 重启 Home Assistant，然后到「设置 → 设备与服务 → 添加集成 → MiWiFi Router」：
   - Host：`192.168.1.1`
   - Password：你的路由器管理密码
   - 扫描间隔先用默认值即可，第 4 步再改。
3. 添加成功后，会自动生成一批实体，例如（以路由器在 HA 中的名称为前缀，默认中文实体 ID 类似）：
   - `sensor.xiaomilu_you_qi_be6500_download_speed` / `upload_speed`
   - `sensor.xiaomilu_you_qi_be6500_download_total` / `upload_total`
   - `sensor.xiaomilu_you_qi_be6500_online_devices`
   - `sensor.xiaomilu_you_qi_be6500_cpu_load` / `memory_usage` / `temperature`
   - 每台设备一个 `device_tracker.xxx` 以及设备级的下载/上传速率、累计流量传感器

> 你的实体 ID 可能因 HA 语言、设备重命名而不同，见下方「[自定义与实体对应关系](#自定义与实体对应关系)」。

### 第 3 步：应用本地集成补丁（重要）

上游 v1.6.3 缺少一些本项目用到的只读数据（WAN 信息、Wi-Fi 加密方式、设备接入方式/频段/信号/在线时长）且默认 10 秒轮询。本项目在 `integration_patch/` 提供了已改好的 5 个文件：

```text
integration_patch/
├── const.py           # 默认扫描间隔 10 → 2 秒；新增 3 个只读接口常量
├── api.py             # 新增 get_wifi_clients / get_wan_info / get_wifi_detail_all / get_hostap_mlo；get_status 补 uptime/temperature；get_device_list 补 online_seconds/wifi_dev
├── coordinator.py     # 缓存 extra 数据；Wi-Fi 客户端/信号 5 秒拉一次（在线数变化时立刻刷新）、WAN/Wi-Fi 详情/MLO 60 秒；设备速率始终取最新的 status
├── device_tracker.py  # 增加 access（wifi/wired）/ band / signal / signal_percent / ssid 属性；修复在线时长被写死为 1 秒的问题
├── sensor.py          # 在线设备传感器增加 uptime / wan / wifi / mlo 属性（含加密方式与各频段设备数）
└── miwifi_router_v1.6.3_local.patch   # 上述改动的统一 diff
```

**最简单的做法（推荐）**：先备份，再用这 5 个文件直接覆盖：

```bash
# 假设你的 HA 配置目录是 /config（1Panel 下是 /opt/1panel/apps/home-assistant/home-assistant/data）
cd /config/custom_components/miwifi_router
sudo cp -r . ~/miwifi_router_backup_$(date +%Y%m%d-%H%M%S)   # 先备份原文件
# 把本项目 integration_patch 下的 const.py api.py coordinator.py device_tracker.py sensor.py 覆盖进来
sudo rm -rf __pycache__
# 重启 Home Assistant
```

或者使用补丁方式（上游原版文件 + diff）：

```bash
cd /config
sudo patch -p1 --strip-trailing-cr < /path/to/integration_patch/miwifi_router_v1.6.3_local.patch
sudo rm -rf custom_components/miwifi_router/__pycache__
# 重启 Home Assistant
```

详细改动说明见 [`integration_patch/README.md`](integration_patch/README.md)。补丁只调用路由器的**只读接口**，不会修改任何路由器配置。

### 第 4 步：把扫描间隔设为 2 秒

代码里虽然已经把默认值改为 2 秒，但 HA 的集成配置项 `options.scan_interval` 会覆盖默认值（首次添加时保存的是 10）。必须改它，否则还是 10 秒刷新：

- 方式 A（推荐，HA 界面）：设置 → 设备与服务 → MiWiFi Router → 配置（选项），把扫描间隔改为 `2` 秒保存；如果界面里没有这个选项，用方式 B。
- 方式 B（改配置存储，需停 HA）：

```bash
# 先停止 Home Assistant（1Panel 为 docker stop 1Panel-home-assistant-NEGJ）
# 备份并修改 .storage/core.config_entries 中 miwifi_router 条目的 options.scan_interval
sudo python3 - <<'EOF'
import json
p = '/config/.storage/core.config_entries'   # 换成你的真实路径
d = json.load(open(p))
for e in d['data']['entries']:
    if e.get('domain') == 'miwifi_router':
        e.setdefault('options', {})['scan_interval'] = 2
json.dump(d, open(p, 'w'), ensure_ascii=False, indent=2)
EOF
# 再启动 Home Assistant
```

> ⚠️ 修改 `.storage` 文件必须在 HA 停止时进行，否则 HA 内存中的配置会把你的修改覆盖掉；文件属主是 root 时需要用 `sudo`。
> 之后如果重新加载集成、修改集成选项或重装集成，请确认 `scan_interval` 仍然是 2。

### 第 5 步：部署前端卡片

把 `network-traffic-card.js` 复制到 HA 配置目录的 `www` 文件夹：

```bash
# 1Panel 路径示例；HAOS 一般直接是 /config/www/
sudo cp network-traffic-card.js /opt/1panel/apps/home-assistant/home-assistant/data/www/
sudo chown root:root /opt/1panel/apps/home-assistant/home-assistant/data/www/network-traffic-card.js
sudo chmod 644 /opt/1panel/apps/home-assistant/home-assistant/data/www/network-traffic-card.js
```

要在浏览器访问到它，路径是 `http://<HA地址>:8123/local/network-traffic-card.js`。

### 第 6 步：注册 Lovelace 资源

**先刷新浏览器并强制清缓存（Ctrl+F5）**，然后任选一种方式注册模块：

- 方式 A（界面）：设置 → 仪表盘 → 右上角三个点 → 资源 → 添加资源：
  - URL：`/local/network-traffic-card.js`
  - 类型：JavaScript 模块
- 方式 B（配置文件模式）：如果启用了 YAML 模式，在 `configuration.yaml` 里：

```yaml
lovelace:
  mode: yaml
  resources:
    - url: /local/network-traffic-card.js
      type: module
```

> 更新卡片文件后，为了让浏览器拿到新版本，把 URL 改成 `/local/network-traffic-card.js?v=10`（每次更新把版本号 +1），或在资源页面编辑 URL 后强制刷新。

### 第 7 步：创建仪表盘

1. HA 左侧栏 →「设置 → 仪表盘」→「添加仪表盘」→ 选择「新建仪表盘」。
2. 名称填 `网络流量`，URL 填 `network-traffic`，图标选 `mdi:router-network`，勾选「仅管理员」也可以；创建后进入该仪表盘。
3. 右上角三个点 →「编辑仪表盘」→ 再点右上角三个点 →「原始配置编辑器」，把下面内容整段贴进去（和 `network_traffic_dashboard.yaml` 一致）：

```yaml
title: 网络流量
views:
  - title: 网络流量
    path: overview
    icon: mdi:router-network
    type: panel
    cards:
      - type: custom:network-traffic-card
        period: month
```

4. 保存，返回仪表盘，按 **Ctrl+F5** 强制刷新一次。

### 第 8 步：验证

- 顶部显示「小米 BE6500 · 实时速率 2 秒刷新 · 数据起点 … · 长期统计永久保留」。
- 「当前下载速率 / 当前上传速率」数字会跟着路由器状态变化（路由器接口 5 秒更新一次，页面最多 2 秒内跟上）。
- 鼠标移到「流量趋势」「近 12 个月流量」「实时速率」任意一张图上，会出现悬浮卡片显示当前时间点的下载/上传值。
- 点击排行或设备卡，可以进入单设备视图，点「← 返回全网总览」或按 `Esc` 返回。
- 第一次安装时，长期统计从安装那一刻才开始积累，所以「今日/本月/今年」之外的历史（比如近 7 天、近 1 年）一开始会是空的或数据很少，这是正常现象，不是 bug；数据起点会显示在标题下方。

## 自定义与实体对应关系

卡片是**自动发现**路由器和设备的：它遍历 HA 里所有 `sensor.*` 实体，按名称后缀 ` 下载速率`、` 上传速率`、` 累计下载`、` 累计上传` 归组，所以你把路由器或设备改名后依然能识别。

但以下几处写死了本环境的实体 ID，如果你的不同（比如路由器不叫「小米路由器BE6500」），请修改 `network-traffic-card.js` 顶部：

```js
const WAN = {
  dl_speed: 'sensor.xiaomilu_you_qi_be6500_download_speed',
  ul_speed: 'sensor.xiaomilu_you_qi_be6500_upload_speed',
  dl_total: 'sensor.xiaomilu_you_qi_be6500_download_total',
  ul_total: 'sensor.xiaomilu_you_qi_be6500_upload_total',
  online:   'sensor.xiaomilu_you_qi_be6500_online_devices',
  cpu:      'sensor.xiaomilu_you_qi_be6500_cpu_load',
  mem:      'sensor.xiaomilu_you_qi_be6500_memory_usage',
  temp:     'sensor.xiaomilu_you_qi_be6500_temperature',
};
```

查看自己 HA 里的实体 ID 的方法：开发者工具 → 状态 → 搜索 `download_speed`，复制对应实体 ID 替换即可（`telegram` 等其它集成请不要混在一起）。

另外两个可选美化项：

- `FRIENDLY`：把设备 MAC 推导出的主机名映射成中文显示名（例如 `wu` → `电脑 wu`）。现在也可以直接在卡片里点设备名旁的 ✎ 重命名，不需要改代码，改名会保存在你的 HA 账号里。
- `ORDER`：设备明细的固定排序；不在列表里的新设备会自动排在后面。

> 重命名只影响仪表盘显示（保存于账号级偏好 `aliases`，按设备稳定 key 记录，不受随机 MAC 变化影响），不会修改 HA 实体 ID，也不会影响历史统计。

YAML 卡片参数（可选，都可在界面设置面板里覆盖）：

| 参数 | 取值 | 说明 |
| --- | --- | --- |
| `period` / `range` | `today` `week` `month` `year` `last7` `last30` `last90` `last6m` `last8m` `last1y` `last2y` `last5y` `last7y` `all` | 默认时间范围（仅首次使用时生效，之后以用户记忆的偏好为准） |
| `chart` | `area` / `bar` | 趋势图样式 |
| `rankLimit` | `5` / `8` / `all` | 排行榜显示数量 |

## 路由器接口与已知限制

本地补丁读取的小米路由器接口（均只需登录后的 `stok`，补丁由集成管理登录）：

| 接口 | 用途 | 频率 |
| --- | --- | --- |
| `/api/misystem/status` | WAN 实时速率、在线设备数、CPU/内存、每台设备实时速率、运行时长 | 2 秒 |
| `/api/xqsystem/device_list` | 完整设备列表、IP、设备级累计流量、在线时长 | 30 秒（或在线数量变化时立即） |
| `/api/xqnetwork/wifi_connect_devices` | Wi-Fi 客户端信号强度、所在频段；不在列表但在线的设备判定为有线接入 | 5 秒（在线数变化时立即刷新） |
| `/api/xqnetwork/wan_info` | 外网连接类型、WAN IP、网关、DNS、IPv6 | 60 秒 |
| `/api/xqnetwork/wifi_detail_all` | 双频 SSID、信道、协议、加密方式 | 60 秒 |
| `/api/xqnetwork/get_hostap_mlo` | MLO（Wi-Fi 7 多链路）开关状态：`mlo_enable` / `mlo_support` | 60 秒 |
| `/api/misystem/status`（`upTime`/`temperature`） | 运行时长、温度（BE6500 某些固件 temperature 返回 0） | 2 秒 |

**重要限制与踩坑：**

1. **路由器自身每 5 秒才刷新一次网速**。实测 `/api/misystem/status`、`/api/xqsystem/status`、`/api/xqnetwork/wan_statistics`、`/api/misystem/devicelist` 四个接口都在同一时刻每 5.0 秒变化一次，所以页面实时速率最快也只能每 5 秒看到新数值；我们做到的是“路由器一更新，页面 2 秒内跟上”，而不是伪造更快的刷新。
2. **不要对 `/api/xqsystem/reboot`、`/api/xqsystem/shutdown`、`/api/xqsystem/reset` 发 GET 请求来探测**——它们会真的执行重启/关机/重置。本项目没有实现任何重启按钮，也不建议在卡片里加。
3. **不支持单设备限速、定时断网、流量封顶**：BE6500 这版固件的 API 里没有这些能力（只有全局 QoS 的 `set_wan_speed`），需要这些功能请用米家 App 手动设置。因此本项目没有做这些功能，而不是漏做。
4. **温度可能始终为 0**：部分 BE6500 固件没有开放温度传感器。
5. **设备实时速率精度**：路由器返回的是设备级近实时速率，不同固件单位可能是 B/s 或 KB/s，集成里有单位换算；如果发现数值差 1000 倍，请检查上游集成版本与固件返回字段。
6. **BE6500 是 Wi-Fi 7 路由器，但默认可能只跑 Wi-Fi 6 模式**：`/api/xqnetwork/wifi_detail_all` 每个频段只返回 `wifimode: "11ax"`、`ax: "1"`，单看这个字段会误判成 Wi-Fi 6。实际上 BE6500（RN02）支持 802.11be，真正的 Wi-Fi 7 开关是 MLO：`/api/xqnetwork/get_hostap_mlo` 返回 `{"mlo_enable": 0, "mlo_support": 1}` 表示硬件支持但未开启。在路由器后台「Wi-Fi 设置 → MLO 设置」开启（要求先开多频合一、关闭 Wi-Fi 5 兼容模式）后，Wi-Fi 7 才会生效；本项目只读地读取并展示这个状态，不会替你修改路由器设置。另外「Wi-Fi 6 模式」提示里提到的“多频合一/Wi-Fi 5 兼容模式”也会影响 MLO 开关是否可点，以后台页面提示为准。
7. **信号强度不是 dBm**：`/api/xqnetwork/wifi_connect_devices` 返回的 `signal` 是 0~127 的质量刻度（越大越好，不是负数 dBm），卡片按 `signal / 127` 换算成百分比，只适合比较相对强弱，不能与手机上的 dBm 直接对照。
8. **频段 / 有线判断**：优先按信道判断（1~14 为 2.4G，≥36 为 5G）；信道为 0（自动）时用 `wl1/wifi0`=2.4G、`wl0/wifi1`=5G 兜底。`/api/xqnetwork/wifi_connect_devices` 只列出 Wi-Fi 客户端，因此**在线但不在该列表中的设备会被判定为有线以太网接入**（`access: wired`）；首次拉取成功前不会误判。

## 数据准确性、断电与重启

- **数据来源**：HA recorder 的长期统计（`statistics` 表），默认长期统计**永久保留**；默认 `purge_keep_days: 10` 只清理短期 `states` 明细，不影响日/月长期统计。
- **路由器重启 / 断电**：路由器计数器会归零，但上游集成把累计流量传感器声明为 `total_increasing`，HA 会自动识别计数器回退（例如 129.53 GB → 0.0198 GB）并只记录新产生的 0.0198 GB，不会产生负值或跳变。
- **树莓派断电**：断电期间 HA 不采样，恢复后继续累计；已有历史数据保存在 NVMe 上的 SQLite 数据库里不会丢。
- **实时速率类传感器**：属于瞬时值，历史只保留 5 分钟均值用于「实时速率」曲线（近 3 小时）。
- **核对方法**：把 KPI 的今日/本月下载、上传，与设备明细卡合计对比，差异通常 <3%（来自未跟踪的杂项设备/组播等）；也可与 HA「开发者工具 → 统计」逐段求和核对。本项目实际核对过：当日 WAN 下载 ≈189 MB、上传 ≈919 MB，与 5 分钟统计逐段相加一致；设备合计下载 172 MB（97%）、上传 889 MB（99.9%）。

## 常见问题 FAQ

**Q1：打开后卡片空白 / 还是旧界面？**
强制刷新（Ctrl+F5 / Cmd+Shift+R）。如果刚更新过 JS，把 Lovelace 资源 URL 加上 `?v=13` 之类的版本号（每次更新 +1）。检查浏览器控制台是否有 `Custom element doesn't exist: network-traffic-card`，如果有说明资源没注册成功或 URL 路径不对（应为 `/local/network-traffic-card.js`，对应 `/config/www/network-traffic-card.js`）。

**Q2：历史曲线都是 0 或空的？**
长期统计从你安装这套环境或开始采集的那天起才开始有数据；路由器本身不保存按日历史。等数据积累或者把时间范围切到「今日/本月」查看已有数据。标题下方会显示「数据起点 YYYY-MM-DD」。

**Q3：实时速率刷新还是慢？**
先确认：① 集成补丁和 `scan_interval=2` 是否生效（开发者工具里看实体 `last_updated` 间隔约 2 秒匹配路由器 5 秒节奏）；② 浏览器是否缓存旧 JS（Ctrl+F5）；③ 路由器接口本身 5 秒才更新一次，不可能更快。

**Q4：设备重复（两个「小米17 Pro」）？**
卡片会按名称去掉尾部编号自动合并成员；如果仍然重复，说明设备在路由器里名称差异过大。修改集成的设备重命名或调整 `FRIENDLY` 映射即可。

**Q5：实体 ID 不一样，卡片显示 `--`？**
修改 `network-traffic-card.js` 顶部的 `WAN` 常量（见「[自定义与实体对应关系](#自定义与实体对应关系)」），然后更新卡片文件并把资源版本号 +1。

**Q6：升级 miwifi_router 集成后新增面板挂了？**
升级会覆盖 `integration_patch` 的 5 个文件，重新覆盖补丁并重启 HA 即可；`.storage` 里的 `scan_interval` 也可能被重置回默认，重新设为 2。

**Q7：卡片偏好存在哪里？换浏览器会丢吗？**
同时存 localStorage（key `ntc_prefs_v1`）和 HA 账号级 user_data（`frontend/set_user_data`，key `ntc_prefs_v1`，按时间戳新者优先），换浏览器/清缓存后用同一 HA 账号登录会从账号恢复。自定义设备名保存在同一份偏好的 `aliases` 字段里，同样跟随账号同步。

**Q7.5：怎么进设备详情？手机上没有双击怎么办？**
桌面端双击设备明细卡或实时在线卡片即可；单击仍然是选中该设备联动所有图表（做了延迟判定，不会把双击误当成两次单击）。手机端单击设备卡片选中后，顶部蓝色条会出现「设备详情 →」按钮，点它进入同一详情页；详情页左上角「← 返回总览」返回。详情页里今日/本周/本月/今年/累计 5 张汇总卡也可以直接点击切换下方图表范围。

**Q8：安全吗？会把路由器密码传到前端吗？**
不会。路由器登录和密码只存在于 HA 后端的 `miwifi_router` 集成配置中；前端 JS 只读 HA 的统计与实体状态。`.storage` 和本仓库都不包含任何密码，请勿把自己带密码的配置文件或截图发到公开仓库。

**Q9：为什么面板里显示「Wi-Fi 6 模式」？我的 BE6500 不是 Wi-Fi 7 吗？**
你的设备确实是 Wi-Fi 7 路由器（BE6500，硬件支持 802.11be，`mlo_support=1`）。但小米固件在每个频段的 `wifi_detail_all` 里固定上报 `wifimode=11ax`，只有在路由器后台开启 **MLO（多链路加速）** 后 Wi-Fi 7 才真正启用。判断方式是看 `get_hostap_mlo` 返回的 `mlo_enable`：若是 `0`，双频实际仍跑在 Wi-Fi 6，面板标成「Wi-Fi 6 模式」并附黄条说明，避免把它误认为“识别错成 Wi-Fi 6”；开启后返回 `1`，面板自动显示「Wi-Fi 7」+ 绿色提示（本项目最终环境就是已开启 MLO 的状态）。想启用 Wi-Fi 7：浏览器打开 `http://192.168.1.1` → Wi-Fi 设置 → 确认开启“多频合一”、关闭“Wi-Fi 5 兼容模式” → 打开“MLO 多链路加速”（会重启 Wi-Fi 模块，所有设备会短暂断连，SSID 可能合并）。开启后无需改代码，最多 60 秒自动切换。

**Q10：为什么内存温度等数值有时显示 `--`？**
BE6500 固件 1.0.64 的 `temperature` 返回 0，HA 里显示 `unknown`，卡片就显示 `--`；CPU 负载为 0 时同理显示 0%，都属于路由器没有上报而不是采集失败。

## 目录结构

```text
.
├── README.md                        # 本文件
├── LICENSE                          # MIT
├── network-traffic-card.js          # 核心：Lovelace 自定义卡片（单文件，v1.7.0）
├── network_traffic_dashboard.yaml   # 仪表盘原始配置（可直接粘贴）
├── preview.html                     # 无 HA 的本地预览页（模拟数据）
├── integration_patch/
│   ├── README.md                    # 集成补丁逐文件说明与回滚方法
│   ├── const.py / api.py / coordinator.py / device_tracker.py / sensor.py
│   └── miwifi_router_v1.6.3_local.patch
└── docs/
    ├── preview-dashboard.png        # 全页预览截图
    ├── hover-trend.png              # 流量趋势悬浮提示
    ├── hover-month.png              # 近 12 个月柱状图悬浮提示
    ├── real-ha.png                  # 真实 HA 总览数据截图
    └── device-detail.png            # 真实 HA 设备详情页截图
```

## 已知限制

- 浏览器端只在桌面 Chromium/Edge 做了完整验证；移动端布局做了 390px 宽度适配，触屏上按住/滑动图表可显示当前点数值，松手 3 秒后收起。
- 卡片按 1000 进制显示速率与流量（与集成输出的 `MB/s`、`GB` 一致）；如果你的集成单位改成 `KiB/MiB/GiB`，显示的小数位会有少量差异，需要自行调整 `fmtSpeedParts` / `fmtBytesParts`。
- 前端卡片依赖 HA 的 `recorder/statistics_during_period` WebSocket API，需要 HA 2023 及以上（本项目在 2026.11.1 验证）。
- 路由器补丁针对 BE6500 RN02 固件 1.0.64 验证；其它小米/红米路由型号接口可能不同，不保证通用。

## 致谢与许可

- 集成基础：[tiejiang29/miwifi_router](https://github.com/tiejiang29/miwifi_router)（MIT License）。
- UI 设计参考：[fanchmwrt](https://github.com/fanchmwrt/fanchmwrt) 的深色蓝/青绿配色与卡片风格。
- [Home Assistant](https://www.home-assistant.io/)。
- 本项目代码采用 MIT License，见 [LICENSE](LICENSE)。

> 免责声明：本项目仅用于个人家庭网络的自用监控，所有路由器接口调用均为只读。请自行评估你的固件版本与网络安全，切勿将路由器管理端口暴露到公网。因使用本项目造成的任何数据丢失、设备异常或安全问题，作者不承担责任。
