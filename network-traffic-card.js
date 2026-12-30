/*!
 * network-traffic-card.js
 * 小米 BE6500 网络流量监控 — 自定义 Lovelace 卡片（无外部依赖）
 * 数据源：HA recorder 长期统计（statistics_during_period）
 */

const VERSION = '1.7.0';

/* ------------------------------------------------------------------ */
/* 常量                                                                */
/* ------------------------------------------------------------------ */

const WAN = {
  dl_speed: 'sensor.xiaomilu_you_qi_be6500_download_speed',
  ul_speed: 'sensor.xiaomilu_you_qi_be6500_upload_speed',
  dl_total: 'sensor.xiaomilu_you_qi_be6500_download_total',
  ul_total: 'sensor.xiaomilu_you_qi_be6500_upload_total',
  online: 'sensor.xiaomilu_you_qi_be6500_online_devices',
  cpu: 'sensor.xiaomilu_you_qi_be6500_cpu_load',
  mem: 'sensor.xiaomilu_you_qi_be6500_memory_usage',
  temp: 'sensor.xiaomilu_you_qi_be6500_temperature',
};

const WAN_SET = new Set([...Object.values(WAN), 'sensor.xiaomilu_you_qi_be6500_speed_top5']);

const PALETTE = ['#4f8cff', '#42c9ba', '#edb66c', '#c084fc', '#f472b6', '#34d399', '#f87171', '#60a5fa', '#facc15', '#94a3b8'];

const FRIENDLY = {
  'wu': '电脑 wu',
  '树莓派5': '树莓派 5',
  'OPPO-A5': 'OPPO-A5',
  'mxiang_camera_c500ch': '米家摄像头 C500',
  'xiaomi-plug-04_mibtD7DB': '小米插座 04',
  'lumi-acpartner-mcn02_miap28A8': '领普人体传感器',
  'cuco-plug-v3_mibtA536': 'Cuco 插座',
  '未知设备100': '未知设备 100',
  '小米17Pro': '小米 17 Pro',
};

const ORDER = ['wu', '树莓派5', 'OPPO-A5', 'mxiang_camera_c500ch', 'xiaomi-plug-04_mibtD7DB',
  'lumi-acpartner-mcn02_miap28A8', 'cuco-plug-v3_mibtA536', '未知设备100', '小米17Pro'];

const QUICK = ['today', 'week', 'month', 'year'];
const PRESETS = {
  today:  { label: '今日', sub: '按小时', bucket: 'hour' },
  week:   { label: '本周', sub: '按天', bucket: 'day' },
  month:  { label: '本月', sub: '按天', bucket: 'day' },
  year:   { label: '今年', sub: '按月', bucket: 'month' },
  last7:  { label: '近 7 天', sub: '按天', bucket: 'day', days: 7 },
  last30: { label: '近 30 天', sub: '按天', bucket: 'day', days: 30 },
  last90: { label: '近 90 天', sub: '按天', bucket: 'day', days: 90 },
  last6m: { label: '近 6 个月', sub: '按月', bucket: 'month', months: 6 },
  last8m: { label: '近 8 个月', sub: '按月', bucket: 'month', months: 8 },
  last1y: { label: '近 1 年', sub: '按月', bucket: 'month', months: 12 },
  last2y: { label: '近 2 年', sub: '按月', bucket: 'month', months: 24 },
  last5y: { label: '近 5 年', sub: '按月', bucket: 'month', months: 60 },
  last7y: { label: '近 7 年', sub: '按月', bucket: 'month', months: 84 },
  all:    { label: '全部', sub: '按月', bucket: 'month' },
};
const PRESET_KEYS = ['last7', 'last30', 'last90', 'last6m', 'last8m', 'last1y', 'last2y', 'last5y', 'last7y', 'all'];
const PREF_KEY = 'ntc_prefs_v1';

const C = {
  dl: '#4f8cff', dl2: '#7eacff',
  ul: '#42c9ba', ul2: '#7fe3d6',
  orange: '#edb66c',
};

const ICONS = {
  laptop: '<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M2 20h20"/>',
  chip: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  phone: '<rect x="6" y="2" width="12" height="20" rx="3"/><path d="M11 18h2"/>',
  camera: '<path d="M3 8a2 2 0 0 1 2-2h2l2-2h6l2 2h2a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/>',
  plug: '<path d="M9 2v6M15 2v6"/><path d="M6 8h12v4a6 6 0 0 1-12 0z"/><path d="M12 18v4"/>',
  sensor: '<circle cx="12" cy="12" r="3"/><path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8"/>',
  router: '<rect x="3" y="13" width="18" height="7" rx="2"/><path d="M7 16.5h.01M11 16.5h.01"/><path d="M12 10V4M12 10a5 5 0 0 1 5-5"/>',
  device: '<rect x="4" y="4" width="16" height="16" rx="3"/><circle cx="12" cy="12" r="2.2"/>',
  down: '<path d="M12 4v16M6 14l6 6 6-6"/>',
  up: '<path d="M12 20V4M6 10l6-6 6 6"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/>',
  cpu: '<rect x="7" y="7" width="10" height="10" rx="2"/><path d="M9 3v4M15 3v4M9 17v4M15 17v4M3 9h4M3 15h4M17 9h4M17 15h4"/>',
  mem: '<rect x="4" y="6" width="16" height="12" rx="2"/><path d="M8 6V4M12 6V4M16 6V4M8 20v-2M12 20v-2M16 20v-2"/>',
  temp: '<path d="M10 14V5a2 2 0 1 1 4 0v9a4 4 0 1 1-4 0z"/><path d="M12 9v7"/>',
  users: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><path d="M16 5a3 3 0 0 1 0 6M17 14a5 5 0 0 1 4 5"/>',
  globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  wifi: '<path d="M2.5 9a15 15 0 0 1 19 0"/><path d="M5.5 12.5a10 10 0 0 1 13 0"/><path d="M8.5 16a5 5 0 0 1 7 0"/><circle cx="12" cy="19.2" r="1"/>',
  lan: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h10M7 13h4M15 13h2"/>',
  edit: '<path d="M4 20h4l10.5-10.5a2.1 2.1 0 0 0-3-3L5 17v3z"/><path d="M13.5 6.5l3 3"/>',
};

/* ------------------------------------------------------------------ */
/* 小工具                                                              */
/* ------------------------------------------------------------------ */

function icon(name, size = 18) {
  return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${ICONS[name] || ICONS.device}</svg>`;
}

function pickIcon(key, name) {
  const s = (key + ' ' + name).toLowerCase();
  if (/插座|plug|cuco/.test(s)) return 'plug';
  if (/摄像|camera|c500/.test(s)) return 'camera';
  if (/传感器|lumi|sensor|acpartner/.test(s)) return 'sensor';
  if (/树莓|raspberry|树莓派|pi\b/.test(s)) return 'chip';
  if (/oppo|小米17|手机|iphone|redmi|phone|pro/.test(s)) return 'phone';
  if (/电脑|wu|pc|laptop|mac|desktop/.test(s)) return 'laptop';
  return 'device';
}

function fmtSpeedParts(mbs) {
  if (mbs == null || isNaN(mbs) || mbs < 0) return { num: '0', unit: 'KB/s' };
  if (mbs >= 1) return { num: mbs.toFixed(2), unit: 'MB/s' };
  // HA 集成按 1000 进制换算（MB/s → kB/s），这里保持一致
  const kb = mbs * 1000;
  if (kb >= 1) return { num: kb >= 100 ? kb.toFixed(0) : kb.toFixed(1), unit: 'KB/s' };
  return { num: kb > 0 ? kb.toFixed(2) : '0', unit: 'KB/s' };
}
function fmtSpeed(mbs) { const p = fmtSpeedParts(mbs); return p.num + ' ' + p.unit; }

function fmtBytesParts(gb) {
  if (gb == null || isNaN(gb) || gb <= 0) return { num: '0', unit: 'MB' };
  // 集成输出单位为 GB（1000 进制，与 HA 一致）
  if (gb >= 1) return { num: gb >= 100 ? gb.toFixed(1) : gb.toFixed(2), unit: 'GB' };
  const mb = gb * 1000;
  if (mb >= 1) return { num: mb >= 100 ? mb.toFixed(0) : mb.toFixed(1), unit: 'MB' };
  return { num: (gb * 1e6).toFixed(0), unit: 'KB' };
}
function fmtBytes(gb) { const p = fmtBytesParts(gb); return p.num + ' ' + p.unit; }

function pickUnit(maxGB) {
  if (maxGB >= 1) return { mul: 1, unit: 'GB' };
  if (maxGB * 1000 >= 1) return { mul: 1000, unit: 'MB' };
  return { mul: 1e6, unit: 'KB' };
}

function niceMax(v) {
  if (!(v > 0)) return 1;
  const p = Math.pow(10, Math.floor(Math.log10(v)));
  const n = v / p;
  const steps = [1, 1.2, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];
  for (const s of steps) if (n <= s + 1e-9) return s * p;
  return 10 * p;
}

function fmtTick(v) {
  if (v === 0) return '0';
  if (Math.abs(v) >= 100) return v.toFixed(0);
  if (Math.abs(v) >= 10) return v.toFixed(1).replace(/\.0$/, '');
  return v.toFixed(2).replace(/\.?0+$/, '');
}

function smoothPath(pts) {
  const n = pts.length;
  if (!n) return '';
  if (n === 1) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  if (n === 2) return `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} L${pts[1][0].toFixed(1)},${pts[1][1].toFixed(1)}`;
  // 单调三次插值（Fritsch-Carlson），不会过冲
  const dx = [], m = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = Math.max(1e-6, pts[i + 1][0] - pts[i][0]);
    m[i] = (pts[i + 1][1] - pts[i][1]) / dx[i];
  }
  const t = new Array(n);
  t[0] = m[0]; t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) {
    if (m[i - 1] * m[i] <= 0) t[i] = 0;
    else {
      const w1 = 2 * dx[i] + dx[i - 1], w2 = dx[i] + 2 * dx[i - 1];
      t[i] = (w1 + w2) / (w1 / m[i - 1] + w2 / m[i]);
    }
  }
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 0; i < n - 1; i++) {
    const h = dx[i];
    const c1x = pts[i][0] + h / 3, c1y = pts[i][1] + t[i] * h / 3;
    const c2x = pts[i + 1][0] - h / 3, c2y = pts[i + 1][1] - t[i + 1] * h / 3;
    d += ` C${c1x.toFixed(1)},${c1y.toFixed(1)} ${c2x.toFixed(1)},${c2y.toFixed(1)} ${pts[i + 1][0].toFixed(1)},${pts[i + 1][1].toFixed(1)}`;
  }
  return d;
}

function sumRange(series, s, e) {
  let t = 0;
  if (!series) return 0;
  for (const it of series) {
    if (it.start >= s && it.start < e) {
      const v = it.change;
      if (v != null && !isNaN(v)) t += v;
    }
  }
  return t;
}

function findBucket(series, startMs, span) {
  if (!series) return 0;
  for (const it of series) {
    if (it.start >= startMs && it.start < startMs + span) {
      const v = it.change;
      return (v == null || isNaN(v)) ? 0 : v;
    }
  }
  return 0;
}


function dayStart(ts) { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime(); }
function monthStart(ts) { const d = new Date(ts); return new Date(d.getFullYear(), d.getMonth(), 1).getTime(); }
function parseYMD(str, endOfDay) {
  if (typeof str !== 'string') return null;
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(str.trim());
  if (!m) return null;
  const y = +m[1], mo = +m[2] - 1, dd = +m[3];
  const d = endOfDay ? new Date(y, mo, dd, 23, 59, 59, 999) : new Date(y, mo, dd);
  const t = d.getTime();
  return isNaN(t) ? null : t;
}
function toInputDate(ts) {
  const d = new Date(ts);
  return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
}
function rangeText(s, e) {
  const sd = new Date(s), ed = new Date(Math.min(e, Date.now()));
  const sameYear = sd.getFullYear() === ed.getFullYear();
  const f = (d) => (sameYear ? '' : (String(d.getFullYear()).slice(2) + '/')) + (d.getMonth() + 1) + '/' + d.getDate();
  if (sd.toDateString() === ed.toDateString()) return f(sd);
  return f(sd) + ' – ' + f(ed);
}

function discoverDevices(hass) {
  const prefix = 'sensor.xiaomilu_you_qi_be6500_';
  const SUF = [[' 下载速率', 'dl_speed'], [' 上传速率', 'ul_speed'], [' 累计下载', 'dl_total'], [' 累计上传', 'ul_total']];
  const raw = new Map();
  const states = (hass && hass.states) || {};
  for (const [eid, st] of Object.entries(states)) {
    if (!eid.startsWith(prefix) || WAN_SET.has(eid)) continue;
    const fn = (st.attributes && st.attributes.friendly_name) || '';
    for (const [suf, field] of SUF) {
      if (fn.endsWith(suf)) {
        let key = fn.slice(0, -suf.length).trim();
        key = key.replace(/^Xiaomi路由器BE6500\s*/, '').trim();
        if (!key) break;
        if (!raw.has(key)) raw.set(key, { key });
        raw.get(key)[field] = eid;
        const macAttr = st.attributes && st.attributes.mac;
        if (macAttr && !raw.get(key).mac) raw.get(key).mac = String(macAttr).toUpperCase();
        break;
      }
    }
  }
  // 同名多 MAC（如手机随机 MAC 轮换：小米17Pro-1 / 小米17Pro-2）合并为同一台设备
  const groups = new Map();
  for (const m of raw.values()) {
    if (!m.dl_total || !m.ul_total) continue;
    const base = m.key.replace(/-\d+$/, '').trim();
    if (!groups.has(base)) groups.set(base, { key: base, members: [] });
    groups.get(base).members.push(m);
  }
  const devs = [...groups.values()];
  devs.sort((a, b) => {
    const ia = ORDER.indexOf(a.key), ib = ORDER.indexOf(b.key);
    if (ia < 0 && ib < 0) return a.key.localeCompare(b.key);
    if (ia < 0) return 1;
    if (ib < 0) return -1;
    return ia - ib;
  });
  devs.forEach((d, i) => {
    d.idx = i;
    d.name = FRIENDLY[d.key] || d.key;
    d.icon = pickIcon(d.key, d.name);
    d.color = PALETTE[i % PALETTE.length];
    // 汇总统计用的虚拟实体 ID（由 _load 中 _mergeGroups 按成员序列相加生成）
    d.dl_total = `grp:${d.key}:dl_total`;
    d.ul_total = `grp:${d.key}:ul_total`;
    d.dl_speed = `grp:${d.key}:dl_speed`;
    d.ul_speed = `grp:${d.key}:ul_speed`;
  });
  return devs;
}

/* 设备追踪器（device_tracker）→ MAC 索引：在线、实时速率、IP、频段、信号 */
function trackerMap(hass) {
  const out = {};
  const states = (hass && hass.states) || {};
  for (const eid of Object.keys(states)) {
    if (!eid.startsWith('device_tracker.')) continue;
    const st = states[eid];
    const a = (st && st.attributes) || {};
    if (a.source_type !== 'router' || !a.mac) continue;
    const mac = String(a.mac).toUpperCase();
    const dl = Number(a.download_speed) || 0, ul = Number(a.upload_speed) || 0;
    out[mac] = {
      eid,
      online: st.state === 'home',
      ip: a.ip || '',
      dl: dl / 1e6, ul: ul / 1e6,
      onlineSec: Number(a.online_seconds) || 0,
      maxDl: (Number(a.max_download_speed) || 0) / 1e6,
      maxUl: (Number(a.max_upload_speed) || 0) / 1e6,
      band: a.band || '',
      access: a.access || '',
      signal: Number(a.signal) || 0,
      signalPct: Number(a.signal_percent) || (a.signal ? Math.min(100, Math.round(Number(a.signal) / 127 * 100)) : 0),
      ssid: a.ssid || '',
    };
  }
  return out;
}

function fmtDur(sec) {
  if (!isFinite(sec) || sec <= 0) return '--';
  const s = Math.floor(sec);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return d + ' 天' + (h ? ' ' + h + ' 小时' : '');
  if (h > 0) return h + ' 小时' + (m ? ' ' + m + ' 分' : '');
  if (m > 0) return m + ' 分钟';
  return s + ' 秒';
}

function fmtDurShort(sec) {
  if (!isFinite(sec) || sec <= 0) return '';
  const s = Math.floor(sec);
  const d = Math.floor(s / 86400), h = Math.floor((s % 86400) / 3600), m = Math.floor((s % 3600) / 60);
  if (d > 0) return d + '天' + (h ? h + '时' : '');
  if (h > 0) return h + '时' + (m ? m + '分' : '');
  if (m > 0) return m + '分';
  return s + '秒';
}

function sigBars(pct, h = 13) {
  const on = pct >= 80 ? 4 : pct >= 60 ? 3 : pct >= 35 ? 2 : 1;
  const col = pct >= 70 ? '#4ade80' : pct >= 45 ? '#edb66c' : '#f87171';
  let s = '';
  for (let i = 0; i < 4; i++) {
    const bh = 4 + i * 3;
    const c = i < on ? col : 'rgba(255,255,255,.16)';
    s += `<rect x="${(i * 4.4).toFixed(1)}" y="${h - bh}" width="3" height="${bh}" rx="1" fill="${c}"/>`;
  }
  return `<svg class="sig-svg" width="17" height="${h}" viewBox="0 0 17 ${h}">${s}</svg>`;
}

function encLabel(e) {
  const s = String(e || '').toLowerCase();
  if (!s) return '--';
  if (s === 'psk2') return 'WPA2-PSK';
  if (s === 'psk') return 'WPA-PSK';
  if (s === 'sae') return 'WPA3-SAE';
  if (s === 'psk-mixed' || s === 'psk2+psk3' || s === 'sae-mixed') return 'WPA2/WPA3';
  if (s === 'owe') return 'WPA3-OWE';
  if (s === 'wpa3' || s === 'wpa3-psk' || s === 'sae-ext') return 'WPA3';
  if (s === 'none' || s === 'open') return '无加密';
  return s.toUpperCase();
}

// 路由器单频段实际运行制式：MLO 开启时 BE6500 进入 Wi-Fi 7（802.11be），
// 否则固件把 wifimode 报成 11ax（Wi-Fi 6）——这也是 BE6500 只显示 Wi-Fi 6 的原因。
function wifiGen(mode, mloOn) {
  if (mloOn) return 'Wi-Fi 7';
  const m = String(mode || '').toLowerCase();
  if (m.includes('be')) return 'Wi-Fi 7';
  if (m.includes('ax')) return 'Wi-Fi 6';
  if (m.includes('ac')) return 'Wi-Fi 5';
  if (m.includes('11n') || m === 'n') return 'Wi-Fi 4';
  return mode ? String(mode) : '';
}

/* 接入方式：把集成给出的 access/band 统一成明确的展示文案 */
function accessInfo(tr) {
  if (!tr || !tr.online) return null;
  if (tr.access === 'wired') return { key: 'wired', cls: 'bw', label: '有线', icon: 'lan', title: '有线以太网接入（网线）' };
  if (tr.band === '5G') return { key: '5g', cls: 'b5', label: '5G Wi-Fi', title: '通过 5G 频段 Wi-Fi 接入' };
  if (tr.band === '2.4G') return { key: '24g', cls: 'b24', label: '2.4G Wi-Fi', title: '通过 2.4G 频段 Wi-Fi 接入' };
  if (tr.access === 'wifi') return { key: 'wifi', cls: 'b24', label: 'Wi-Fi', title: '通过 Wi-Fi 接入' };
  return null;
}
function accessBadge(tr) {
  const a = accessInfo(tr);
  if (!a) return '';
  return `<span class="band ${a.cls}" title="${a.title}">${a.icon ? icon(a.icon, 10) : ''}${a.label}</span>`;
}
function accessText(tr) {
  const a = accessInfo(tr);
  return a ? a.label : '--';
}

function wifiTag(w, mlo) {
  const on = !!(mlo && mlo.enabled);
  const gen = wifiGen(w && w.mode, on);
  if (!gen) return '';
  // 硬件支持 Wi-Fi 7 但未开 MLO 时，明确标注“模式”，避免误以为路由器是 Wi-Fi 6
  if (!on && mlo && mlo.supported && gen === 'Wi-Fi 6') return gen + ' 模式';
  return gen;
}

/* ------------------------------------------------------------------ */
/* 图表构建（返回 SVG 字符串 + hover 元数据）                           */
/* ------------------------------------------------------------------ */

function buildSpark(values, color, w, h, gid) {
  const vals = (values && values.length) ? values : [0, 0];
  const max = Math.max(...vals, 1e-9);
  const n = vals.length;
  const pts = vals.map((v, i) => [n <= 1 ? w / 2 : 1 + i * (w - 2) / (n - 1), h - 2 - (v / max) * (h - 8)]);
  const line = smoothPath(pts);
  const area = `${line} L${pts[n - 1][0].toFixed(1)},${h} L${pts[0][0].toFixed(1)},${h} Z`;
  return `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible">
    <defs><linearGradient id="${gid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${color}" stop-opacity=".38"/><stop offset="1" stop-color="${color}" stop-opacity="0"/></linearGradient></defs>
    <path d="${area}" fill="url(#${gid})"/>
    <path d="${line}" fill="none" stroke="${color}" stroke-width="1.8" stroke-linecap="round"/>
    <circle cx="${pts[n - 1][0].toFixed(1)}" cy="${pts[n - 1][1].toFixed(1)}" r="2.6" fill="${color}"/>
  </svg>`;
}

function buildArea(o) {
  const W = o.width, H = o.height;
  const padL = o.padL != null ? o.padL : 46, padR = 14, padT = 28, padB = 26;
  const n = o.labels.length;
  const iw = Math.max(10, W - padL - padR), ih = H - padT - padB;
  let maxRaw = 0;
  for (const s of o.series) for (const v of s.values) if (v > maxRaw) maxRaw = v;
  const unit = pickUnit(maxRaw);
  const unitLabel = o.unitLabel || unit.unit;
  const mul = o.unitLabel ? 1 : unit.mul;
  const ser = o.series.map(s => ({ ...s, v: s.values.map(x => (x || 0) * mul) }));
  let maxV = 0;
  for (const s of ser) for (const v of s.v) if (v > maxV) maxV = v;
  const yMax = niceMax(maxV || 1);
  const baseY = padT + ih;
  const x = i => n <= 1 ? padL + iw / 2 : padL + iw * i / (n - 1);
  const y = v => padT + ih * (1 - Math.min(1, v / yMax));
  const allZero = maxV <= 0;

  let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  svg += `<defs>`;
  ser.forEach((s, si) => {
    svg += `<linearGradient id="g_${o.id}_${si}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${s.color}" stop-opacity=".42"/>
      <stop offset=".7" stop-color="${s.color}" stop-opacity=".08"/>
      <stop offset="1" stop-color="${s.color}" stop-opacity="0"/>
    </linearGradient>`;
  });
  svg += `</defs>`;

  // 网格 + Y 轴
  for (let k = 0; k <= 4; k++) {
    const gy = padT + ih * k / 4;
    svg += `<line class="grid-l" x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}"/>`;
    svg += `<text class="axis-t" x="${padL - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end">${fmtTick(yMax * (4 - k) / 4)}</text>`;
  }
  svg += `<text class="axis-u" x="${padL - 8}" y="11" text-anchor="end">${unitLabel}</text>`;

  // X 轴标签（按可用宽度自动减少，避免手机端重叠）
  const tickIdx = [];
  const maxTicks = Math.max(2, Math.min(6, Math.floor(iw / 72)));
  if (n <= maxTicks) { for (let i = 0; i < n; i++) tickIdx.push(i); }
  else { for (let k = 0; k < maxTicks; k++) tickIdx.push(Math.round(k * (n - 1) / (maxTicks - 1))); }
  [...new Set(tickIdx)].forEach(i => {
    const anchor = n > 1 ? (i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle')) : 'middle';
    svg += `<text class="axis-t" x="${x(i).toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">${o.labels[i]}</text>`;
  });

  if (allZero) {
    svg += `<text class="empty-t" x="${(padL + iw / 2).toFixed(1)}" y="${(padT + ih / 2 + 4).toFixed(1)}" text-anchor="middle">${o.emptyText || '暂无流量数据 · 统计正在积累中'}</text>`;
  } else {
    // 面积 + 曲线
    ser.forEach((s, si) => {
      const pts = s.v.map((v, i) => [x(i), y(v)]);
      if (n <= 1) {
        svg += `<circle cx="${pts[0][0]}" cy="${pts[0][1]}" r="4" fill="${s.color}"/>`;
        return;
      }
      const line = smoothPath(pts);
      const area = `${line} L${x(n - 1).toFixed(1)},${baseY} L${x(0).toFixed(1)},${baseY} Z`;
      svg += `<path d="${area}" fill="url(#g_${o.id}_${si})"/>`;
      svg += `<path d="${line}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>`;
    });
    // 末端点
    ser.forEach(s => {
      const lx = x(n - 1), ly = y(s.v[n - 1]);
      svg += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="7" fill="${s.color}" opacity=".18"/>`;
      svg += `<circle cx="${lx.toFixed(1)}" cy="${ly.toFixed(1)}" r="3.4" fill="${s.color}" stroke="#0b1018" stroke-width="1.6"/>`;
    });
  }
  svg += `<g class="hvg"></g></svg>`;

  const fmtFn = o.fmt || fmtBytes;
  const meta = {
    n, padL, padR, W, H, type: 'area',
    x, y, ser, mul,
    labels: o.labels,
    series: o.series,
    fmt: fmtFn,
    hoverHtml(i) {
      let h = `<line x1="${x(i).toFixed(1)}" y1="${padT}" x2="${x(i).toFixed(1)}" y2="${baseY}" stroke="rgba(255,255,255,.28)" stroke-width="1" stroke-dasharray="3 3"/>`;
      ser.forEach(s => {
        h += `<circle cx="${x(i).toFixed(1)}" cy="${y(s.v[i]).toFixed(1)}" r="4.2" fill="${s.color}" stroke="#0b1018" stroke-width="1.6"/>`;
      });
      return h;
    },
    hit(px) {
      return n <= 1 ? 0 : Math.max(0, Math.min(n - 1, Math.round((px - padL) / iw * (n - 1))));
    },
    tipHtml(i) {
      let t = `<div class="tip-t">${o.labels[i]}</div>`;
      ser.forEach((s, si) => {
        const raw = o.series[si].values[i] || 0;
        t += `<div class="tip-r"><i style="background:${s.color}"></i>${s.name}<b>${fmtFn(raw)}</b></div>`;
      });
      return t;
    },
  };
  return { svg, meta };
}

function buildBars(o) {
  const W = o.width, H = o.height;
  const padL = o.padL != null ? o.padL : 46, padR = 12, padT = 28, padB = 26;
  const n = o.labels.length;
  const iw = Math.max(10, W - padL - padR), ih = H - padT - padB;
  let maxRaw = 0;
  for (const s of o.series) for (const v of s.values) if (v > maxRaw) maxRaw = v;
  const unit = pickUnit(maxRaw);
  const unitLabel = o.unitLabel || unit.unit;
  const mul = o.unitLabel ? 1 : unit.mul;
  const ser = o.series.map(s => ({ ...s, v: s.values.map(x => (x || 0) * mul) }));
  let maxV = 0;
  for (const s of ser) for (const v of s.v) if (v > maxV) maxV = v;
  const yMax = niceMax(maxV || 1);
  const baseY = padT + ih;
  const gw = iw / n;
  const bw = Math.max(1.4, Math.min(20, (gw * 0.62) / ser.length));
  const gap = bw >= 4 ? 3 : 1;

  let svg = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">`;
  for (let k = 0; k <= 4; k++) {
    const gy = padT + ih * k / 4;
    svg += `<line class="grid-l" x1="${padL}" y1="${gy.toFixed(1)}" x2="${W - padR}" y2="${gy.toFixed(1)}"/>`;
    svg += `<text class="axis-t" x="${padL - 8}" y="${(gy + 3.5).toFixed(1)}" text-anchor="end">${fmtTick(yMax * (4 - k) / 4)}</text>`;
  }
  svg += `<text class="axis-u" x="${padL - 8}" y="11" text-anchor="end">${unitLabel}</text>`;

  const allZero = maxV <= 0;
  // 按可用宽度决定标签步长，宽屏可显示全部，手机端自动抽稀
  const maxTicksB = Math.max(2, Math.floor(iw / 48));
  const step = Math.max(1, Math.ceil(n / maxTicksB));
  const tickIdx = [];
  for (let i = 0; i < n; i += step) tickIdx.push(i);
  if (tickIdx.length && tickIdx[tickIdx.length - 1] !== n - 1) {
    if (n - 1 - tickIdx[tickIdx.length - 1] >= Math.ceil(step / 2)) tickIdx.push(n - 1);
    else tickIdx[tickIdx.length - 1] = n - 1;
  }
  const tickSet = new Set(tickIdx);

  for (let i = 0; i < n; i++) {
    const cx = padL + gw * (i + 0.5);
    if (!allZero) {
      ser.forEach((s, si) => {
        const v = s.v[i];
        const bh = Math.max(0, (v / yMax) * ih);
        if (bh <= 0.4) return;
        const totalW = ser.length * bw + (ser.length - 1) * gap;
        const bx = cx - totalW / 2 + si * (bw + gap);
        const by = baseY - bh;
        const r = Math.min(3.5, bw / 2, bh);
        svg += `<path d="M${bx.toFixed(1)},${baseY} L${bx.toFixed(1)},${(by + r).toFixed(1)} Q${bx.toFixed(1)},${by.toFixed(1)} ${(bx + r).toFixed(1)},${by.toFixed(1)} L${(bx + bw - r).toFixed(1)},${by.toFixed(1)} Q${(bx + bw).toFixed(1)},${by.toFixed(1)} ${(bx + bw).toFixed(1)},${(by + r).toFixed(1)} L${(bx + bw).toFixed(1)},${baseY} Z" fill="${s.color}"/>`;
      });
    }
    if (tickSet.has(i)) {
      const anchor = i === 0 ? 'start' : (i === n - 1 ? 'end' : 'middle');
      const tx = i === 0 ? padL : (i === n - 1 ? W - padR : cx);
      svg += `<text class="axis-t" x="${tx.toFixed(1)}" y="${H - 8}" text-anchor="${anchor}">${o.labels[i]}</text>`;
    }
  }
  if (allZero) {
    svg += `<text class="empty-t" x="${(padL + iw / 2).toFixed(1)}" y="${(padT + ih / 2 + 4).toFixed(1)}" text-anchor="middle">${o.emptyText || '暂无流量数据 · 统计正在积累中'}</text>`;
  }
  svg += `<g class="hvg"></g></svg>`;

  const fmtFn = o.fmt || fmtBytes;
  const meta = {
    n, padL, padR, W, H, type: 'bar',
    labels: o.labels, series: o.series, ser, mul,
    fmt: fmtFn,
    hoverHtml(i) {
      const gx = padL + gw * i;
      return `<rect x="${(gx + 1).toFixed(1)}" y="${padT}" width="${(gw - 2).toFixed(1)}" height="${ih}" rx="6" fill="rgba(255,255,255,.05)"/>`;
    },
    hit(px) {
      return Math.max(0, Math.min(n - 1, Math.floor((px - padL) / gw)));
    },
    tipHtml(i) {
      let t = `<div class="tip-t">${o.labels[i]}</div>`;
      ser.forEach((s, si) => {
        const raw = o.series[si].values[i] || 0;
        t += `<div class="tip-r"><i style="background:${s.color}"></i>${s.name}<b>${fmtFn(raw)}</b></div>`;
      });
      return t;
    },
  };
  return { svg, meta };
}

/* ------------------------------------------------------------------ */
/* 卡片主体                                                            */
/* ------------------------------------------------------------------ */

class NetworkTrafficCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._period = 'month';
    this._rangeKey = 'month';
    this._custom = { start: '', end: '' };
    this._settings = { chart: 'area', rankLimit: 'all', hideZero: false, showRt: true, showOnline: true };
    this._settingsOpen = false;
    this._setMsg = '';
    this._aliases = {};
    this._renameKey = null;
    this._renameVal = '';
    this._renameMsg = '';
    this._detailKey = null;
    this._detailRange = 'today';
    this._detailChart = 'area';
    this._detail = null;
    this._rankMode = 'dl';
    this._selected = null;
    this._pref = { ts: 0 };
    this._hasPref = false;
    this._pendingPref = null;
    this._prefsTimer = null;
    this._prefsSynced = false;
    this._tsig = null;
    this._devices = null;
    this._hass = null;
    this._data = { min5: {}, daily: {}, monthly: {}, rt: {}, loadedAt: 0, error: null };
    this._idx = { daily: new Map(), monthly: new Map(), min5: new Map() };
    this._earliest = null;
    this._earliestDay = null;
    this._loading = false;
    this._charts = {};
    this._lastLive = 0;
    this._view = null;
    this._loadPrefs();
    this._onResize = () => {
      clearTimeout(this._rt);
      this._rt = setTimeout(() => { if (this._view) { this._drawCharts(); } }, 180);
    };
    this._onKey = (e) => {
      if (e.key !== 'Escape') return;
      if (this._renameKey) { this._renameKey = null; this._renameMsg = ''; this._render(); }
      else if (this._settingsOpen) { this._settingsOpen = false; this._setMsg = ''; this._render(); }
      else if (this._detailKey) { this._detailKey = null; this._detail = null; this._render(); }
      else if (this._selected) { this._selected = null; this._render(); }
    };
  }

  setConfig(config) {
    this._config = config || {};
    // 已保存的用户偏好优先（重启 / 刷新 / 换浏览器后保持上次状态）；仅在从未保存过时用 YAML 作为默认
    if (!this._hasPref) {
      const key = this._config.period || this._config.range;
      if (key && PRESETS[key]) { this._rangeKey = key; this._period = key; }
      if (this._config.chart === 'bar' || this._config.chart === 'area') this._settings.chart = this._config.chart;
      if (this._config.rankLimit && ['5', '8', 'all'].includes(String(this._config.rankLimit))) this._settings.rankLimit = String(this._config.rankLimit);
    }
  }

  connectedCallback() {
    window.addEventListener('resize', this._onResize);
    window.addEventListener('keydown', this._onKey);
    if (this._hass && !this._view) { this._render(); this._load(); }
  }

  disconnectedCallback() {
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('keydown', this._onKey);
  }

  /* ---------------- 偏好持久化（localStorage + HA 账号级 user_data） ---------------- */

  _loadPrefs() {
    try {
      const raw = localStorage.getItem(PREF_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return;
      this._applyPrefs(p);
      if (typeof p.ts === 'number') this._pref = { ts: p.ts };
    } catch (e) { /* ignore */ }
  }

  // 把一份偏好快照应用到当前状态；返回是否应用了任何项
  _applyPrefs(p) {
    if (!p || typeof p !== 'object') return false;
    let any = false;
    if (p.rangeKey === 'custom') {
      const c = (p.custom && typeof p.custom === 'object') ? { start: String(p.custom.start || ''), end: String(p.custom.end || '') } : null;
      const okS = c ? parseYMD(c.start, false) : null;
      const okE = c ? parseYMD(c.end, true) : null;
      if (okS != null && okE != null && okS <= okE) { this._rangeKey = 'custom'; this._custom = c; any = true; }
    } else if (p.rangeKey && PRESETS[p.rangeKey]) {
      this._rangeKey = p.rangeKey;
      any = true;
    }
    if (p.settings && typeof p.settings === 'object') {
      const st = p.settings;
      if (st.chart === 'area' || st.chart === 'bar') { this._settings.chart = st.chart; any = true; }
      if (['5', '8', 'all'].includes(st.rankLimit)) { this._settings.rankLimit = st.rankLimit; any = true; }
      if (typeof st.hideZero === 'boolean') { this._settings.hideZero = st.hideZero; any = true; }
      if (typeof st.showRt === 'boolean') { this._settings.showRt = st.showRt; any = true; }
      if (typeof st.showOnline === 'boolean') { this._settings.showOnline = st.showOnline; any = true; }
    }
    if (p.rankMode === 'dl' || p.rankMode === 'ul') { this._rankMode = p.rankMode; any = true; }
    if (p.detailChart === 'area' || p.detailChart === 'bar') { this._detailChart = p.detailChart; any = true; }
    if (typeof p.selected === 'string') { this._selected = p.selected || null; any = true; }
    if (p.aliases && typeof p.aliases === 'object') {
      const al = {};
      for (const [k, v] of Object.entries(p.aliases)) {
        if (typeof k !== 'string' || typeof v !== 'string') continue;
        const name = v.trim().slice(0, 24);
        if (k && name) al[k] = name;
      }
      this._aliases = al;
      any = true;
    }
    if (any) this._hasPref = true;
    return any;
  }

  _prefSnapshot() {
    return {
      v: 1,
      ts: Date.now(),
      rangeKey: this._rangeKey,
      custom: { start: this._custom.start || '', end: this._custom.end || '' },
      settings: {
        chart: this._settings.chart,
        rankLimit: this._settings.rankLimit,
        hideZero: !!this._settings.hideZero,
        showRt: this._settings.showRt !== false,
        showOnline: this._settings.showOnline !== false,
      },
      rankMode: this._rankMode,
      detailChart: this._detailChart,
      selected: this._selected || '',
      aliases: { ...this._aliases },
    };
  }

  // 把自定义设备名应用到当前设备列表（卡片、在线面板、排行、趋势、导出都读 d.name）
  _applyAliases() {
    for (const d of (this._devices || [])) {
      const alias = this._aliases[d.key];
      const base = FRIENDLY[d.key] || d.key;
      d.baseName = base;
      d.customName = alias || '';
      d.name = alias || base;
      d.icon = pickIcon(d.key, d.name);
      d.color = PALETTE[(d.idx || 0) % PALETTE.length];
    }
  }

  _savePrefs() {
    const p = this._prefSnapshot();
    this._pref = { ts: p.ts };
    this._hasPref = true;
    this._pendingPref = p;
    try { localStorage.setItem(PREF_KEY, JSON.stringify(p)); } catch (e) { /* ignore */ }
    clearTimeout(this._prefsTimer);
    this._prefsTimer = setTimeout(() => this._pushPrefs(), 300);
  }

  _pushPrefs() {
    const p = this._pendingPref || this._prefSnapshot();
    this._pendingPref = null;
    const hass = this._hass;
    if (!hass || typeof hass.callWS !== 'function') return;
    try {
      const r = hass.callWS({ type: 'frontend/set_user_data', key: PREF_KEY, value: p });
      if (r && typeof r.catch === 'function') r.catch(() => {});
    } catch (e) { /* ignore */ }
  }

  // 首次拿到 hass 时，从 HA 账号读取服务端偏好（换浏览器 / 清缓存 / 重启都能恢复）
  async _syncPrefsFromServer() {
    try {
      const hass = this._hass;
      if (!hass || typeof hass.callWS !== 'function') return;
      const res = await hass.callWS({ type: 'frontend/get_user_data', key: PREF_KEY });
      const sv = res && res.value;
      const localTs = this._pref.ts || 0;
      if (sv && typeof sv === 'object' && typeof sv.ts === 'number') {
        if (sv.ts > localTs) {
          this._applyPrefs(sv);
          this._pref = { ts: sv.ts };
          try { localStorage.setItem(PREF_KEY, JSON.stringify(sv)); } catch (e) { /* ignore */ }
          if (this._selected && this._devices && !this._devices.some(d => d.key === this._selected)) this._selected = null;
          this._applyAliases();
          this._render();
        } else if (localTs > sv.ts || (!localTs && this._hasPref)) {
          // 本地更新（或从 v1.2 旧版偏好迁移：无 ts）→ 推送服务端
          const pts = localTs || Date.now();
          this._pendingPref = this._prefSnapshot();
          this._pendingPref.ts = pts;
          this._pref.ts = pts;
          this._pushPrefs();
        }
      } else if (localTs > 0 || this._hasPref) {
        // 服务端还没有记录：把本地偏好（或旧版偏好）迁移上去
        const pts = localTs || Date.now();
        this._pendingPref = this._prefSnapshot();
        this._pendingPref.ts = pts;
        this._pref.ts = pts;
        this._pushPrefs();
      }
    } catch (e) { /* 服务端不可用时静默退回 localStorage */ }
  }

  getCardSize() { return 24; }

  set hass(hass) {
    this._hass = hass;
    if (!hass) return;
    if (!this._prefsSynced && typeof hass.callWS === 'function') {
      this._prefsSynced = true;
      this._syncPrefsFromServer();
    }
    const devs = discoverDevices(hass);
    const sig = (arr) => (arr || []).map(d => d.key + '[' + (d.members || []).map(m =>
      [m.dl_total, m.ul_total, m.dl_speed, m.ul_speed].join(',')).join(';') + ']').join('|');
    const changed = sig(devs) !== sig(this._devices);
    // 设备在线状态变化签名（device_tracker home/not_home）
    const tm = trackerMap(hass);
    let tsig = '';
    for (const mac of Object.keys(tm)) if (tm[mac].online) tsig += mac + ',';
    if (this._tsig === null) this._tsig = tsig;
    else if (tsig !== this._tsig) { this._tsig = tsig; if (this._view) this._render(); }
    if (changed) {
      this._devices = devs;
      this._applyAliases();
      if (this._selected && !devs.some(d => d.key === this._selected)) this._selected = null;
      if (this._detailKey && !devs.some(d => d.key === this._detailKey)) { this._detailKey = null; this._detail = null; }
      this._render();
    }
    if (!this._view) { this._render(); }
    if (!this._data.loadedAt && !this._loading) { this._load(); }
    else if (Date.now() - this._data.loadedAt > 60000 && !this._loading) { this._load(); }
    if (Date.now() - this._lastLive > 400) { this._lastLive = Date.now(); this._updateLive(); }
  }

  async _load() {
    if (this._loading || !this._hass) return;
    const hass = this._hass;
    if (!this._devices) this._devices = discoverDevices(hass);
    const devs = this._devices || [];
    this._loading = true;
    const members = devs.flatMap(d => d.members || []);
    const totIds = [WAN.dl_total, WAN.ul_total, ...members.flatMap(m => [m.dl_total, m.ul_total])].filter(Boolean);
    const spdIds = [WAN.dl_speed, WAN.ul_speed, ...members.flatMap(m => [m.dl_speed, m.ul_speed])].filter(Boolean);
    const now = new Date();
    const today0 = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const dStart = new Date(today0 - 400 * 864e5).toISOString();
    const mStart = new Date(now.getFullYear(), now.getMonth() - 95, 1).getTime();
    const rtStart = new Date(now.getTime() - 3 * 3600e3).toISOString();
    const call = (p) => hass.callWS(p).catch(e => { throw e; });
    try {
      const [daily, monthly, rt, min5] = await Promise.all([
        call({ type: 'recorder/statistics_during_period', start_time: dStart, statistic_ids: totIds, period: 'day', types: ['change'] }),
        call({ type: 'recorder/statistics_during_period', start_time: new Date(mStart).toISOString(), statistic_ids: totIds, period: 'month', types: ['change'] }),
        call({ type: 'recorder/statistics_during_period', start_time: rtStart, statistic_ids: spdIds, period: '5minute', types: ['mean'] }),
        call({ type: 'recorder/statistics_during_period', start_time: new Date(today0).toISOString(), statistic_ids: totIds, period: '5minute', types: ['change'] }),
      ]);
      this._data.daily = daily || {};
      this._data.monthly = monthly || {};
      this._data.rt = rt || {};
      this._data.min5 = min5 || {};
      this._mergeGroups(devs);
      this._buildIndexes();
      const firstOf = (kind, id) => {
        const m = this._idx[kind].get(id);
        let t = Infinity;
        if (m) for (const st of m.keys()) if (st < t) t = st;
        return t;
      };
      const eD = firstOf('daily', WAN.dl_total), eM = firstOf('monthly', WAN.dl_total), e5 = firstOf('min5', WAN.dl_total);
      const allE = [eD, eM, e5].filter(isFinite);
      this._earliest = allE.length ? Math.min(...allE) : null;
      const dayE = [eD, e5].filter(isFinite);
      this._earliestDay = dayE.length ? Math.min(...dayE) : (isFinite(eM) ? eM : null);
      this._data.loadedAt = Date.now();
      this._data.error = null;
    } catch (e) {
      this._data.error = String((e && e.message) || e);
    }
    this._loading = false;
    this._render();
  }

  // 把同一台设备多个 MAC 的统计序列按时间桶相加，写入虚拟 ID
  _mergeGroups(devs) {
    const mergeChange = (src, ids) => {
      const map = new Map();
      for (const id of ids) {
        for (const it of (src[id] || [])) {
          const v = it.change;
          if (v == null || isNaN(v)) continue;
          map.set(it.start, (map.get(it.start) || 0) + v);
        }
      }
      return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([start, change]) => ({ start, change }));
    };
    const mergeMean = (src, ids) => {
      const map = new Map();
      for (const id of ids) {
        for (const it of (src[id] || [])) {
          const v = it.mean;
          if (v == null || isNaN(v)) continue;
          map.set(it.start, (map.get(it.start) || 0) + v);
        }
      }
      return [...map.entries()].sort((a, b) => a[0] - b[0]).map(([start, mean]) => ({ start, mean }));
    };
    for (const d of (devs || [])) {
      const ms = d.members || [];
      const dlTot = ms.map(m => m.dl_total), ulTot = ms.map(m => m.ul_total);
      const dlSpd = ms.map(m => m.dl_speed).filter(Boolean), ulSpd = ms.map(m => m.ul_speed).filter(Boolean);
      for (const k of ['daily', 'monthly', 'min5']) {
        const src = this._data[k];
        src[d.dl_total] = mergeChange(src, dlTot);
        src[d.ul_total] = mergeChange(src, ulTot);
      }
      this._data.rt[d.dl_speed] = mergeMean(this._data.rt, dlSpd);
      this._data.rt[d.ul_speed] = mergeMean(this._data.rt, ulSpd);
    }
  }

  _buildIndexes() {
    const idx = (src) => {
      const out = new Map();
      for (const [id, arr] of Object.entries(src || {})) {
        const m = new Map();
        for (const it of (arr || [])) {
          if (!it || it.start == null) continue;
          const v = it.change;
          if (v == null || isNaN(v)) continue;
          m.set(it.start, (m.get(it.start) || 0) + v);
        }
        out.set(id, m);
      }
      return out;
    };
    this._idx = {
      daily: idx(this._data.daily),
      monthly: idx(this._data.monthly),
      min5: idx(this._data.min5),
    };
  }

  /* ---------------- 数据整理 ---------------- */

  _resolveRange() {
    const now = new Date();
    const nowMs = now.getTime();
    const today0 = dayStart(nowMs);
    const key = this._rangeKey;
    const mk = (label, kpi, sub, bucket, startMs, endMs) => ({
      key, label, kpi, sub, bucket, startMs, endMs,
      rangeText: rangeText(startMs, endMs),
    });
    if (key === 'custom') {
      let s = parseYMD(this._custom.start, false);
      let e = parseYMD(this._custom.end, true);
      if (s == null || e == null) { s = today0 - 29 * 864e5; e = nowMs; }
      if (e < s) { const t = s; s = e; e = t; }
      e = Math.min(e, nowMs + 1);
      if (e < s) e = s;
      const spanDays = Math.max(1, Math.round((dayStart(e) - dayStart(s)) / 864e5) + 1);
      let bucket = spanDays <= 120 ? 'day' : 'month';
      if (spanDays <= 1 && s >= today0 && s <= nowMs) bucket = 'hour';
      const sub = bucket === 'hour' ? '按小时' : (bucket === 'day' ? '按天' : '按月');
      return mk(rangeText(s, e), '所选区间', sub, bucket, s, e);
    }
    const p = PRESETS[key] || PRESETS.month;
    if (key === 'today') return mk(p.label, p.label, p.sub, 'hour', today0, nowMs + 1);
    if (key === 'week') {
      const day = (now.getDay() + 6) % 7;
      return mk(p.label, p.label, p.sub, 'day', today0 - day * 864e5, nowMs + 1);
    }
    if (key === 'month') return mk(p.label, p.label, p.sub, 'day', monthStart(nowMs), nowMs + 1);
    if (key === 'year') return mk(p.label, p.label, p.sub, 'month', new Date(now.getFullYear(), 0, 1).getTime(), nowMs + 1);
    if (p.days) return mk(p.label, p.label, p.sub, 'day', today0 - (p.days - 1) * 864e5, nowMs + 1);
    if (p.months) {
      const d0 = new Date(now.getFullYear(), now.getMonth() - (p.months - 1), 1);
      return mk(p.label, p.label, p.sub, 'month', d0.getTime(), nowMs + 1);
    }
    const start = monthStart(this._earliest || today0);
    return mk('全部', '全部', '按月', 'month', start, nowMs + 1);
  }

  // 设备详情页自己的时间范围：今日 / 本周 / 本月 / 今年 / 累计
  _detailRng(key) {
    const now = new Date();
    const nowMs = now.getTime();
    const today0 = dayStart(nowMs);
    const mk = (label, sub, bucket, startMs, endMs) => ({
      key: 'detail_' + key, label, kpi: label, sub, bucket, startMs, endMs,
      rangeText: rangeText(startMs, endMs),
    });
    if (key === 'week') {
      const day = (now.getDay() + 6) % 7;
      return mk('本周', '按天', 'day', today0 - day * 864e5, nowMs + 1);
    }
    if (key === 'month') return mk('本月', '按天', 'day', monthStart(nowMs), nowMs + 1);
    if (key === 'year') return mk('今年', '按月', 'month', new Date(now.getFullYear(), 0, 1).getTime(), nowMs + 1);
    if (key === 'all') return mk('累计', '按月', 'month', monthStart(this._earliest || today0), nowMs + 1);
    return mk('今日', '按小时', 'hour', today0, nowMs + 1);
  }

  _sum(kind, id, s, e) {
    const m = this._idx && this._idx[kind] && this._idx[kind].get(id);
    if (!m) return 0;
    let t = 0;
    for (const [st, v] of m) if (st >= s && st < e) t += v;
    return t;
  }

  _at(kind, id, start) {
    const m = this._idx && this._idx[kind] && this._idx[kind].get(id);
    if (!m) return 0;
    const v = m.get(start);
    return (v == null || isNaN(v)) ? 0 : v;
  }

  _prevTotal(rng, id) {
    if (rng.bucket === 'hour') return 0;
    if (rng.bucket === 'day') {
      const span = rng.endMs - rng.startMs;
      return this._sum('daily', id, rng.startMs - span, rng.startMs);
    }
    const s = new Date(rng.startMs), e = new Date(Math.min(rng.endMs, Date.now()));
    const months = Math.max(1, (e.getFullYear() - s.getFullYear()) * 12 + (e.getMonth() - s.getMonth()) + (e.getDate() >= s.getDate() ? 1 : 0));
    const prevStart = new Date(s.getFullYear(), s.getMonth() - months, 1).getTime();
    return this._sum('monthly', id, prevStart, rng.startMs);
  }

  _trendData(rng, dev) {
    const now = new Date();
    const nowMs = now.getTime();
    const today0 = dayStart(nowMs);
    const curMonth = monthStart(nowMs);
    const idDl = dev ? dev.dl_total : WAN.dl_total;
    const idUl = dev ? dev.ul_total : WAN.ul_total;
    const bucket = rng.bucket;
    const dl = [], ul = [], labels = [];

    // 今日实时部分（min5 聚合）；仅当范围覆盖今天时有效
    let todayDl = 0, todayUl = 0;
    {
      const lo = Math.max(rng.startMs, today0);
      const hi = Math.min(rng.endMs, nowMs + 1);
      if (hi > lo) {
        const addToday = (id) => {
          let t = 0;
          const m = this._idx.min5.get(id);
          if (m) for (const [st, v] of m) if (st >= lo && st <= nowMs && st < rng.endMs) t += v;
          return t;
        };
        todayDl = addToday(idDl); todayUl = addToday(idUl);
      }
    }

    if (bucket === 'hour') {
      const curH = now.getHours();
      const hDl = new Array(curH + 1).fill(0), hUl = new Array(curH + 1).fill(0);
      const add = (id, arr) => {
        const m = this._idx.min5.get(id);
        if (!m) return;
        for (const [st, v] of m) {
          if (st >= today0 && st <= nowMs) {
            const h = Math.floor((st - today0) / 3600e3);
            if (h >= 0 && h <= curH) arr[h] += v;
          }
        }
      };
      add(idDl, hDl); add(idUl, hUl);
      for (let h = 0; h <= curH; h++) { labels.push(h + '时'); dl.push(hDl[h]); ul.push(hUl[h]); }
    } else if (bucket === 'day') {
      const d0 = dayStart(rng.startMs);
      const d1 = dayStart(Math.min(rng.endMs, nowMs));
      const m0 = new Date(d0), m1 = new Date(d1);
      const sameMonth = m0.getMonth() === m1.getMonth() && m0.getFullYear() === m1.getFullYear();
      let cur = new Date(d0);
      while (cur.getTime() <= d1) {
        const s = cur.getTime();
        labels.push(sameMonth ? (cur.getDate() + '日') : ((cur.getMonth() + 1) + '/' + cur.getDate()));
        if (s === today0) { dl.push(todayDl); ul.push(todayUl); }
        else { dl.push(this._at('daily', idDl, s)); ul.push(this._at('daily', idUl, s)); }
        cur = new Date(cur.getFullYear(), cur.getMonth(), cur.getDate() + 1);
      }
    } else {
      const m0 = monthStart(rng.startMs);
      const m1 = monthStart(Math.min(rng.endMs, nowMs));
      const spansYears = new Date(m0).getFullYear() !== new Date(m1).getFullYear();
      let cur = new Date(m0);
      while (cur.getTime() <= m1) {
        const s = cur.getTime();
        const me = new Date(cur.getFullYear(), cur.getMonth() + 1, 1).getTime();
        labels.push(spansYears ? (String(cur.getFullYear()).slice(2) + '/' + (cur.getMonth() + 1)) : ((cur.getMonth() + 1) + '月'));
        if (s === curMonth) {
          const curEnd = Math.min(today0, rng.endMs);
          dl.push(this._sum('daily', idDl, Math.max(s, rng.startMs), curEnd) + todayDl);
          ul.push(this._sum('daily', idUl, Math.max(s, rng.startMs), curEnd) + todayUl);
        } else if (s >= rng.startMs && me <= rng.endMs) {
          dl.push(this._at('monthly', idDl, s));
          ul.push(this._at('monthly', idUl, s));
        } else {
          dl.push(this._sum('daily', idDl, Math.max(s, rng.startMs), Math.min(me, rng.endMs, today0)));
          ul.push(this._sum('daily', idUl, Math.max(s, rng.startMs), Math.min(me, rng.endMs, today0)));
        }
        cur = new Date(cur.getFullYear(), cur.getMonth() + 1, 1);
      }
    }
    const totalDl = dl.reduce((a, b) => a + b, 0);
    const totalUl = ul.reduce((a, b) => a + b, 0);
    return { labels, dl, ul, totalDl, totalUl };
  }

  _prepare() {
    const rng = this._resolveRange();
    const stg = this._settings;
    const now = new Date();
    const nowMs = now.getTime();
    const today0 = dayStart(nowMs);
    const sel = this._selected ? (this._devices || []).find(d => d.key === this._selected) : null;
    const trend = this._trendData(rng, null);
    const devTrend = sel ? this._trendData(rng, sel) : null;
    const shown = sel ? devTrend : trend;

    // 实时在线状态（来自 device_tracker；v1.3）
    const tm = trackerMap(this._hass);
    const track = {};
    let onlineCount = 0;
    for (const d of (this._devices || [])) {
      let known = false, online = false, ip = '', dl = 0, ul = 0, onlineSec = 0, band = '', access = '', wired = false, sigPct = 0, hasSig = false, ssid = '', maxDl = 0, maxUl = 0;
      for (const m of (d.members || [])) {
        const t = m.mac ? tm[m.mac] : null;
        if (!t) continue;
        known = true;
        if (!t.online) continue;
        online = true;
        dl += t.dl; ul += t.ul;
        if (!ip && t.ip) ip = t.ip;
        if (t.onlineSec > onlineSec) onlineSec = t.onlineSec;
        if (t.signalPct > sigPct) { sigPct = t.signalPct; hasSig = true; }
        if (t.band && (!band || t.band === '5G')) band = t.band;
        if (t.access === 'wired') wired = true;
        if (!ssid && t.ssid) ssid = t.ssid;
        if (t.maxDl > maxDl) maxDl = t.maxDl;
        if (t.maxUl > maxUl) maxUl = t.maxUl;
      }
      if (online) onlineCount++;
      // 接入方式优先级：有 Wi-Fi 频段 → Wi-Fi；否则在线且集成标记 wired → 有线
      access = band ? 'wifi' : (wired ? 'wired' : '');
      track[d.key] = { known, online, ip, dl, ul, onlineSec, band, access, sigPct, hasSig, ssid, maxDl, maxUl };
    }
    let wifiOnline = 0, wiredOnline = 0;
    for (const d of (this._devices || [])) {
      const tr = track[d.key];
      if (!tr || !tr.online) continue;
      if (tr.access === 'wired') wiredOnline++;
      else if (tr.access === 'wifi') wifiOnline++;
    }
    const onlineList = (this._devices || []).filter(d => track[d.key] && track[d.key].known)
      .map(d => ({ dev: d, tr: track[d.key] }))
      .sort((a, b) => {
        if (a.tr.online !== b.tr.online) return a.tr.online ? -1 : 1;
        if (a.tr.online && b.tr.online) {
          const sp = (b.tr.dl + b.tr.ul) - (a.tr.dl + a.tr.ul);
          if (Math.abs(sp) > 1e-6) return sp;
        }
        return a.dev.idx - b.dev.idx;
      });

    // 路由器状态（online_devices 传感器的扩展属性）
    const onSt = this._hass && this._hass.states[WAN.online];
    const oa = (onSt && onSt.attributes) || {};
    const cSt = this._hass && this._hass.states[WAN.cpu];
    const mSt = this._hass && this._hass.states[WAN.mem];
    const tSt = this._hass && this._hass.states[WAN.temp];
    const ca = (cSt && cSt.attributes) || {};
    const ma = (mSt && mSt.attributes) || {};
    const mloRaw = (oa.mlo && typeof oa.mlo === 'object') ? oa.mlo : null;
    const router = {
      onlineTotal: Number(oa.total_devices) || 0,
      offlineTotal: Number(oa.offline_devices) || 0,
      uptime: Number(oa.uptime) || 0,
      wan: (oa.wan && typeof oa.wan === 'object') ? oa.wan : null,
      wifi: Array.isArray(oa.wifi) ? oa.wifi : [],
      mlo: mloRaw ? { enabled: !!mloRaw.enabled, supported: !!mloRaw.supported } : null,
      cpu: cSt ? parseFloat(cSt.state) : NaN,
      cores: ca.cores, hz: ca.frequency,
      mem: mSt ? parseFloat(mSt.state) : NaN,
      memTotal: ma.total_memory,
      temp: tSt ? parseFloat(tSt.state) : NaN,
    };

    const allStats = (this._devices || []).map(d => {
      const tr = this._trendData(rng, d);
      let spark = tr.dl.map((v, i) => v + (tr.ul[i] || 0));
      if (spark.length > 40) {
        const chunk = Math.ceil(spark.length / 40);
        const out = [];
        for (let i = 0; i < spark.length; i += chunk) out.push(spark.slice(i, i + chunk).reduce((a, b) => a + b, 0));
        spark = out;
      }
      return { dev: d, dl: tr.totalDl, ul: tr.totalUl, total: tr.totalDl + tr.totalUl, spark };
    });
    const netTotal = trend.totalDl + trend.totalUl;
    allStats.forEach(st => { st.pct = netTotal > 0 ? (st.total / netTotal) * 100 : 0; });
    let devStats = allStats;
    if (stg.hideZero) devStats = allStats.filter(st => st.total > 0 || (sel && st.dev.key === sel.key));

    // 近 12 个月（当前月用 daily 历史天 + 今日 5 分钟实时聚合）
    const idDl = sel ? sel.dl_total : WAN.dl_total;
    const idUl = sel ? sel.ul_total : WAN.ul_total;
    const todayDlY = this._sum('min5', idDl, today0, nowMs + 1);
    const todayUlY = this._sum('min5', idUl, today0, nowMs + 1);
    const mDl = [], mUl = [], mLabels = [];
    for (let k = 11; k >= 0; k--) {
      const d = new Date(now.getFullYear(), now.getMonth() - k, 1);
      const s = d.getTime();
      mLabels.push((d.getMonth() + 1) + '月');
      if (k === 0) {
        mDl.push(this._sum('daily', idDl, s, today0) + todayDlY);
        mUl.push(this._sum('daily', idUl, s, today0) + todayUlY);
      } else {
        mDl.push(this._at('monthly', idDl, s));
        mUl.push(this._at('monthly', idUl, s));
      }
    }

    // 实时速率（近 3 小时）
    const rtIdDl = sel ? sel.dl_speed : WAN.dl_speed;
    const rtIdUl = sel ? sel.ul_speed : WAN.ul_speed;
    const rtDlS = (this._data.rt[rtIdDl] || []).filter(x => x.mean != null);
    const rtUlS = (this._data.rt[rtIdUl] || []).filter(x => x.mean != null);
    const rtLen = Math.max(rtDlS.length, rtUlS.length);
    const rtLabels = [], rtDl = [], rtUl = [];
    for (let i = 0; i < rtLen; i++) {
      const st = (rtDlS[i] && rtDlS[i].start) || (rtUlS[i] && rtUlS[i].start);
      const d = new Date(st);
      rtLabels.push(String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0'));
      rtDl.push(rtDlS[i] ? rtDlS[i].mean : 0);
      rtUl.push(rtUlS[i] ? rtUlS[i].mean : 0);
    }

    const rankMode = this._rankMode;
    const rankAll = [...devStats].sort((a, b) => (rankMode === 'dl' ? b.dl - a.dl : b.ul - a.ul));
    const limit = stg.rankLimit === 'all' ? rankAll.length : (parseInt(stg.rankLimit, 10) || rankAll.length);
    const rank = rankAll.slice(0, Math.max(1, limit));
    const rankMax = Math.max(...rank.map(r => (rankMode === 'dl' ? r.dl : r.ul)), 1e-9);

    // KPI
    const rtDlAll = (this._data.rt[WAN.dl_speed] || []).map(x => x.mean || 0);
    const rtUlAll = (this._data.rt[WAN.ul_speed] || []).map(x => x.mean || 0);
    const stateNum = (id) => { const s = this._hass && this._hass.states[id]; return s ? parseFloat(s.state) : NaN; };
    const spanMs = Math.max(864e5, Math.min(nowMs, rng.endMs) - rng.startMs);
    const rangeDays = Math.max(1, Math.ceil(spanMs / 864e5));
    const kpiIdDl = sel ? sel.dl_total : WAN.dl_total;
    const kpiIdUl = sel ? sel.ul_total : WAN.ul_total;
    const prevDl = this._prevTotal(rng, kpiIdDl);
    const prevUl = this._prevTotal(rng, kpiIdUl);
    const subFor = (total, prev) => {
      if (rng.bucket === 'hour') return rng.key === 'today' ? '今天 00:00 至今' : `${rng.rangeText} · 按小时统计`;
      let t = `日均 ${fmtBytes(total / rangeDays)}`;
      if (prev >= 0.001 && total >= 0.001) {
        const chg = (total - prev) / prev * 100;
        t += ` · 较上期 ${chg >= 0 ? '↑' : '↓'}${Math.abs(chg) >= 100 ? Math.abs(chg).toFixed(0) : Math.abs(chg).toFixed(1)}%`;
      }
      return t;
    };
    const subDl = subFor(shown.totalDl, prevDl);
    const subUl = subFor(shown.totalUl, prevUl);

    // 设备详情（双击设备卡片进入）
    this._detail = null;
    const detailDev = this._detailKey ? (this._devices || []).find(d => d.key === this._detailKey) : null;
    if (detailDev) {
      const validKeys = ['today', 'week', 'month', 'year', 'all'];
      const rk = validKeys.includes(this._detailRange) ? this._detailRange : 'today';
      this._detailRange = rk;
      const rngD = this._detailRng(rk);
      const trD = this._trendData(rngD, detailDev);
      const sumFor = (r) => {
        const t = this._trendData(r, detailDev);
        return { dl: t.totalDl, ul: t.totalUl, total: t.totalDl + t.totalUl, rangeText: r.rangeText, label: r.label };
      };
      const todayD = sumFor(this._detailRng('today'));
      const weekR = this._detailRng('week'), monthR = this._detailRng('month');
      const weekDl = todayD.dl + this._sum('daily', detailDev.dl_total, weekR.startMs, today0);
      const weekUl = todayD.ul + this._sum('daily', detailDev.ul_total, weekR.startMs, today0);
      const monthDl = todayD.dl + this._sum('daily', detailDev.dl_total, monthR.startMs, today0);
      const monthUl = todayD.ul + this._sum('daily', detailDev.ul_total, monthR.startMs, today0);
      const weekD = { dl: weekDl, ul: weekUl, total: weekDl + weekUl, rangeText: weekR.rangeText, label: '本周' };
      const monthD = { dl: monthDl, ul: monthUl, total: monthDl + monthUl, rangeText: monthR.rangeText, label: '本月' };
      const yearD = sumFor(this._detailRng('year'));
      const allD = sumFor(this._detailRng('all'));
      const m12s = new Date(now.getFullYear(), now.getMonth() - 11, 1).getTime();
      const m12r = { key: 'detail_12m', label: '近 12 个月', sub: '按月', bucket: 'month', startMs: m12s, endMs: nowMs + 1, rangeText: rangeText(m12s, nowMs + 1) };
      this._detail = {
        dev: detailDev, tr: trD, rng: rngD, track: track[detailDev.key] || null,
        sums: { today: todayD, week: weekD, month: monthD, year: yearD, all: allD },
        months: this._trendData(m12r, detailDev),
      };
    }

    this._view = {
      range: rng, settings: stg, sel, trend, shown, devTrend, devStats, allStats, rank, rankMax, netTotal,
      hiddenCount: allStats.length - devStats.length,
      track, onlineList, onlineCount, wifiOnline, wiredOnline, router,
      year: { labels: mLabels, dl: mDl, ul: mUl },
      rt: { labels: rtLabels, dl: rtDl, ul: rtUl },
      kpi: {
        dl: shown.totalDl, ul: shown.totalUl,
        subDl, subUl,
        // 近 1 小时 = 最近 12 个 5 分钟采样点
        rtDlPeak: Math.max(...rtDlAll.slice(-12), 0), rtUlPeak: Math.max(...rtUlAll.slice(-12), 0),
        rtDlSpark: rtDlAll.slice(-12), rtUlSpark: rtUlAll.slice(-12),
        wanDl: stateNum(WAN.dl_speed), wanUl: stateNum(WAN.ul_speed),
      },
    };
  }

  /* ---------------- 渲染 ---------------- */

  _render() {
    if (!this.shadowRoot) return;
    if (!this._hass) return;
    if (!this._devices) this._devices = discoverDevices(this._hass);
    this._prepare();
    this.shadowRoot.innerHTML = `<style>${this._css()}</style>${this._html()}`;
    this._drawCharts();
    this._bindEvents();
    this._updateLive();
  }

  _html() {
    if (this._detail) return this._detailHtml();
    const v = this._view, R = v.range, k = v.kpi, sel = v.sel, s = v.settings;
    const dp = fmtBytesParts(k.dl), up = fmtBytesParts(k.ul);
    const nonQuick = !QUICK.includes(this._rangeKey);

    const kpiCards = `
      <div class="kpi dl" style="--glow:rgba(79,140,255,.26)">
        <div class="kpi-top"><span class="kpi-ic">${icon('down', 18)}</span>${this._esc(R.kpi)}下载</div>
        <div class="kpi-val">${dp.num}<span>${dp.unit}</span></div>
        <div class="kpi-sub">${this._esc(k.subDl)}</div>
        <div class="kpi-spark">${buildSpark(v.shown.dl, C.dl, 104, 36, 'sp_dl')}</div>
      </div>
      <div class="kpi ul" style="--glow:rgba(66,201,186,.20)">
        <div class="kpi-top"><span class="kpi-ic">${icon('up', 18)}</span>${this._esc(R.kpi)}上传</div>
        <div class="kpi-val">${up.num}<span>${up.unit}</span></div>
        <div class="kpi-sub">${this._esc(k.subUl)}</div>
        <div class="kpi-spark">${buildSpark(v.shown.ul, C.ul, 104, 36, 'sp_ul')}</div>
      </div>
      <div class="kpi dl" style="--glow:rgba(79,140,255,.26)">
        <div class="kpi-top"><span class="kpi-ic">${icon('down', 18)}</span>当前下载速率</div>
        <div class="kpi-val"><span class="kpi-num" data-live="wan_dl_num">--</span><span data-live="wan_dl_unit">KB/s</span></div>
        <div class="kpi-sub">近 1 小时峰值 ${fmtSpeed(k.rtDlPeak)}</div>
        <div class="kpi-spark">${buildSpark(k.rtDlSpark, C.dl, 104, 36, 'sp_rdl')}</div>
      </div>
      <div class="kpi ul" style="--glow:rgba(66,201,186,.20)">
        <div class="kpi-top"><span class="kpi-ic">${icon('up', 18)}</span>当前上传速率</div>
        <div class="kpi-val"><span class="kpi-num" data-live="wan_ul_num">--</span><span data-live="wan_ul_unit">KB/s</span></div>
        <div class="kpi-sub">近 1 小时峰值 ${fmtSpeed(k.rtUlPeak)}</div>
        <div class="kpi-spark">${buildSpark(k.rtUlSpark, C.ul, 104, 36, 'sp_rul')}</div>
      </div>`;

    const seg = (act, cur, opts) => `<div class="seg">${opts.map(([val, txt]) =>
      `<button data-${act}="${val}" class="${cur === val ? 'on' : ''}">${txt}</button>`).join('')}</div>`;

    const trendTitle = sel
      ? `<span class="dot" style="background:${sel.color}"></span>${this._esc(sel.name)} · 流量趋势`
      : '流量趋势';
    const mergeNote = sel && sel.members && sel.members.length > 1 ? `已合并 ${sel.members.length} 个 MAC` : '';
    const trendSub = sel
      ? `${R.label} · ${R.sub} · ${R.rangeText} · 该设备${mergeNote ? ' · ' + mergeNote : ''}`
      : `${R.label} · ${R.sub} · ${R.rangeText}`;

    const rankRows = v.rank.map((r, i) => {
      const val = this._rankMode === 'dl' ? r.dl : r.ul;
      const pct = this._rankMode === 'dl' ? (v.trend.totalDl > 0 ? val / v.trend.totalDl * 100 : 0) : (v.trend.totalUl > 0 ? val / v.trend.totalUl * 100 : 0);
      const w = Math.max(0, val / v.rankMax * 100);
      const on = sel && sel.key === r.dev.key;
      return `<div class="rank-row ${on ? 'on' : ''}" data-dev="${this._esc(r.dev.key)}">
        <span class="rank-no">${i + 1}</span>
        <span class="rank-name"><i style="background:${r.dev.color}"></i>${this._esc(r.dev.name)}</span>
        <span class="rank-val">${fmtBytes(val)}<em>${pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)}%</em></span>
        <span class="rank-bar"><b style="width:${w.toFixed(1)}%;background:linear-gradient(90deg,${this._rankMode === 'dl' ? '#3b74e8,#7eacff' : '#2aa99b,#7fe3d6'})"></b></span>
      </div>`;
    }).join('');

    const devCards = v.devStats.map(st => {
      const d = st.dev, on = sel && sel.key === d.key;
      const tr = v.track && v.track[d.key];
      const online = tr && tr.known && tr.online;
      return `<div class="dev ${on ? 'on' : ''}" data-dev="${this._esc(d.key)}">
        <div class="dev-hd">
          <span class="dev-ic" style="background:${this._hexA(d.color, .16)};color:${d.color}">${icon(d.icon, 16)}</span>
          <span class="dev-name">${this._esc(d.name)}</span>
          <button class="ren-btn" data-rename="${this._esc(d.key)}" title="重命名设备" aria-label="重命名设备">${icon('edit', 12)}</button>
          ${tr && tr.known ? `<span class="on-dot ${online ? '' : 'off'}" title="${online ? '在线' : '离线'}"></span>` : ''}
        </div>
        <div class="dev-total">${fmtBytes(st.total)}</div>
        <div class="dev-split">
          <span class="dv dl">↓ <b>${fmtBytes(st.dl)}</b></span>
          <span class="dv ul">↑ <b>${fmtBytes(st.ul)}</b></span>
        </div>
        <div class="dev-foot">
          <span class="dev-bar"><b style="width:${Math.min(100, st.pct).toFixed(1)}%;background:${d.color}"></b></span>
          <span class="dev-pct">${st.pct >= 10 ? st.pct.toFixed(0) : st.pct.toFixed(1)}%</span>
        </div>
        <div class="dev-live">
          <span class="dv dl">↓ <b data-live="d${d.idx}_dl">--</b></span>
          <span class="dv ul">↑ <b data-live="d${d.idx}_ul">--</b></span>
          ${online ? accessBadge(tr) : ''}
        </div>
        ${tr && tr.known ? `<div class="dev-meta">${online
          ? `<span>${this._esc(tr.ip || '在线')}</span>${tr.hasSig ? `<span class="on-sig">${sigBars(tr.sigPct, 11)}<em>${tr.sigPct}%</em></span>` : ''}${tr.onlineSec ? `<span>在线 ${this._esc(fmtDurShort(tr.onlineSec))}</span>` : ''}`
          : '<span class="off-txt">当前离线</span>'}</div>` : ''}
      </div>`;
    }).join('');

    const selBar = sel ? `<div class="selbar">
      <span class="dot" style="background:${sel.color}"></span>
      <span>正在查看 <b>${this._esc(sel.name)}</b> 的流量</span>
      ${mergeNote ? `<span class="selbar-range">${mergeNote}</span>` : ''}
      <span class="selbar-range">${this._esc(R.label)} · ${this._esc(R.rangeText)}</span>
      <button class="back dt-open" data-detail-open="${this._esc(sel.key)}">设备详情 →</button>
      <button class="back" data-act="back">← 返回全网总览</button>
    </div>` : '';

    const ds = this._earliestDay ? toInputDate(this._earliestDay) : '';
    const subLine = `小米 BE6500 · 实时速率 2 秒刷新 · ${ds ? '数据起点 ' + ds + ' · ' : ''}长期统计永久保留`;

    // ---- 实时在线设备面板 ----
    const onlineCards = (v.onlineList || []).map(({ dev: d, tr }) => {
      const on = tr.online;
      const isSel = sel && sel.key === d.key;
      return `<div class="on-card ${on ? '' : 'off'} ${isSel ? 'on' : ''}" data-dev="${this._esc(d.key)}">
        <div class="on-top">
          <span class="on-dot ${on ? '' : 'off'}"></span>
          <span class="on-ic" style="background:${this._hexA(d.color, .16)};color:${d.color}">${icon(d.icon, 14)}</span>
          <span class="on-name">${this._esc(d.name)}</span>
          <button class="ren-btn" data-rename="${this._esc(d.key)}" title="重命名设备" aria-label="重命名设备">${icon('edit', 12)}</button>
        </div>
        ${on ? `<div class="on-speed">
          <span class="dv dl">↓ <b data-live="tk${d.idx}_dl">--</b></span>
          <span class="dv ul">↑ <b data-live="tk${d.idx}_ul">--</b></span>
          ${accessBadge(tr)}
        </div>
        <div class="on-meta">
          <span class="on-ip">${this._esc(tr.ip || '已连接')}${tr.onlineSec ? ' · 在线 ' + this._esc(fmtDurShort(tr.onlineSec)) : ''}</span>
          ${tr.hasSig ? `<span class="on-sig">${sigBars(tr.sigPct)}<em>${tr.sigPct}%</em></span>` : ''}
        </div>` : `<div class="on-speed off-line">离线中 · 历史流量继续保留</div>
        <div class="on-meta"><span class="on-ip">${this._esc(d.name)}</span></div>`}
      </div>`;
    }).join('');
    const onlinePanel = (s.showOnline !== false && v.onlineList && v.onlineList.length) ? `
      <section class="panel online-panel">
        <div class="panel-hd">
          <div>
            <h2>实时在线设备 <span class="on-badge"><i></i>${v.onlineCount} 台在线${v.onlineList.length - v.onlineCount ? ` · ${v.onlineList.length - v.onlineCount} 台离线` : ''}</span></h2>
            <p class="panel-sub">接入方式：Wi-Fi ${v.wifiOnline} 台（5G / 2.4G）· 有线 ${v.wiredOnline} 台${v.wifiOnline + v.wiredOnline < v.onlineCount ? ` · 未知 ${v.onlineCount - v.wifiOnline - v.wiredOnline} 台` : ''} · 单击联动趋势 · 双击查看设备详情</p>
          </div>
          <div class="legend"><span><i style="background:#34d399"></i>在线</span><span><i style="background:#64748b"></i>离线</span></div>
        </div>
        <div class="on-grid">${onlineCards}</div>
      </section>` : '';

    // ---- 路由器状态面板 ----
    const rt = v.router || {};
    const wan = rt.wan;
    const wanType = wan ? ({ dhcp: 'DHCP 自动获取', pppoe: 'PPPoE 拨号', static: '静态 IP' }[wan.wan_type] || String(wan.wan_type || '').toUpperCase()) : '';
    const sysCard = `<div class="rt-card sys">
      <div class="rt-hd"><span class="rt-ic">${icon('router', 15)}</span><span>系统状态</span><span class="rt-tag">2 秒刷新</span></div>
      <div class="rt-kv"><span>在线设备</span><b><span data-live="online">--</span>${rt.onlineTotal ? ` / ${rt.onlineTotal}` : ''}</b><span>CPU</span><b><span data-live="cpu">--</span>${rt.cores ? ` · ${rt.cores} 核` : ''}</b></div>
      <div class="rt-kv"><span>内存</span><b><span data-live="mem">--</span>${rt.memTotal ? ` / ${rt.memTotal}` : ''}</b><span>温度</span><b><span data-live="temp">--</span></b></div>
      <div class="rt-kv"><span>运行时长</span><b data-live="uptime">--</b><span>型号</span><b>小米 BE6500</b></div>
    </div>`;
    const wanCard = wan ? `<div class="rt-card wan ${wan.link ? '' : 'down'}">
      <div class="rt-hd"><span class="rt-ic">${icon('globe', 15)}</span><span>外网连接</span><span class="rt-tag ${wan.link ? 'ok' : 'bad'}">${wan.link ? '已连接 · 60 秒刷新' : '未连接'}</span></div>
      <div class="rt-big">${this._esc(wan.ip || '--')}</div>
      <div class="rt-kv"><span>方式</span><b>${this._esc(wanType || '--')}</b><span>网关</span><b>${this._esc(wan.gateway || '--')}</b></div>
      <div class="rt-kv"><span>DNS</span><b>${this._esc(wan.dns || '--')}</b><span>IPv6</span><b>${wan.ipv6_up ? '已启用' : '未启用'}</b></div>
    </div>` : '';
    const mlo = rt.mlo;
    const wifiCards = (rt.wifi || []).map(w => {
      const is5 = w.band === '5G';
      const tag = wifiTag(w, mlo);
      const tagTitle = (mlo && mlo.supported && !mlo.enabled) ? 'BE6500 硬件支持 Wi-Fi 7，开启 MLO 多链路后切换到 Wi-Fi 7' : '';
      return `<div class="rt-card wifi ${is5 ? 'w5' : 'w24'}">
        <div class="rt-hd"><span class="rt-ic">${icon('wifi', 15)}</span><span>${this._esc(w.band || 'Wi-Fi')} Wi-Fi</span><span class="rt-tag"${tagTitle ? ` title="${tagTitle}"` : ''}>${this._esc(tag)}</span></div>
        <div class="rt-big">${this._esc(w.ssid || '--')}</div>
        <div class="rt-kv"><span>信道</span><b>${w.channel || '--'}</b><span>在线设备</span><b>${w.clients != null ? w.clients + ' 台' : '--'}</b></div>
        <div class="rt-kv"><span>加密</span><b>${this._esc(encLabel(w.encryption))}</b><span>频段</span><b>${this._esc(w.band || '--')}</b></div>
      </div>`;
    }).join('');
    const wifiNote = (mlo && mlo.enabled)
      ? `<div class="rt-note ok">${icon('wifi', 14)}<span><b>MLO 多链路已开启</b>，正以 Wi-Fi 7（802.11be）模式运行。</span></div>`
      : ((mlo && mlo.supported)
        ? `<div class="rt-note warn">${icon('info', 14)}<span>BE6500 是 <b>Wi-Fi 7</b> 路由器，但当前<b>未开启 MLO 多链路</b>，双频实际运行在 Wi-Fi 6 模式。到路由器后台「Wi-Fi 设置 → MLO 设置」开启（需先开启多频合一、关闭 Wi-Fi 5 兼容模式），这里会自动显示 Wi-Fi 7。</span></div>`
        : '');
    const routerPanel = `
      <section class="panel rt-panel">
        <div class="panel-hd">
          <div>
            <h2>路由器状态 <span class="rt-hw">Wi-Fi 7 路由器</span></h2>
            <p class="panel-sub">小米 BE6500 · 系统 / 外网 / 双频 Wi-Fi · 系统与速率 2 秒刷新，WAN、Wi-Fi 与 MLO 60 秒刷新</p>
          </div>
          <span class="rt-upd">${icon('clock', 13)} 更新于 <b data-live="clock">--:--:--</b></span>
        </div>
        <div class="rt-grid">${sysCard}${wanCard}${wifiCards}</div>
        ${wifiNote}
      </section>`;

    // ---- 设置面板 ----
    const defStart = this._custom.start || toInputDate(Date.now() - 29 * 864e5);
    const defEnd = this._custom.end || toInputDate(Date.now());
    const presetChips = PRESET_KEYS.map(key =>
      `<button class="chip ${this._rangeKey === key ? 'on' : ''}" data-preset="${key}">${PRESETS[key].label}</button>`).join('');
    const setPop = this._settingsOpen ? `
      <div class="set-mask" data-act="close-set"></div>
      <div class="set-pop">
        <div class="set-hd"><h3>显示与时间设置</h3><button class="x" data-act="close-set" title="关闭">✕</button></div>
        <div class="set-sec">
          <div class="set-label">快捷时间范围</div>
          <div class="chips">${presetChips}</div>
        </div>
        <div class="set-sec">
          <div class="set-label">自定义日期范围</div>
          <div class="dates">
            <input type="date" data-custom="start" value="${defStart}">
            <span>至</span>
            <input type="date" data-custom="end" value="${defEnd}">
            <button class="btn-primary" data-act="apply-custom">应用</button>
          </div>
          <div class="set-hint">≤ 120 天按天显示，更长按月显示；开始和结束是同一天时按小时显示</div>
          ${this._setMsg ? `<div class="set-err">${this._esc(this._setMsg)}</div>` : ''}
        </div>
        <div class="set-sec">
          <div class="set-label">趋势图样式</div>
          <div class="seg small">
            <button data-charttype="area" class="${s.chart === 'area' ? 'on' : ''}">面积图</button>
            <button data-charttype="bar" class="${s.chart === 'bar' ? 'on' : ''}">柱状图</button>
          </div>
        </div>
        <div class="set-sec">
          <div class="set-label">排行榜显示条数</div>
          <div class="seg small">
            <button data-ranklimit="5" class="${s.rankLimit === '5' ? 'on' : ''}">前 5</button>
            <button data-ranklimit="8" class="${s.rankLimit === '8' ? 'on' : ''}">前 8</button>
            <button data-ranklimit="all" class="${s.rankLimit === 'all' ? 'on' : ''}">全部</button>
          </div>
        </div>
        <div class="set-sec">
          <label class="sw-row"><span>隐藏零流量设备</span><span class="sw"><input type="checkbox" data-opt="hideZero" ${s.hideZero ? 'checked' : ''}><i></i></span></label>
          <label class="sw-row"><span>显示实时速率面板</span><span class="sw"><input type="checkbox" data-opt="showRt" ${s.showRt !== false ? 'checked' : ''}><i></i></span></label>
          <label class="sw-row"><span>显示实时在线设备</span><span class="sw"><input type="checkbox" data-opt="showOnline" ${s.showOnline !== false ? 'checked' : ''}><i></i></span></label>
        </div>
        <div class="set-sec">
          <button class="btn" data-act="csv">导出当前范围 CSV</button>
        </div>
        <div class="set-note">当前时间范围、图表样式、排行方式、下载/上传切换、选中设备等都会自动记住，并同步到你的 Home Assistant 账号：HA 重启、刷新页面、换浏览器或清缓存后都会恢复上次状态。<br>数据来自 Home Assistant 长期统计，永久保留。路由器重启后计数器归零会被自动识别，不影响累计；树莓派关机期间不采样，恢复后继续累计。</div>
        <div class="set-ft">
          <button class="btn" data-act="reset-prefs">恢复默认</button>
          <button class="btn-primary" data-act="close-set">完成</button>
        </div>
      </div>` : '';

    // ---- 设备重命名弹窗 ----
    const renamePop = this._renamePopHtml();

    return `<div class="nt">
      <header class="hd">
        <div class="hd-l">
          <div class="logo">${icon('router', 24)}</div>
          <div>
            <h1>网络流量监控</h1>
            <p class="sub">${subLine}</p>
          </div>
        </div>
        <div class="hd-r">
          ${sel ? `<button class="back" data-act="back">← 返回全网</button>` : ''}
          ${seg('period', QUICK.includes(this._rangeKey) ? this._rangeKey : '', [['today', '今日'], ['week', '本周'], ['month', '本月'], ['year', '今年']])}
          <button class="more ${nonQuick || this._settingsOpen ? 'on' : ''}" data-act="settings">⚙ ${nonQuick ? this._esc(R.label) : '设置'}</button>
        </div>
      </header>

      ${selBar}

      <section class="kpis">${kpiCards}</section>

      <section class="row-main">
        <div class="panel">
          <div class="panel-hd">
            <div>
              <h2>${trendTitle}</h2>
              <p class="panel-sub">${this._esc(trendSub)}</p>
            </div>
            <div class="legend">
              <span><i style="background:${C.dl}"></i>下载</span>
              <span><i style="background:${C.ul}"></i>上传</span>
            </div>
          </div>
          <div class="chart-wrap" data-chart="trend" data-id="trend"></div>
        </div>
        <div class="panel">
          <div class="panel-hd">
            <div>
              <h2>设备流量排行</h2>
              <p class="panel-sub">${this._esc(R.label)} · 点击查看设备趋势</p>
            </div>
            ${seg('rank', this._rankMode, [['dl', '下载'], ['ul', '上传']])}
          </div>
          <div class="rank-list">${rankRows || '<div class="empty-box">暂无设备数据</div>'}</div>
        </div>
      </section>

      ${onlinePanel}

      <section class="row-two ${s.showRt !== false ? '' : 'single'}">
        <div class="panel">
          <div class="panel-hd">
            <div>
              <h2>${sel ? this._esc(sel.name) + ' · 近 12 个月' : '近 12 个月流量'}</h2>
              <p class="panel-sub">每月下载 / 上传</p>
            </div>
            <div class="legend">
              <span><i style="background:${C.dl}"></i>下载</span>
              <span><i style="background:${C.ul}"></i>上传</span>
            </div>
          </div>
          <div class="chart-wrap" data-chart="year" data-id="year"></div>
        </div>
        ${s.showRt !== false ? `<div class="panel">
          <div class="panel-hd">
            <div>
              <h2>${sel ? this._esc(sel.name) + ' · 实时速率' : '实时速率'}</h2>
              <p class="panel-sub">近 3 小时 · 5 分钟采样</p>
            </div>
            <div class="legend">
              <span><i style="background:${C.dl}"></i>下载</span>
              <span><i style="background:${C.ul}"></i>上传</span>
            </div>
          </div>
          <div class="chart-wrap" data-chart="rt" data-id="rt"></div>
        </div>` : ''}
      </section>

      <section class="panel">
        <div class="panel-hd">
          <div>
            <h2>设备明细</h2>
            <p class="panel-sub">共 ${v.devStats.length} 台设备${v.hiddenCount ? `（已隐藏 ${v.hiddenCount} 台零流量）` : ''} · 数值为${this._esc(R.label)}流量 · 单击查看趋势 · 双击查看设备详情 · 点 ✎ 可重命名</p>
          </div>
        </div>
        <div class="dev-grid">${devCards || '<div class="empty-box">暂无设备数据</div>'}</div>
      </section>

      ${routerPanel}

      ${setPop}
      ${renamePop}
    </div>`;
  }

  _renamePopHtml() {
    const renDev = this._renameKey ? (this._devices || []).find(d => d.key === this._renameKey) : null;
    if (!renDev) return '';
    const renMacs = (renDev.members || []).map(m => m.mac).filter(Boolean).join(' / ');
    return `
      <div class="rn-mask" data-act="close-rename">
        <div class="rn-pop" role="dialog" aria-modal="true" aria-label="重命名设备">
          <div class="set-hd"><h3>重命名设备</h3><button class="x" data-act="close-rename" title="关闭">✕</button></div>
          <div class="rn-info">
            <div><span>路由器识别名</span><b>${this._esc(renDev.baseName || FRIENDLY[renDev.key] || renDev.key)}</b></div>
            ${renMacs ? `<div><span>MAC 地址</span><b class="mono">${this._esc(renMacs)}</b></div>` : ''}
          </div>
          <div class="set-label" style="margin-top:12px">自定义名称（留空 = 使用默认名称）</div>
          <input class="rn-input" type="text" data-rename-input maxlength="24" placeholder="${this._esc(renDev.baseName || renDev.key)}" value="${this._esc(this._renameVal || '')}" autocomplete="off" spellcheck="false">
          ${this._renameMsg ? `<div class="set-err">${this._esc(this._renameMsg)}</div>` : ''}
          <div class="rn-hint">改名后设备卡片、实时在线、设备排行、趋势图标题、设备详情与 CSV 导出会统一使用新名称；并同步到你的 Home Assistant 账号，换浏览器或手机打开也会保持一致。只影响本仪表盘显示，不会改动 HA 里的实体 ID。</div>
          <div class="set-ft">
            <button class="btn" data-act="reset-rename">恢复默认</button>
            <div class="rn-ft-r">
              <button class="btn" data-act="close-rename">取消</button>
              <button class="btn-primary" data-act="save-rename">保存</button>
            </div>
          </div>
        </div>
      </div>`;
  }

  _detailHtml() {
    const D = this._detail;
    if (!D) return '';
    const d = D.dev, tr = D.track || {}, s = D.sums, rng = D.rng;
    const online = !!(tr.known && tr.online);
    const dc = this._detailChart === 'bar' ? 'bar' : 'area';
    const macs = (d.members || []).map(m => m.mac).filter(Boolean).join(' / ') || d.mac || '--';
    const kpis = [
      ['today', '今日', s.today], ['week', '本周', s.week], ['month', '本月', s.month],
      ['year', '今年', s.year], ['all', '累计', s.all],
    ].map(([k, label, v]) => {
      const dlP = v.total > 0 ? (v.dl / v.total * 100) : 0;
      return `<button class="dt-kpi ${this._detailRange === k ? 'on' : ''}" data-detail-range="${k}" title="查看${label}流量曲线">
        <span class="dt-kpi-h"><i style="background:${k === 'all' ? C.orange : C.dl}"></i>${label}</span>
        <b class="dt-kpi-v">${fmtBytes(v.total)}</b>
        <span class="dt-kpi-s"><em class="dl">↓ ${fmtBytes(v.dl)}</em><em class="ul">↑ ${fmtBytes(v.ul)}</em></span>
        <span class="dt-kpi-bar"><i style="width:${dlP.toFixed(1)}%;background:${C.dl}"></i><i style="width:${(100 - dlP).toFixed(1)}%;background:${C.ul}"></i></span>
      </button>`;
    }).join('');
    const infoRows = [
      ['在线状态', online ? `<span class="dt-on"><i></i>在线</span>` : `<span class="dt-on off"><i></i>离线</span>`],
      ['接入方式', online ? `${accessBadge(tr) || '<span class="dt-muted">--</span>'}${tr.ssid ? `<span class="dt-ssid">${this._esc(tr.ssid)}</span>` : ''}` : `<span class="dt-muted">离线（无当前接入）</span>`],
      ['IP 地址', `<span class="mono">${this._esc((online && tr.ip) || '--')}</span>`],
      ['MAC 地址', `<span class="mono">${this._esc(macs)}</span>`],
      ['信号强度', online && tr.hasSig ? `<span class="dt-sig">${sigBars(tr.sigPct, 13)}<em>${tr.sigPct}%</em></span>` : `<span class="dt-muted">--</span>`],
      ['在线时长', online && tr.onlineSec ? this._esc(fmtDur(tr.onlineSec)) : `<span class="dt-muted">--</span>`],
      ['数据起点', `<span class="mono">${this._earliestDay ? this._esc(toInputDate(this._earliestDay)) : '--'}</span>`],
    ].map(([k, v]) => `<div class="dt-kv"><span>${k}</span><b>${v}</b></div>`).join('');
    return `<div class="nt dt-view">
      <div class="dt-top">
        <button class="back dt-back" data-act="detail-back">← 返回总览</button>
        <span class="dt-crumb">设备详情</span>
      </div>
      <div class="dt-hero">
        <div class="dt-id">
          <span class="dt-ic" style="background:${this._hexA(d.color, .16)};color:${d.color}">${icon(d.icon, 26)}</span>
          <div class="dt-id-txt">
            <h1>${this._esc(d.name)}<button class="ren-btn dt-ren" data-rename="${this._esc(d.key)}" title="重命名设备" aria-label="重命名设备">${icon('edit', 14)}</button></h1>
            <p class="dt-sub">
              ${online ? `<span class="dt-on"><i></i>在线</span>` : `<span class="dt-on off"><i></i>离线</span>`}
              ${online ? accessBadge(tr) : ''}
              ${online && tr.ip ? `<span>IP ${this._esc(tr.ip)}</span>` : ''}
              ${online && tr.ssid ? `<span>SSID ${this._esc(tr.ssid)}</span>` : ''}
              ${online && tr.onlineSec ? `<span>在线 ${this._esc(fmtDurShort(tr.onlineSec))}</span>` : ''}
            </p>
          </div>
        </div>
        <div class="dt-live">
          <div class="dt-lv dl"><span>当前下载</span><b><span data-live="d${d.idx}_dl">--</span></b></div>
          <div class="dt-lv ul"><span>当前上传</span><b><span data-live="d${d.idx}_ul">--</span></b></div>
        </div>
      </div>
      <div class="dt-kpis">${kpis}</div>
      <section class="panel dt-main">
        <div class="panel-hd">
          <div>
            <h2>${this._esc(d.name)} · ${this._esc(rng.label)}流量</h2>
            <p class="panel-sub">${this._esc(rng.sub)} · ${this._esc(rng.rangeText)} · 下载 / 上传</p>
          </div>
          <div class="dt-tools">
            <div class="seg small">
              <button data-detail-chart="area" class="${dc === 'area' ? 'on' : ''}">曲线图</button>
              <button data-detail-chart="bar" class="${dc === 'bar' ? 'on' : ''}">柱状图</button>
            </div>
            <div class="legend"><span><i style="background:${C.dl}"></i>下载</span><span><i style="background:${C.ul}"></i>上传</span></div>
          </div>
        </div>
        <div class="chart-wrap" data-chart="detail" data-id="detail"></div>
      </section>
      <section class="row-two dt-row">
        <div class="panel">
          <div class="panel-hd">
            <div><h2>近 12 个月流量</h2><p class="panel-sub">每月下载 / 上传 · ${this._esc(d.name)}</p></div>
            <div class="legend"><span><i style="background:${C.dl}"></i>下载</span><span><i style="background:${C.ul}"></i>上传</span></div>
          </div>
          <div class="chart-wrap" data-chart="detail-year" data-id="detail-year"></div>
        </div>
        <div class="panel">
          <div class="panel-hd">
            <div><h2>设备信息</h2><p class="panel-sub">当前连接状态与统计信息</p></div>
          </div>
          <div class="dt-info">${infoRows}</div>
        </div>
      </section>
      ${this._renamePopHtml()}
    </div>`;
  }

  _esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  _hexA(hex, a) {
    const h = hex.replace('#', '');
    const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16);
    return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
  }

  /* ---------------- 图表绘制 ---------------- */

  _drawCharts() {
    if (this._detail) { this._drawDetailCharts(); return; }
    const sr = this.shadowRoot;
    const v = this._view;
    if (!sr || !v) return;
    this._charts = {};
    sr.querySelectorAll('.chart-wrap').forEach(wrap => {
      const kind = wrap.dataset.chart;
      const W = Math.max(280, Math.floor(wrap.clientWidth || 600));
      const H = Math.max(kind === 'trend' ? 252 : 212, Math.floor(wrap.clientHeight || 0));
      let res;
      if (kind === 'trend') {
        const opts = {
          id: 'trend', width: W, height: H,
          labels: v.shown.labels,
          series: [
            { name: '下载', color: C.dl, values: v.shown.dl },
            { name: '上传', color: C.ul, values: v.shown.ul },
          ],
          emptyText: v.sel ? '该设备该时间段暂无流量数据' : '该时间段暂无流量数据 · 统计正在积累中',
        };
        res = (v.settings && v.settings.chart === 'bar') ? buildBars(opts) : buildArea(opts);
      } else if (kind === 'year') {
        res = buildBars({
          id: 'year', width: W, height: H,
          labels: v.year.labels,
          series: [
            { name: '下载', color: C.dl, values: v.year.dl },
            { name: '上传', color: C.ul, values: v.year.ul },
          ],
        });
      } else if (kind === 'rt') {
        if (!v.rt.labels.length) {
          wrap.innerHTML = `<div class="chart-empty">暂无实时速率数据</div>`;
          return;
        }
        res = buildArea({
          id: 'rt', width: W, height: H,
          labels: v.rt.labels,
          series: [
            { name: '下载', color: C.dl, values: v.rt.dl },
            { name: '上传', color: C.ul, values: v.rt.ul },
          ],
          unitLabel: 'MB/s',
          fmt: (x) => fmtSpeed(x),
          padL: 50,
        });
      }
      if (!res) return;
      wrap.innerHTML = res.svg + `<div class="tip"></div>`;
      this._charts[wrap.dataset.id] = res.meta;
    });
    this._bindHover();
  }

  _drawDetailCharts() {
    const sr = this.shadowRoot;
    const D = this._detail;
    if (!sr || !D) return;
    this._charts = {};
    sr.querySelectorAll('.chart-wrap').forEach(wrap => {
      const kind = wrap.dataset.chart;
      const W = Math.max(280, Math.floor(wrap.clientWidth || 600));
      const H = Math.max(kind === 'detail' ? 320 : 220, Math.floor(wrap.clientHeight || 0));
      let res;
      if (kind === 'detail') {
        const o = {
          id: 'detail', width: W, height: H,
          labels: D.tr.labels,
          series: [
            { name: '下载', color: C.dl, values: D.tr.dl },
            { name: '上传', color: C.ul, values: D.tr.ul },
          ],
          emptyText: '该设备该时段暂无流量数据',
        };
        res = (this._detailChart === 'bar') ? buildBars(o) : buildArea(o);
      } else if (kind === 'detail-year') {
        res = buildBars({
          id: 'detail-year', width: W, height: H,
          labels: D.months.labels,
          series: [
            { name: '下载', color: C.dl, values: D.months.dl },
            { name: '上传', color: C.ul, values: D.months.ul },
          ],
          emptyText: '暂无历史月流量数据',
        });
      }
      if (!res) return;
      wrap.innerHTML = res.svg + `<div class="tip"></div>`;
      this._charts[wrap.dataset.id] = res.meta;
    });
    this._bindHover();
  }

  _bindHover() {
    const sr = this.shadowRoot;
    sr.querySelectorAll('.chart-wrap').forEach(wrap => {
      const meta = this._charts[wrap.dataset.id];
      if (!meta) return;
      const tip = wrap.querySelector('.tip');
      const hv = wrap.querySelector('.hvg');
      let hideTimer = null;
      const hide = () => { if (tip) tip.classList.remove('on'); if (hv) hv.innerHTML = ''; };
      const showAt = (clientX) => {
        const r = wrap.getBoundingClientRect();
        const px = clientX - r.left;
        const { n, padL, padR, W } = meta;
        if (px < padL - 8 || px > W - padR + 8) { hide(); return; }
        let i = meta.hit ? meta.hit(px) : (n <= 1 ? 0 : Math.round((px - padL) / (W - padL - padR) * (n - 1)));
        i = Math.max(0, Math.min(n - 1, i));
        if (hv) hv.innerHTML = meta.hoverHtml(i);
        if (tip) {
          tip.innerHTML = meta.tipHtml(i);
          tip.classList.add('on');
          const tw = tip.offsetWidth || 140;
          let lx = px + 14;
          if (lx + tw > W) lx = px - tw - 14;
          tip.style.left = Math.max(4, lx) + 'px';
          tip.style.top = '8px';
        }
      };
      wrap.onmousemove = (e) => showAt(e.clientX);
      wrap.onmouseleave = hide;
      // 触屏：按住 / 滑动时显示当前点数值，松手 3 秒后收起
      wrap.ontouchstart = (e) => { clearTimeout(hideTimer); if (e.touches && e.touches[0]) showAt(e.touches[0].clientX); };
      wrap.ontouchmove = (e) => { clearTimeout(hideTimer); if (e.touches && e.touches[0]) showAt(e.touches[0].clientX); };
      wrap.ontouchend = () => { clearTimeout(hideTimer); hideTimer = setTimeout(hide, 3000); };
    });
  }

  _bindEvents() {
    const sr = this.shadowRoot;
    sr.querySelectorAll('[data-period]').forEach(b => {
      b.onclick = () => {
        if (!b.dataset.period) return;
        this._rangeKey = b.dataset.period;
        this._settingsOpen = false;
        this._setMsg = '';
        this._savePrefs();
        this._render();
      };
    });
    sr.querySelectorAll('[data-preset]').forEach(b => {
      b.onclick = () => {
        this._rangeKey = b.dataset.preset;
        this._settingsOpen = false;
        this._setMsg = '';
        this._savePrefs();
        this._render();
      };
    });
    sr.querySelectorAll('[data-rank]').forEach(b => {
      b.onclick = () => { this._rankMode = b.dataset.rank; this._savePrefs(); this._render(); };
    });
    sr.querySelectorAll('[data-dev]').forEach(el => {
      const canDetail = el.classList.contains('dev') || el.classList.contains('on-card');
      if (!canDetail) { el.onclick = () => this._selectDevice(el.dataset.dev); return; }
      el.onclick = (e) => {
        if (e.target && e.target.closest && e.target.closest('[data-rename]')) return;
        if (el._ntTimer) clearTimeout(el._ntTimer);
        el._ntTimer = setTimeout(() => { el._ntTimer = null; this._selectDevice(el.dataset.dev); }, 220);
      };
      el.ondblclick = (e) => {
        if (e.target && e.target.closest && e.target.closest('[data-rename]')) return;
        if (el._ntTimer) { clearTimeout(el._ntTimer); el._ntTimer = null; }
        e.preventDefault();
        this._openDetail(el.dataset.dev);
      };
    });
    sr.querySelectorAll('[data-detail-open]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); this._openDetail(b.dataset.detailOpen); };
    });
    if (this._detail) {
      const dback = sr.querySelector('[data-act="detail-back"]');
      if (dback) dback.onclick = () => this._closeDetail();
      sr.querySelectorAll('[data-detail-range]').forEach(b => {
        b.onclick = () => { this._detailRange = b.dataset.detailRange; this._render(); };
      });
      sr.querySelectorAll('[data-detail-chart]').forEach(b => {
        b.onclick = () => {
          this._detailChart = b.dataset.detailChart === 'bar' ? 'bar' : 'area';
          this._savePrefs();
          this._render();
        };
      });
    }
    sr.querySelectorAll('[data-rename]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); this._openRename(b.dataset.rename); };
    });
    sr.querySelectorAll('[data-act="close-rename"]').forEach(b => {
      b.onclick = (e) => {
        if (b.classList.contains('rn-mask') && e.target !== b) return;
        this._renameKey = null; this._renameMsg = '';
        this._render();
      };
    });
    const rinp = sr.querySelector('[data-rename-input]');
    if (rinp) {
      rinp.oninput = () => { this._renameVal = rinp.value; if (this._renameMsg) this._renameMsg = ''; };
      rinp.onkeydown = (e) => {
        if (e.key === 'Enter') { e.preventDefault(); this._commitRename(false); }
      };
    }
    const rsave = sr.querySelector('[data-act="save-rename"]');
    if (rsave) rsave.onclick = () => this._commitRename(false);
    const rreset = sr.querySelector('[data-act="reset-rename"]');
    if (rreset) rreset.onclick = () => this._commitRename(true);
    sr.querySelectorAll('[data-act="back"]').forEach(b => {
      b.onclick = () => { this._selected = null; this._savePrefs(); this._render(); };
    });
    const gear = sr.querySelector('[data-act="settings"]');
    if (gear) gear.onclick = () => {
      this._settingsOpen = !this._settingsOpen;
      this._setMsg = '';
      this._render();
    };
    sr.querySelectorAll('[data-act="close-set"]').forEach(b => {
      b.onclick = () => { this._settingsOpen = false; this._setMsg = ''; this._render(); };
    });
    sr.querySelectorAll('[data-charttype]').forEach(b => {
      b.onclick = () => { this._settings.chart = b.dataset.charttype; this._savePrefs(); this._render(); };
    });
    sr.querySelectorAll('[data-ranklimit]').forEach(b => {
      b.onclick = () => { this._settings.rankLimit = b.dataset.ranklimit; this._savePrefs(); this._render(); };
    });
    sr.querySelectorAll('[data-opt]').forEach(inp => {
      inp.onchange = () => {
        this._settings[inp.dataset.opt] = inp.checked;
        this._savePrefs();
        this._render();
      };
    });
    const apply = sr.querySelector('[data-act="apply-custom"]');
    if (apply) apply.onclick = () => {
      const sEl = sr.querySelector('[data-custom="start"]');
      const eEl = sr.querySelector('[data-custom="end"]');
      const sv = sEl ? sEl.value : '', ev = eEl ? eEl.value : '';
      if (!sv || !ev) { this._setMsg = '请选择开始与结束日期'; this._render(); return; }
      const sMs = parseYMD(sv, false), eMs = parseYMD(ev, true);
      if (sMs == null || eMs == null || sMs > eMs) { this._setMsg = '开始日期不能晚于结束日期'; this._render(); return; }
      this._custom = { start: sv, end: ev };
      this._rangeKey = 'custom';
      this._setMsg = '';
      this._settingsOpen = false;
      this._savePrefs();
      this._render();
    };
    const csv = sr.querySelector('[data-act="csv"]');
    if (csv) csv.onclick = () => this._exportCsv();
    const reset = sr.querySelector('[data-act="reset-prefs"]');
    if (reset) reset.onclick = () => {
      this._rangeKey = 'month';
      this._custom = { start: '', end: '' };
      this._settings = { chart: 'area', rankLimit: 'all', hideZero: false, showRt: true, showOnline: true };
      this._rankMode = 'dl';
      this._detailChart = 'area';
      this._detailKey = null;
      this._detailRange = 'today';
      this._selected = null;
      this._aliases = {};
      this._renameKey = null;
      this._renameVal = '';
      this._renameMsg = '';
      this._setMsg = '';
      this._applyAliases();
      this._savePrefs();
      this._render();
    };
  }

  _openRename(key) {
    const d = (this._devices || []).find(x => x.key === key);
    if (!d) return;
    this._settingsOpen = false;
    this._setMsg = '';
    this._renameKey = key;
    this._renameVal = this._aliases[key] || '';
    this._renameMsg = '';
    this._render();
    setTimeout(() => {
      const inp = this.shadowRoot && this.shadowRoot.querySelector('[data-rename-input]');
      if (inp) { inp.focus(); inp.select(); }
    }, 0);
  }

  _commitRename(reset) {
    const key = this._renameKey;
    if (!key) return;
    const d = (this._devices || []).find(x => x.key === key);
    if (!d) { this._renameKey = null; this._render(); return; }
    const base = d.baseName || FRIENDLY[key] || key;
    let val = reset ? '' : String(this._renameVal || '').replace(/\s+/g, ' ').trim().slice(0, 24);
    if (val === base) val = '';
    if (val) this._aliases[key] = val; else delete this._aliases[key];
    this._renameKey = null;
    this._renameVal = '';
    this._renameMsg = '';
    this._savePrefs();
    this._applyAliases();
    this._render();
  }

  _openDetail(key) {
    const d = (this._devices || []).find(x => x.key === key);
    if (!d) return;
    this._settingsOpen = false;
    this._setMsg = '';
    this._renameKey = null;
    this._renameVal = '';
    this._renameMsg = '';
    this._detailKey = key;
    this._detailRange = 'today';
    this._render();
    try {
      const top = this.getBoundingClientRect().top + (window.pageYOffset || 0) - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    } catch (e) { /* ignore */ }
  }

  _closeDetail() {
    this._detailKey = null;
    this._detail = null;
    this._detailRange = 'today';
    this._render();
    try {
      const top = this.getBoundingClientRect().top + (window.pageYOffset || 0) - 16;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    } catch (e) { /* ignore */ }
  }

  _selectDevice(key) {
    const same = this._selected === key;
    this._selected = same ? null : key;
    this._savePrefs();
    this._render();
    if (!same) {
      try {
        const top = this.getBoundingClientRect().top + (window.pageYOffset || 0) - 64;
        window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      } catch (e) { /* ignore */ }
    }
  }

  _exportCsv() {
    const v = this._view;
    if (!v) return;
    const R = v.range;
    const rows = [
      ['网络流量导出', R.label, R.rangeText],
      [],
      ['设备', '接入方式', '下载(GB)', '上传(GB)', '合计(GB)', '占比(%)'],
    ];
    v.devStats.forEach(st => rows.push([st.dev.name, accessText(v.track && v.track[st.dev.key]), st.dl.toFixed(6), st.ul.toFixed(6), st.total.toFixed(6), st.pct.toFixed(2)]));
    rows.push([], ['时间', '下载(GB)', '上传(GB)']);
    v.shown.labels.forEach((lb, i) => rows.push([lb, (v.shown.dl[i] || 0).toFixed(6), (v.shown.ul[i] || 0).toFixed(6)]));
    const csv = '\ufeff' + rows.map(r => r.map(c => `"${String(c == null ? '' : c).replace(/"/g, '""')}"`).join(',')).join('\r\n');
    try {
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      const d = new Date();
      const ds = d.getFullYear() + String(d.getMonth() + 1).padStart(2, '0') + String(d.getDate()).padStart(2, '0');
      a.download = `网络流量_${R.label.replace(/[\\/:*?"<>|\s]/g, '')}_${ds}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    } catch (e) { /* ignore */ }
  }

  /* ---------------- 实时数字更新 ---------------- */

  _updateLive() {
    const sr = this.shadowRoot;
    const hass = this._hass;
    if (!sr || !hass || !this._view) return;
    const set = (k, txt) => {
      sr.querySelectorAll(`[data-live="${k}"]`).forEach(el => {
        if (el.textContent !== txt) el.textContent = txt;
      });
    };
    const num = (id) => {
      const s = hass.states[id];
      return s ? parseFloat(s.state) : NaN;
    };
    const dls = fmtSpeedParts(num(WAN.dl_speed));
    const uls = fmtSpeedParts(num(WAN.ul_speed));
    set('wan_dl_num', dls.num); set('wan_dl_unit', dls.unit);
    set('wan_ul_num', uls.num); set('wan_ul_unit', uls.unit);
    for (const d of (this._devices || [])) {
      const sumSpd = (field) => {
        let t = 0, any = false;
        for (const m of (d.members || [])) {
          const id = m[field];
          if (!id) continue;
          const v = num(id);
          if (!isNaN(v)) { t += v; any = true; }
        }
        return any ? t : NaN;
      };
      set(`d${d.idx}_dl`, fmtSpeed(sumSpd('dl_speed')));
      set(`d${d.idx}_ul`, fmtSpeed(sumSpd('ul_speed')));
    }
    // 在线设备卡片实时速率（device_tracker 属性，字节/秒 → MB/s）
    const tmap = trackerMap(hass);
    for (const d of (this._devices || [])) {
      let dl = 0, ul = 0, any = false;
      for (const m of (d.members || [])) {
        const t = m.mac ? tmap[m.mac] : null;
        if (!t || !t.online) continue;
        dl += t.dl; ul += t.ul; any = true;
      }
      if (any || sr.querySelector(`[data-live="tk${d.idx}_dl"]`)) {
        set(`tk${d.idx}_dl`, fmtSpeed(dl));
        set(`tk${d.idx}_ul`, fmtSpeed(ul));
      }
    }
    const onAttrs = (hass.states[WAN.online] && hass.states[WAN.online].attributes) || {};
    set('uptime', onAttrs.uptime ? fmtDur(Number(onAttrs.uptime)) : '--');
    const online = num(WAN.online);
    set('online', isNaN(online) ? '--' : String(online) + ' 台');
    const cpu = num(WAN.cpu);
    set('cpu', isNaN(cpu) ? '--' : cpu.toFixed(0) + '%');
    const mem = num(WAN.mem);
    set('mem', isNaN(mem) ? '--' : mem.toFixed(0) + '%');
    const temp = num(WAN.temp);
    set('temp', isNaN(temp) ? '--' : temp.toFixed(0) + '°C');
    const d = new Date();
    set('clock', [d.getHours(), d.getMinutes(), d.getSeconds()].map(x => String(x).padStart(2, '0')).join(':'));
  }

  /* ---------------- 样式 ---------------- */

  _css() {
    return `
    :host { display: block; }
    * { box-sizing: border-box; }
    .nt {
      --dl: ${C.dl}; --dl2: ${C.dl2}; --ul: ${C.ul}; --ul2: ${C.ul2};
      --txt: #e9eef7; --dim: #8a96aa; --dim2: #5f6c80;
      --line: rgba(255,255,255,.065);
      color: var(--txt);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
      background:
        radial-gradient(900px 400px at 8% -10%, rgba(79,140,255,.11), transparent 60%),
        radial-gradient(700px 360px at 96% 0%, rgba(66,201,186,.07), transparent 60%),
        #0b1018;
      border-radius: 22px;
      border: 1px solid rgba(255,255,255,.06);
      box-shadow: 0 20px 60px rgba(0,0,0,.35);
      padding: 26px 26px 22px;
      position: relative;
      overflow: hidden;
    }
    .nt * { box-sizing: border-box; }
    h1, h2, p { margin: 0; }

    /* header */
    .hd { display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap; margin-bottom: 20px; }
    .hd-l { display: flex; align-items: center; gap: 14px; }
    .logo {
      width: 46px; height: 46px; border-radius: 14px; display: grid; place-items: center;
      background: linear-gradient(135deg, rgba(79,140,255,.28), rgba(66,201,186,.16));
      border: 1px solid rgba(126,172,255,.35); color: #9dc0ff;
      box-shadow: 0 0 26px rgba(79,140,255,.25);
    }
    h1 { font-size: 21px; font-weight: 700; letter-spacing: .5px; }
    .sub { margin-top: 4px; font-size: 12.5px; color: var(--dim); }

    /* segmented control */
    .seg { display: inline-flex; padding: 4px; gap: 2px; border-radius: 12px; background: rgba(255,255,255,.045); border: 1px solid var(--line); }
    .seg button {
      appearance: none; border: 0; background: transparent; color: var(--dim);
      font: inherit; font-size: 13px; padding: 7px 16px; border-radius: 9px; cursor: pointer;
      transition: color .18s, background .18s, box-shadow .18s; white-space: nowrap;
    }
    .seg button:hover { color: var(--txt); }
    .seg button.on {
      color: #fff; font-weight: 600;
      background: linear-gradient(135deg, #3b74e8, #4f8cff);
      box-shadow: 0 4px 14px rgba(79,140,255,.35);
    }
    .seg.small button { padding: 5px 12px; font-size: 12px; }

    /* KPI */
    .kpis { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 14px; }
    .kpi {
      position: relative; overflow: hidden; border-radius: 18px; padding: 18px 20px 16px;
      background: linear-gradient(160deg, rgba(255,255,255,.052), rgba(255,255,255,.018));
      border: 1px solid var(--line); min-height: 156px;
    }
    .kpi::after {
      content: ''; position: absolute; width: 190px; height: 190px; right: -64px; top: -74px;
      border-radius: 50%; background: radial-gradient(circle, var(--glow, rgba(79,140,255,.2)), transparent 70%);
      pointer-events: none;
    }
    .kpi.dl { border-color: rgba(79,140,255,.34); background: linear-gradient(160deg, rgba(79,140,255,.15), rgba(255,255,255,.02) 62%); }
    .kpi.ul { border-color: rgba(66,201,186,.32); background: linear-gradient(160deg, rgba(66,201,186,.13), rgba(255,255,255,.02) 62%); }
    .kpi.dl::before, .kpi.ul::before {
      content: ''; position: absolute; left: 0; top: 16px; bottom: 16px; width: 4px; border-radius: 0 4px 4px 0; z-index: 2;
    }
    .kpi.dl::before { background: linear-gradient(180deg, #4f8cff, #a9c6ff); }
    .kpi.ul::before { background: linear-gradient(180deg, #2bb8a7, #8ff0e4); }
    .kpi-top {
      display: flex; align-items: center; gap: 10px; font-size: 15.5px; font-weight: 800; letter-spacing: .4px;
      position: relative; z-index: 1;
    }
    .kpi.dl .kpi-top { color: #a9c6ff; }
    .kpi.ul .kpi-top { color: #6fe6d6; }
    .kpi-ic { width: 32px; height: 32px; border-radius: 10px; display: grid; place-items: center; flex: none; color: #fff; }
    .kpi.dl .kpi-ic { background: linear-gradient(135deg, #2f66d8, #5c98ff); box-shadow: 0 4px 14px rgba(79,140,255,.40); }
    .kpi.ul .kpi-ic { background: linear-gradient(135deg, #17998a, #3fd2c1); box-shadow: 0 4px 14px rgba(66,201,186,.34); }
    .kpi.dl .kpi-val > span:not(.kpi-num) { color: #9db9ee; }
    .kpi.ul .kpi-val > span:not(.kpi-num) { color: #86d9ce; }
    .kpi-val {
      margin-top: 12px; font-size: 34px; font-weight: 700; letter-spacing: -.5px; line-height: 1;
      font-variant-numeric: tabular-nums; position: relative; z-index: 1; white-space: nowrap;
    }
    .kpi-val > span { font-size: 14px; font-weight: 500; color: var(--dim); margin-left: 5px; letter-spacing: 0; }
    .kpi-val > .kpi-num { font-size: 34px; font-weight: 700; color: var(--txt); margin-left: 0; }
    .kpi-sub { margin-top: 10px; font-size: 12.5px; color: #7d8a9e; position: relative; z-index: 1; }
    .kpi-spark { position: absolute; right: 16px; bottom: 14px; opacity: .95; z-index: 1; }

    /* panels */
    .row-main { display: grid; grid-template-columns: minmax(0, 1.85fr) minmax(0, 1fr); gap: 14px; margin-bottom: 14px; }
    .row-two { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1fr); gap: 14px; margin-bottom: 14px; }
    .panel {
      border-radius: 18px; padding: 18px 20px 14px; min-width: 0;
      background: linear-gradient(170deg, rgba(255,255,255,.042), rgba(255,255,255,.015));
      border: 1px solid var(--line);
      display: flex; flex-direction: column;
    }
    .panel-hd { flex: none; }
    .panel-hd { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; margin-bottom: 8px; flex-wrap: wrap; }
    .panel-hd h2 { font-size: 15px; font-weight: 600; display: flex; align-items: center; gap: 8px; }
    .panel-sub { margin-top: 4px; font-size: 12px; color: var(--dim2); }
    .dot { width: 9px; height: 9px; border-radius: 50%; display: inline-block; }
    .legend { display: flex; gap: 14px; font-size: 12px; color: var(--dim); align-items: center; flex-wrap: wrap; }
    .legend i { display: inline-block; width: 9px; height: 9px; border-radius: 3px; margin-right: 5px; }
    .back {
      appearance: none; border: 1px solid rgba(126,172,255,.35); background: rgba(79,140,255,.12);
      color: var(--dl2); font: inherit; font-size: 12px; padding: 5px 12px; border-radius: 9px; cursor: pointer;
    }
    .back:hover { background: rgba(79,140,255,.22); }

    /* charts */
    .chart-wrap { position: relative; width: 100%; flex: 1 1 auto; min-height: 100px; min-width: 0; overflow: hidden; }
    .chart-wrap[data-chart="trend"] { min-height: 252px; }
    .chart-wrap[data-chart="year"], .chart-wrap[data-chart="rt"] { min-height: 212px; }
    .chart-wrap svg { display: block; width: 100%; }
    .axis-t { font-size: 11px; fill: #6b7789; font-variant-numeric: tabular-nums; font-family: inherit; }
    .axis-u { font-size: 10.5px; fill: #586478; font-family: inherit; }
    .grid-l { stroke: rgba(255,255,255,.055); stroke-width: 1; }
    .empty-t { font-size: 12.5px; fill: #5f6c80; font-family: inherit; }
    .chart-empty { height: 212px; display: grid; place-items: center; font-size: 12.5px; color: var(--dim2); }
    .tip {
      position: absolute; pointer-events: none; opacity: 0; transition: opacity .12s;
      background: rgba(12,17,26,.97); border: 1px solid rgba(255,255,255,.12); border-radius: 10px;
      padding: 8px 11px; font-size: 12px; line-height: 1.55; box-shadow: 0 10px 30px rgba(0,0,0,.55);
      white-space: nowrap; z-index: 5; min-width: 120px;
    }
    .tip.on { opacity: 1; }
    .tip-t { color: var(--dim); font-size: 11.5px; margin-bottom: 3px; }
    .tip-r { display: flex; align-items: center; gap: 6px; color: var(--txt); }
    .tip-r i { width: 8px; height: 8px; border-radius: 2px; display: inline-block; }
    .tip-r b { margin-left: auto; padding-left: 14px; font-weight: 600; font-variant-numeric: tabular-nums; }

    /* rank list */
    .rank-list { display: flex; flex-direction: column; gap: 1px; margin-top: 4px; }
    .rank-row {
      display: grid; grid-template-columns: 18px minmax(0, 1fr) auto; grid-template-areas: "no name val" "no bar bar";
      align-items: center; column-gap: 8px; row-gap: 5px; padding: 7px 8px; border-radius: 10px; cursor: pointer;
      transition: background .15s, box-shadow .15s;
    }
    .rank-row:hover { background: rgba(255,255,255,.045); }
    .rank-row.on { background: rgba(79,140,255,.10); box-shadow: inset 0 0 0 1px rgba(79,140,255,.28); }
    .rank-no { grid-area: no; font-size: 11.5px; color: var(--dim2); text-align: center; font-variant-numeric: tabular-nums; align-self: start; padding-top: 2px; }
    .rank-name { grid-area: name; font-size: 13px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; display: flex; align-items: center; gap: 6px; }
    .rank-name i { width: 8px; height: 8px; border-radius: 50%; flex: none; }
    .rank-val { grid-area: val; font-size: 12.5px; font-variant-numeric: tabular-nums; color: var(--txt); white-space: nowrap; }
    .rank-val em { font-style: normal; color: var(--dim2); font-size: 11px; margin-left: 6px; }
    .rank-bar { grid-area: bar; height: 4px; border-radius: 2px; background: rgba(255,255,255,.06); overflow: hidden; }
    .rank-bar b { display: block; height: 100%; border-radius: 2px; transition: width .4s ease; }

    /* device cards */
    .dev-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(224px, 1fr)); gap: 12px; margin-top: 6px; }
    .dev {
      position: relative; border-radius: 16px; padding: 14px 15px 12px; cursor: pointer; overflow: hidden;
      background: linear-gradient(165deg, rgba(255,255,255,.045), rgba(255,255,255,.014));
      border: 1px solid var(--line); transition: border-color .18s, transform .18s, box-shadow .18s, background .18s;
    }
    .dev:hover { border-color: rgba(255,255,255,.17); transform: translateY(-1px); }
    .dev.on {
      border-color: rgba(79,140,255,.55);
      box-shadow: 0 0 0 1px rgba(79,140,255,.25), 0 8px 26px rgba(0,0,0,.35);
      background: linear-gradient(165deg, rgba(79,140,255,.13), rgba(255,255,255,.02));
    }
    .dev-hd { display: flex; align-items: center; gap: 9px; }
    .dev-ic { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex: none; }
    .dev-name { font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .dev-total { margin-top: 11px; font-size: 23px; font-weight: 700; line-height: 1.1; font-variant-numeric: tabular-nums; letter-spacing: -.3px; }
    .dev-split { margin-top: 6px; display: flex; gap: 6px; font-size: 11.5px; flex-wrap: wrap; }
    .dv {
      display: inline-flex; align-items: center; gap: 3px; padding: 2px 8px; border-radius: 7px;
      font-weight: 700; font-variant-numeric: tabular-nums;
    }
    .dv.dl { background: rgba(79,140,255,.15); color: #a9c6ff; }
    .dv.ul { background: rgba(66,201,186,.14); color: #6fe6d6; }
    .dv b { font-weight: 700; color: inherit; }
    .dev-foot { margin-top: 10px; display: flex; align-items: center; gap: 8px; }
    .dev-bar { flex: 1; height: 4px; border-radius: 2px; background: rgba(255,255,255,.07); overflow: hidden; }
    .dev-bar b { display: block; height: 100%; border-radius: 2px; }
    .dev-pct { font-size: 11px; color: var(--dim2); font-variant-numeric: tabular-nums; min-width: 34px; text-align: right; }
    .dev-live { margin-top: 9px; padding-top: 8px; border-top: 1px solid rgba(255,255,255,.05); font-size: 11.5px; display: flex; gap: 8px; }
    .dev-live .dv { background: transparent; padding: 0; font-weight: 600; }

    /* online devices (v1.3) */
    .online-panel { margin-bottom: 14px; }
    .on-badge {
      display: inline-flex; align-items: center; gap: 6px; margin-left: 4px; font-size: 11.5px; font-weight: 600;
      color: #86efac; background: rgba(52,211,153,.12); border: 1px solid rgba(52,211,153,.28);
      padding: 2px 9px; border-radius: 999px; vertical-align: middle; white-space: nowrap;
    }
    .on-badge i { width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px rgba(52,211,153,.9); }
    .on-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(198px, 1fr)); gap: 10px; margin-top: 6px; }
    .on-card {
      position: relative; border-radius: 14px; padding: 11px 12px 10px; cursor: pointer; min-width: 0;
      background: linear-gradient(165deg, rgba(255,255,255,.048), rgba(255,255,255,.014));
      border: 1px solid var(--line); transition: border-color .18s, background .18s, transform .18s, opacity .18s;
    }
    .on-card:hover { border-color: rgba(255,255,255,.18); transform: translateY(-1px); }
    .on-card.on { border-color: rgba(79,140,255,.55); box-shadow: 0 0 0 1px rgba(79,140,255,.22); background: linear-gradient(165deg, rgba(79,140,255,.12), rgba(255,255,255,.02)); }
    .on-card.off { opacity: .62; }
    .on-card.off:hover { opacity: .85; }
    .on-top { display: flex; align-items: center; gap: 7px; min-width: 0; }
    .on-dot { width: 8px; height: 8px; border-radius: 50%; flex: none; background: #34d399; box-shadow: 0 0 0 3px rgba(52,211,153,.16); }
    .on-dot.off { background: #64748b; box-shadow: none; }
    .on-ic { width: 24px; height: 24px; border-radius: 7px; display: grid; place-items: center; flex: none; }
    .on-name { font-size: 13px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; flex: 1; min-width: 0; }
    .band {
      flex: none; display: inline-flex; align-items: center; gap: 3px;
      font-size: 10px; font-weight: 700; letter-spacing: .2px; padding: 1px 6px; border-radius: 6px; line-height: 1.5; white-space: nowrap;
    }
    .band.b5 { color: #7fe3d6; background: rgba(66,201,186,.14); border: 1px solid rgba(66,201,186,.3); }
    .band.b24 { color: #f3c98b; background: rgba(237,182,108,.13); border: 1px solid rgba(237,182,108,.28); }
    .band.bw { color: #9ec5ff; background: rgba(96,165,250,.13); border: 1px solid rgba(96,165,250,.3); }
    .band svg { flex: none; }
    .on-speed { margin-top: 8px; display: flex; gap: 6px; flex-wrap: wrap; font-size: 11.5px; align-items: center; }
    .on-speed .band { margin-left: auto; }
    .on-speed .dv { padding: 2px 7px; }
    .on-speed.off-line { color: var(--dim2); font-size: 11.5px; padding: 2px 0; }
    .on-meta { margin-top: 7px; display: flex; align-items: center; justify-content: space-between; gap: 8px; font-size: 11px; color: var(--dim); min-height: 15px; }
    .on-ip { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
    .on-sig { display: inline-flex; align-items: center; gap: 4px; flex: none; }
    .on-sig em { font-style: normal; font-size: 10.5px; color: var(--dim); }
    .sig-svg { display: block; }

    /* router status panel (v1.3) */
    .rt-panel { margin-top: 14px; }
    .rt-upd { font-size: 11.5px; color: var(--dim2); display: inline-flex; align-items: center; gap: 5px; }
    .rt-upd b { color: var(--dim); font-weight: 600; font-variant-numeric: tabular-nums; }
    .rt-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 10px; margin-top: 6px; }
    .rt-card {
      position: relative; border-radius: 14px; padding: 12px 14px 12px 16px; min-width: 0; overflow: hidden;
      background: linear-gradient(165deg, rgba(255,255,255,.045), rgba(255,255,255,.012));
      border: 1px solid var(--line);
    }
    .rt-card::before { content: ''; position: absolute; left: 0; top: 12px; bottom: 12px; width: 3px; border-radius: 0 3px 3px 0; background: rgba(255,255,255,.14); }
    .rt-card.sys::before { background: linear-gradient(180deg, #7eacff, #4f8cff); }
    .rt-card.wan::before { background: linear-gradient(180deg, #4ade80, #22a35a); }
    .rt-card.wan.down::before { background: #f87171; }
    .rt-card.wifi.w24::before { background: linear-gradient(180deg, #f3c98b, #edb66c); }
    .rt-card.wifi.w5::before { background: linear-gradient(180deg, #8ff0e4, #42c9ba); }
    .rt-hd { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 600; color: var(--txt); }
    .rt-ic { display: inline-flex; color: var(--dim); }
    .rt-tag { margin-left: auto; font-size: 10.5px; font-weight: 600; color: var(--dim); background: rgba(255,255,255,.06); padding: 1px 7px; border-radius: 999px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 64%; }
    .rt-tag.ok { color: #86efac; background: rgba(52,211,153,.12); }
    .rt-tag.bad { color: #fca5a5; background: rgba(248,113,113,.14); }
    .rt-hw { font-size: 10.5px; font-weight: 700; letter-spacing: .2px; color: #b9d2ff; background: rgba(79,140,255,.16); border: 1px solid rgba(79,140,255,.32); padding: 2px 8px; border-radius: 999px; }
    .rt-note {
      display: flex; align-items: flex-start; gap: 8px; margin-top: 10px; padding: 9px 12px;
      border-radius: 10px; font-size: 12px; line-height: 1.65; color: #c9d4e6;
      background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.07);
    }
    .rt-note svg { flex: none; margin-top: 3px; }
    .rt-note b { color: #fff; font-weight: 700; }
    .rt-note.warn { background: rgba(237,182,108,.09); border-color: rgba(237,182,108,.28); color: #f0d3a4; }
    .rt-note.warn b { color: #ffe2b5; }
    .rt-note.warn svg { color: #edb66c; }
    .rt-note.ok { background: rgba(66,201,186,.09); border-color: rgba(66,201,186,.28); color: #a9e6de; }
    .rt-note.ok b { color: #d6fbf6; }
    .rt-note.ok svg { color: #42c9ba; }
    .rt-big { margin-top: 9px; font-size: 18px; font-weight: 700; letter-spacing: .2px; font-variant-numeric: tabular-nums; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
    .rt-kv { margin-top: 7px; display: grid; grid-template-columns: auto minmax(0,1fr) auto minmax(0,1fr); align-items: baseline; gap: 2px 6px; font-size: 11.5px; }
    .rt-kv span { color: var(--dim2); white-space: nowrap; }
    .rt-kv b { color: var(--txt); font-weight: 600; font-variant-numeric: tabular-nums; text-align: right; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

    /* device card online extras (v1.3) */
    .dev-hd .on-dot { margin-left: auto; }
    .dev-live .band { margin-left: auto; }
    .ren-btn {
      appearance: none; border: 0; background: transparent; color: var(--dim2); cursor: pointer;
      width: 22px; height: 22px; border-radius: 6px; display: inline-grid; place-items: center; flex: none; padding: 0;
      transition: color .16s, background .16s;
    }
    .ren-btn:hover { color: #cfe0ff; background: rgba(79,140,255,.16); }
    .on-top .ren-btn { margin-left: 2px; }
    .dev-meta { margin-top: 7px; display: flex; align-items: center; gap: 8px; font-size: 11px; color: var(--dim); flex-wrap: wrap; }
    .dev-meta .off-txt { color: var(--dim2); }
    .dev-meta .on-sig em { font-style: normal; font-size: 10.5px; color: var(--dim); }

    /* footer */
    .foot {
      display: flex; flex-wrap: wrap; gap: 10px 22px; align-items: center; margin-top: 14px;
      padding: 12px 18px; border-radius: 14px; background: rgba(255,255,255,.028); border: 1px solid var(--line);
      font-size: 12.5px; color: var(--dim);
    }
    .foot > span { display: inline-flex; align-items: center; gap: 6px; }
    .foot b { color: var(--txt); font-weight: 600; font-variant-numeric: tabular-nums; }
    .foot .sp { flex: 1; }
    .empty-box { padding: 24px; text-align: center; color: var(--dim2); font-size: 13px; }

    /* header extras */
    .hd-r { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
    .more {
      appearance: none; border: 1px solid var(--line); background: rgba(255,255,255,.045); color: var(--txt);
      font: inherit; font-size: 13px; padding: 8px 12px; border-radius: 11px; cursor: pointer; white-space: nowrap;
    }
    .more:hover { border-color: rgba(126,172,255,.45); }
    .more.on { color: #fff; border-color: rgba(79,140,255,.6); background: rgba(79,140,255,.2); }

    /* selected-device banner */
    .selbar {
      display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 0 0 14px;
      padding: 10px 14px; border-radius: 12px; background: rgba(79,140,255,.10); border: 1px solid rgba(79,140,255,.32);
      font-size: 13px; color: var(--txt);
    }
    .selbar b { font-weight: 700; }
    .selbar .selbar-range { color: var(--dim); font-size: 12px; }
    .selbar .back { margin-left: auto; }
    .row-two.single { grid-template-columns: minmax(0, 1fr); }

    /* settings popover */
    .set-mask { position: absolute; inset: 0; background: rgba(4,8,14,.58); z-index: 30; border-radius: inherit; }
    .set-pop {
      position: absolute; top: 74px; right: 26px; width: 400px; max-width: calc(100% - 32px);
      max-height: calc(100% - 100px); overflow: auto; z-index: 31;
      background: #0e1622; border: 1px solid rgba(126,172,255,.28); border-radius: 16px;
      box-shadow: 0 24px 70px rgba(0,0,0,.6); padding: 16px 18px 14px;
    }
    .set-hd { display: flex; align-items: center; justify-content: space-between; margin-bottom: 6px; }
    .set-hd h3 { margin: 0; font-size: 15px; font-weight: 700; }
    .set-hd .x { appearance: none; border: 0; background: transparent; color: var(--dim); font-size: 16px; cursor: pointer; padding: 4px 8px; }
    .set-sec { padding: 10px 0; border-top: 1px solid rgba(255,255,255,.06); }
    .set-label { font-size: 12px; color: var(--dim); margin-bottom: 8px; }
    .chips { display: flex; flex-wrap: wrap; gap: 6px; }
    .chip {
      appearance: none; border: 1px solid var(--line); background: rgba(255,255,255,.04); color: var(--dim);
      font: inherit; font-size: 12px; padding: 5px 10px; border-radius: 8px; cursor: pointer;
    }
    .chip:hover { color: var(--txt); border-color: rgba(126,172,255,.4); }
    .chip.on { color: #fff; background: linear-gradient(135deg,#3b74e8,#4f8cff); border-color: transparent; font-weight: 600; }
    .dates { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; }
    .dates input[type="date"] {
      background: rgba(255,255,255,.05); border: 1px solid var(--line); color: var(--txt);
      border-radius: 8px; padding: 6px 8px; font: inherit; font-size: 12px; color-scheme: dark;
    }
    .btn {
      appearance: none; border: 1px solid var(--line); background: rgba(255,255,255,.05); color: var(--txt);
      font: inherit; font-size: 12px; padding: 6px 12px; border-radius: 8px; cursor: pointer;
    }
    .btn:hover { border-color: rgba(126,172,255,.45); }
    .btn-primary {
      appearance: none; border: 1px solid transparent; background: linear-gradient(135deg,#3b74e8,#4f8cff); color: #fff;
      font: inherit; font-size: 12px; font-weight: 600; padding: 6px 12px; border-radius: 8px; cursor: pointer;
    }
    .btn-primary:hover { filter: brightness(1.08); }
    .set-hint { margin-top: 6px; font-size: 11.5px; color: var(--dim2); }
    .set-err { margin-top: 6px; font-size: 12px; color: #fca5a5; }
    .sw-row { display: flex; align-items: center; justify-content: space-between; padding: 6px 0; font-size: 13px; cursor: pointer; }
    .sw { position: relative; width: 38px; height: 22px; flex: none; }
    .sw input { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; z-index: 2; cursor: pointer; }
    .sw i { position: absolute; inset: 0; border-radius: 999px; background: rgba(255,255,255,.14); transition: background .18s; }
    .sw i::after {
      content: ''; position: absolute; width: 16px; height: 16px; left: 3px; top: 3px; border-radius: 50%;
      background: #cbd5e1; transition: transform .18s, background .18s;
    }
    .sw input:checked + i { background: linear-gradient(135deg,#3b74e8,#4f8cff); }
    .sw input:checked + i::after { transform: translateX(16px); background: #fff; }
    .set-note { margin-top: 8px; font-size: 11.5px; line-height: 1.65; color: var(--dim2); }
    .set-ft { display: flex; justify-content: space-between; gap: 8px; padding-top: 12px; border-top: 1px solid rgba(255,255,255,.06); }

    /* rename device dialog (v1.6) */
    .rn-mask {
      position: fixed; inset: 0; z-index: 9999; background: rgba(4,8,14,.68);
      display: grid; place-items: center; padding: 16px;
    }
    .rn-pop {
      width: 440px; max-width: 100%; max-height: calc(100vh - 32px); overflow: auto;
      background: #0e1622; border: 1px solid rgba(126,172,255,.3); border-radius: 16px;
      box-shadow: 0 26px 80px rgba(0,0,0,.65); padding: 16px 18px 14px;
    }
    .rn-info {
      display: grid; gap: 6px; padding: 10px 12px; border-radius: 10px;
      background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.07); font-size: 12px;
    }
    .rn-info > div { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; min-width: 0; }
    .rn-info span { color: var(--dim2); flex: none; }
    .rn-info b { color: var(--txt); font-weight: 600; text-align: right; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .rn-info b.mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11px; }
    .rn-input {
      width: 100%; background: rgba(255,255,255,.05); border: 1px solid rgba(126,172,255,.32); color: var(--txt);
      border-radius: 10px; padding: 9px 11px; font: inherit; font-size: 14px; outline: none;
    }
    .rn-input:focus { border-color: rgba(126,172,255,.75); box-shadow: 0 0 0 3px rgba(79,140,255,.16); }
    .rn-input::placeholder { color: var(--dim2); }
    .rn-hint { margin-top: 8px; font-size: 11.5px; line-height: 1.65; color: var(--dim2); }
    .rn-ft-r { display: flex; gap: 8px; }

    /* device detail view (v1.7) */
    .dt-top { display: flex; align-items: center; gap: 10px; margin-bottom: 14px; }
    .dt-crumb { font-size: 12px; color: var(--dim2); }
    .dt-hero {
      display: flex; align-items: center; justify-content: space-between; gap: 16px; flex-wrap: wrap;
      padding: 18px 20px; border-radius: 18px; border: 1px solid var(--line); margin-bottom: 14px;
      background: linear-gradient(160deg, rgba(79,140,255,.13), rgba(255,255,255,.018) 58%);
    }
    .dt-id { display: flex; align-items: center; gap: 14px; min-width: 0; }
    .dt-ic { width: 56px; height: 56px; border-radius: 16px; display: grid; place-items: center; flex: none; border: 1px solid rgba(255,255,255,.08); }
    .dt-id-txt { min-width: 0; }
    .dt-id-txt h1 { display: flex; align-items: center; gap: 6px; font-size: 23px; font-weight: 800; letter-spacing: .3px; word-break: break-word; }
    .dt-ren { width: 26px; height: 26px; }
    .dt-sub { margin-top: 7px; display: flex; align-items: center; gap: 8px; flex-wrap: wrap; font-size: 12.5px; color: var(--dim); }
    .dt-on { display: inline-flex; align-items: center; gap: 5px; color: #86efac; font-weight: 600; font-size: 12px; }
    .dt-on i { width: 7px; height: 7px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px rgba(52,211,153,.9); }
    .dt-on.off { color: var(--dim2); }
    .dt-on.off i { background: #64748b; box-shadow: none; }
    .dt-live { display: flex; gap: 10px; flex-wrap: wrap; }
    .dt-lv { min-width: 118px; padding: 10px 14px; border-radius: 12px; background: rgba(255,255,255,.035); border: 1px solid var(--line); }
    .dt-lv span { display: block; font-size: 11px; color: var(--dim2); }
    .dt-lv b { display: block; margin-top: 3px; font-size: 15px; font-weight: 700; font-variant-numeric: tabular-nums; white-space: nowrap; }
    .dt-lv.dl b { color: #a9c6ff; }
    .dt-lv.ul b { color: #8ff0e4; }
    .dt-kpis { display: grid; grid-template-columns: repeat(5, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
    .dt-kpi {
      appearance: none; text-align: left; font: inherit; color: var(--txt); cursor: pointer; min-width: 0;
      border: 1px solid var(--line); border-radius: 14px; padding: 12px 14px;
      background: linear-gradient(165deg, rgba(255,255,255,.045), rgba(255,255,255,.012));
      transition: border-color .16s, background .16s, transform .16s;
    }
    .dt-kpi:hover { border-color: rgba(126,172,255,.42); transform: translateY(-1px); }
    .dt-kpi.on { border-color: rgba(79,140,255,.66); background: linear-gradient(165deg, rgba(79,140,255,.17), rgba(255,255,255,.02)); box-shadow: 0 0 0 1px rgba(79,140,255,.2); }
    .dt-kpi-h { display: flex; align-items: center; gap: 6px; font-size: 12px; color: var(--dim); font-weight: 600; }
    .dt-kpi-h i { width: 7px; height: 7px; border-radius: 2px; flex: none; }
    .dt-kpi-v { display: block; margin-top: 6px; font-size: 20px; font-weight: 800; letter-spacing: .2px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; font-variant-numeric: tabular-nums; }
    .dt-kpi-s { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 5px; font-size: 11px; }
    .dt-kpi-s em { font-style: normal; font-variant-numeric: tabular-nums; }
    .dt-kpi-s .dl { color: #8fb4ff; }
    .dt-kpi-s .ul { color: #7fe3d6; }
    .dt-kpi-bar { display: flex; height: 4px; border-radius: 2px; overflow: hidden; background: rgba(255,255,255,.07); margin-top: 8px; }
    .dt-kpi-bar i { display: block; height: 100%; }
    .dt-main { margin-bottom: 14px; }
    .dt-tools { display: flex; align-items: center; gap: 12px; flex-wrap: wrap; }
    .dt-info { display: grid; padding-top: 2px; }
    .dt-kv { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 2px; border-bottom: 1px solid rgba(255,255,255,.055); font-size: 12.5px; }
    .dt-kv:last-child { border-bottom: 0; }
    .dt-kv > span { color: var(--dim2); flex: none; }
    .dt-kv > b { color: var(--txt); font-weight: 600; display: flex; align-items: center; justify-content: flex-end; gap: 8px; flex-wrap: wrap; min-width: 0; text-align: right; }
    .dt-kv .mono { font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; font-size: 11.5px; color: #cbd5e1; font-weight: 500; word-break: break-all; }
    .dt-ssid { color: var(--dim); font-weight: 500; }
    .dt-muted { color: var(--dim2); font-weight: 500; }
    .dt-sig { display: inline-flex; align-items: center; gap: 5px; }
    .dt-sig em { font-style: normal; font-size: 11px; color: var(--dim); }
    .chart-wrap[data-chart="detail"] { min-height: 320px; }
    .chart-wrap[data-chart="detail-year"] { min-height: 220px; }
    .selbar .dt-open { margin-left: auto; }
    .selbar .dt-open + .back { margin-left: 0; }

    @media (max-width: 1150px) {
      .row-main { grid-template-columns: minmax(0, 1fr); }
      .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .rt-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dt-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
    }
    @media (max-width: 760px) {
      .nt { padding: 16px 14px 14px; border-radius: 16px; }
      .row-two { grid-template-columns: minmax(0, 1fr); }
      .rt-grid { grid-template-columns: minmax(0, 1fr); }
      .on-grid { grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); }
      .kpi { min-height: 132px; padding: 14px 16px; }
      .kpi-top { font-size: 14px; }
      .kpi-ic { width: 28px; height: 28px; }
      .kpi-val, .kpi-val > .kpi-num { font-size: 26px; }
      .kpi-spark { transform: scale(.85); transform-origin: right bottom; }
      h1 { font-size: 18px; }
      .dev-grid { grid-template-columns: repeat(auto-fill, minmax(160px, 1fr)); }
      .panel { padding: 14px 14px 10px; }
      .hd-r { width: 100%; }
      .set-pop { top: 10px; left: 10px; right: 10px; width: auto; max-height: calc(100% - 20px); }
      .dt-kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dt-hero { padding: 14px 14px; }
      .dt-id-txt h1 { font-size: 19px; }
      .dt-live { width: 100%; }
      .dt-lv { flex: 1 1 0; min-width: 0; }
      .dt-tools { width: 100%; justify-content: space-between; }
      .selbar .dt-open { margin-left: 0; }
    }
    `;
  }
}

if (!customElements.get('network-traffic-card')) {
  customElements.define('network-traffic-card', NetworkTrafficCard);
}
window.customCards = window.customCards || [];
if (!window.customCards.some(c => c.type === 'network-traffic-card')) {
  window.customCards.push({
    type: 'network-traffic-card',
    name: '网络流量监控',
    description: '小米 BE6500 流量统计仪表盘（自定义卡片）',
    preview: false,
  });
}
console.info(`%c NETWORK-TRAFFIC-CARD %c v${VERSION} `, 'color:#fff;background:#4f8cff;border-radius:3px 0 0 3px;padding:2px 4px', 'color:#4f8cff;background:#0b1018;border-radius:0 3px 3px 0;padding:2px 4px');
