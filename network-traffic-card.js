/*!
 * network-traffic-card.js
 * 小米 BE6500 网络流量监控 — 自定义 Lovelace 卡片（无外部依赖）
 * 数据源：HA recorder 长期统计（statistics_during_period）
 */

const VERSION = '2.0.2';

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
  grid: '<rect x="3" y="3" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="3" width="7.5" height="7.5" rx="2"/><rect x="3" y="13.5" width="7.5" height="7.5" rx="2"/><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="2"/>',
  list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="3.5" cy="6" r="1.2"/><circle cx="3.5" cy="12" r="1.2"/><circle cx="3.5" cy="18" r="1.2"/>',
  sliders: '<path d="M4 6h8M16 6h4M4 12h2M10 12h10M4 18h10M18 18h2"/><circle cx="14" cy="6" r="2"/><circle cx="8" cy="12" r="2"/><circle cx="16" cy="18" r="2"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.8v2.4M12 18.8v2.4M4.5 7.5l2.1 1.2M17.4 15.3l2.1 1.2M4.5 16.5l2.1-1.2M17.4 8.7l2.1-1.2"/>',
  shield: '<path d="M12 3l7 3v5.5c0 4.6-2.9 7.8-7 9.5-4.1-1.7-7-4.9-7-9.5V6z"/><path d="M9 12l2 2 4-4"/>',
  ban: '<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>',
  moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
  speed: '<path d="M12 13.5l4.2-4.2"/><path d="M3.5 18a9 9 0 1 1 17 0"/><circle cx="12" cy="13.5" r="1.3"/>',
  pulse: '<path d="M3 12h4l2.5-6.5 4 13L16 12h5"/>',
  back: '<path d="M15 5l-7 7 7 7"/>',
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
/* v2.0 设备管控小工具                                                  */
/* ------------------------------------------------------------------ */

const DAY_NAMES = ['一', '二', '三', '四', '五', '六', '日']; // 0=周一 … 6=周日
const QOS_MODE = { 0: '自动模式', 1: '优先级模式', 2: '手工限速', 3: '自动模式' };
const REASON_LABEL = { quota_daily: '今日配额已用完', quota_monthly: '本月配额已用完', schedule: '定时断网时段' };
const POLICY_SVC = 'miwifi_router';

// 路由器限速单位 KB/s（0=无限制）→ 友好文本
function fmtKbps(v) {
  const n = Number(v) || 0;
  if (n <= 0) return '不限';
  if (n >= 1000) return (n / 1000).toFixed(n >= 10000 ? 0 : 1) + ' MB/s';
  return (n >= 100 ? n.toFixed(0) : n.toFixed(1)) + ' KB/s';
}
function normMac(m) { return String(m || '').trim().toUpperCase(); }

// 汇总一台设备（单/多 MAC）的管控策略
function ctlAgg(dev, cmap) {
  const out = {
    macs: [], wan_allowed: true, qos_up: 0, qos_down: 0, daily_gb: 0, monthly_gb: 0,
    day_bytes: 0, month_bytes: 0, schedule: { enabled: false, days: [], start: '', end: '' },
    auto_blocked: false, block_reason: '', hasPolicy: false, hasQuota: false,
  };
  const map = cmap || {};
  const members = (dev && dev.members) || [];
  let schSet = false;
  for (const m of members) {
    const mac = normMac(m.mac);
    if (!mac) continue;
    out.macs.push(mac);
    const c = map[mac];
    if (!c) continue;
    if (c.wan_allowed === false) out.wan_allowed = false;
    if ((c.qos_up || 0) > out.qos_up) out.qos_up = Number(c.qos_up) || 0;
    if ((c.qos_down || 0) > out.qos_down) out.qos_down = Number(c.qos_down) || 0;
    if ((c.daily_gb || 0) > out.daily_gb) out.daily_gb = Number(c.daily_gb) || 0;
    if ((c.monthly_gb || 0) > out.monthly_gb) out.monthly_gb = Number(c.monthly_gb) || 0;
    out.day_bytes += Number(c.day_bytes) || 0;
    out.month_bytes += Number(c.month_bytes) || 0;
    if (c.auto_blocked) out.auto_blocked = true;
    if (c.block_reason && !out.block_reason) out.block_reason = c.block_reason;
    const s = c.schedule || {};
    if (s.enabled || s.start || (s.days && s.days.length)) {
      if (!schSet) { out.schedule = { enabled: !!s.enabled, days: (s.days || []).slice(), start: s.start || '', end: s.end || '' }; schSet = true; }
      else if (s.enabled) out.schedule.enabled = true;
    }
  }
  out.hasQuota = out.daily_gb > 0 || out.monthly_gb > 0;
  out.hasPolicy = !!(out.qos_up || out.qos_down || out.hasQuota || out.schedule.enabled || !out.wan_allowed || out.block_reason);
  return out;
}

// 设备管控状态徽标（卡片 / 列表 / 详情共用）
function policyChips(agg, compact) {
  const p = agg;
  if (!p) return '';
  const chips = [];
  if (p.block_reason) chips.push(`<span class="pol-chip bad">${icon('ban', 10)}${compact ? '已断网' : (REASON_LABEL[p.block_reason] || '自动断网')}</span>`);
  else if (!p.wan_allowed) chips.push(`<span class="pol-chip bad">${icon('ban', 10)}禁止上网</span>`);
  if (p.qos_up || p.qos_down) chips.push(`<span class="pol-chip lim">${icon('speed', 10)}限速 ↓${fmtKbps(p.qos_down)} ↑${fmtKbps(p.qos_up)}</span>`);
  if (p.daily_gb > 0) chips.push(`<span class="pol-chip quota">${icon('shield', 10)}日配额 ${p.daily_gb}GB</span>`);
  else if (p.monthly_gb > 0) chips.push(`<span class="pol-chip quota">${icon('shield', 10)}月配额 ${p.monthly_gb}GB</span>`);
  if (p.monthly_gb > 0 && p.daily_gb > 0) chips.push(`<span class="pol-chip quota">${icon('shield', 10)}月配额 ${p.monthly_gb}GB</span>`);
  if (p.schedule.enabled) chips.push(`<span class="pol-chip sched">${icon('moon', 10)}定时 ${p.schedule.start}-${p.schedule.end}</span>`);
  if (!chips.length) return '';
  return `<span class="pol-chips">${chips.join('')}</span>`;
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
    this._tab = 'overview';
    this._ctlKey = null;
    this._ctlMsg = '';
    this._ctlErr = false;
    this._ctlBusy = false;
    this._ctlForm = null;
    this._netMsg = '';
    this._netErr = false;
    this._netBusy = false;
    this._mloConfirm = false;
    this._csig = null;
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
      // 弹出层是原生 modal <dialog>，Esc 由 dialog 的 cancel 事件关闭（避免重复渲染）
      if (this.shadowRoot && this.shadowRoot.querySelector('dialog.rn-dlg[open]')) return;
      if (this._ctlKey) { this._ctlKey = null; this._ctlMsg = ''; this._render(); }
      else if (this._renameKey) { this._renameKey = null; this._renameMsg = ''; this._render(); }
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
    if (['overview', 'devices', 'network'].includes(p.tab)) { this._tab = p.tab; any = true; }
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
      tab: this._tab,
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
    // 集成管控属性变化签名（限速 / 禁网 / 配额 / 定时 / QoS 开关 / TWT / MLO）
    const oa0 = (hass.states[WAN.online] && hass.states[WAN.online].attributes) || {};
    let csig = '';
    try { csig = JSON.stringify({ c: oa0.control || null, q: oa0.qos || null, t: oa0.twt || null, m: oa0.mlo || null }); } catch (e) { csig = ''; }
    if (this._csig === null) this._csig = csig;
    else if (csig !== this._csig) { this._csig = csig; if (this._view) this._render(); }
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

    // 设备管控（v2.0）：集成 control / qos / twt 属性 → 以大写 MAC 为索引
    const ctrlRaw = (oa.control && typeof oa.control === 'object') ? oa.control : {};
    const cmap = {};
    for (const [mac, c] of Object.entries(ctrlRaw)) {
      if (!c || typeof c !== 'object') continue;
      cmap[normMac(mac)] = {
        name: c.name || '',
        wan_allowed: c.wan_allowed !== false,
        qos_up: Number(c.qos_up) || 0,
        qos_down: Number(c.qos_down) || 0,
        daily_gb: Number(c.daily_gb) || 0,
        monthly_gb: Number(c.monthly_gb) || 0,
        day_bytes: Number(c.day_bytes) || 0,
        month_bytes: Number(c.month_bytes) || 0,
        auto_blocked: !!c.auto_blocked,
        block_reason: c.block_reason || '',
        schedule: (c.schedule && typeof c.schedule === 'object') ? {
          enabled: !!c.schedule.enabled,
          days: Array.isArray(c.schedule.days) ? c.schedule.days.map(Number).filter(x => x >= 0 && x <= 6) : [],
          start: c.schedule.start || '',
          end: c.schedule.end || '',
        } : { enabled: false, days: [], start: '', end: '' },
      };
    }
    const qosRaw = (oa.qos && typeof oa.qos === 'object') ? oa.qos : null;
    const twtRaw = (oa.twt && typeof oa.twt === 'object') ? oa.twt : null;
    if (qosRaw && qosRaw.limits && typeof qosRaw.limits === 'object') {
      for (const [mac, l] of Object.entries(qosRaw.limits)) {
        const m = normMac(mac);
        const up = Number(l && l.up) || 0, down = Number(l && l.down) || 0;
        if (!cmap[m]) {
          cmap[m] = {
            name: '', wan_allowed: true, qos_up: up, qos_down: down, daily_gb: 0, monthly_gb: 0,
            day_bytes: 0, month_bytes: 0, auto_blocked: false, block_reason: '',
            schedule: { enabled: false, days: [], start: '', end: '' },
          };
        } else if (!cmap[m].qos_up && !cmap[m].qos_down) {
          cmap[m].qos_up = up; cmap[m].qos_down = down;
        }
      }
    }
    const ctrlAggMap = {};
    for (const d of (this._devices || [])) ctrlAggMap[d.key] = ctlAgg(d, cmap);
    const ctrl = {
      map: cmap,
      qosOn: qosRaw ? !!qosRaw.on : true,
      qosMode: qosRaw ? (Number(qosRaw.mode) || 0) : 3,
      qosKnown: !!qosRaw,
      twt: twtRaw ? !!twtRaw.enabled : null,
      mlo: mloRaw ? { enabled: !!mloRaw.enabled, supported: !!mloRaw.supported } : null,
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
        agg: ctrlAggMap[detailDev.key] || null,
        sums: { today: todayD, week: weekD, month: monthD, year: yearD, all: allD },
        months: this._trendData(m12r, detailDev),
      };
    }

    this._view = {
      range: rng, settings: stg, sel, trend, shown, devTrend, devStats, allStats, rank, rankMax, netTotal,
      hiddenCount: allStats.length - devStats.length,
      track, onlineList, onlineCount, wifiOnline, wiredOnline, router, ctrl, ctrlAgg: ctrlAggMap,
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
    const keep = this._captureModal();
    this.shadowRoot.innerHTML = `<style>${this._css()}</style>${this._html()}`;
    this._drawCharts();
    this._bindEvents();
    this._mountModals(keep);
    this._updateLive();
  }

  /* 原生 modal 弹窗：重渲染前后保留滚动位置与输入焦点，并以 showModal() 进入 top layer（背景 inert 不可操作） */
  _captureModal() {
    const sr = this.shadowRoot;
    if (!sr) return null;
    const pop = sr.querySelector('.ctl-pop');
    if (!pop) return null;
    const ae = sr.activeElement;
    const out = { top: pop.scrollTop, key: this._ctlKey, focusF: '', selA: null, selB: null };
    if (ae && pop.contains(ae) && ae.dataset && ae.dataset.ctlF) {
      out.focusF = ae.dataset.ctlF;
      try { out.selA = ae.selectionStart; out.selB = ae.selectionEnd; } catch (e) { /* number/time input 不支持 selection */ }
    }
    return out;
  }

  _mountModals(keep) {
    const sr = this.shadowRoot;
    if (!sr) return;
    sr.querySelectorAll('dialog.rn-dlg').forEach(dlg => {
      dlg.addEventListener('cancel', (e) => {
        e.preventDefault();
        this._closeModal(dlg);
      });
      if (typeof dlg.showModal === 'function' && !dlg.open) {
        try { dlg.showModal(); } catch (e) { /* ignore */ }
      }
    });
    const pop = sr.querySelector('.ctl-pop');
    if (!pop || !keep || keep.key !== this._ctlKey) return;
    pop.scrollTop = keep.top;
    if (keep.focusF) {
      const inp = pop.querySelector(`[data-ctl-f="${keep.focusF}"]`);
      if (inp) {
        try {
          inp.focus({ preventScroll: true });
          if (keep.selA != null && typeof inp.setSelectionRange === 'function') inp.setSelectionRange(keep.selA, keep.selB);
        } catch (e) { /* ignore */ }
      }
    }
  }

  _closeModal(dlg) {
    if (!dlg) return;
    if (dlg.classList.contains('ctl-dlg')) {
      if (!this._ctlKey) return;
      this._ctlKey = null;
      this._ctlMsg = '';
      this._ctlErr = false;
      this._ctlBusy = false;
      this._ctlForm = null;
    } else {
      if (!this._renameKey) return;
      this._renameKey = null;
      this._renameMsg = '';
    }
    this._render();
  }

  _html() {
    if (this._detail) return this._detailHtml();
    const v = this._view, R = v.range, k = v.kpi, sel = v.sel, s = v.settings;
    const dp = fmtBytesParts(k.dl), up = fmtBytesParts(k.ul);
    const tot = fmtBytesParts(k.dl + k.ul);
    const totSpark = v.shown.dl.map((x, i) => (x || 0) + ((v.shown.ul || [])[i] || 0));
    const dlPct = (k.dl + k.ul) > 0 ? (k.dl / (k.dl + k.ul)) * 100 : 50;
    const nonQuick = !QUICK.includes(this._rangeKey);

    // 总流量卡（下载 + 上传合计），放在四张大卡片前面
    const totalCard = `
      <div class="kpi-total" title="下载 + 上传合计，来自小米 BE6500 的 WAN 口累计流量（仅统计经过这台路由器的设备；上游光猫 / CPE 自身的流量不计入）">
        <div class="kt-main">
          <span class="kt-ic">${icon('pulse', 20)}</span>
          <div>
            <div class="kt-name">${this._esc(R.kpi)}总流量</div>
            <div class="kt-note">下载 + 上传合计 · 路由器 WAN 口</div>
          </div>
        </div>
        <div class="kt-val">${tot.num}<span>${tot.unit}</span></div>
        <div class="kt-split">
          <div class="kt-pills">
            <span class="kt-pill dl">${icon('down', 12)}下载 ${this._esc(fmtBytes(k.dl))}</span>
            <span class="kt-pill ul">${icon('up', 12)}上传 ${this._esc(fmtBytes(k.ul))}</span>
          </div>
          <div class="kt-bar"><i style="width:${dlPct.toFixed(1)}%;background:linear-gradient(90deg,#3f7df0,#7eacff)"></i><i style="width:${(100 - dlPct).toFixed(1)}%;background:linear-gradient(90deg,#2bb8a7,#6fe6d6)"></i></div>
        </div>
        <div class="kt-spark">${buildSpark(totSpark, C.orange, 150, 40, 'sp_tot')}</div>
      </div>`;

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

    const cagg = v.ctrlAgg || {};
    const devCards = v.devStats.map(st => {
      const d = st.dev, on = sel && sel.key === d.key;
      const tr = v.track && v.track[d.key];
      const online = tr && tr.known && tr.online;
      const agg = cagg[d.key];
      return `<div class="dev ${on ? 'on' : ''}" data-dev="${this._esc(d.key)}">
        <div class="dev-hd">
          <button class="dev-ic ctl-ic ${agg && agg.hasPolicy ? 'has-pol' : ''}" data-ctl="${this._esc(d.key)}" style="background:${this._hexA(d.color, .16)};color:${d.color}" title="设备管控：限速 / 禁止上网 / 流量配额 / 定时断网" aria-label="设备管控">${icon(d.icon, 16)}</button>
          <span class="dev-name">${this._esc(d.name)}</span>
          <button class="ren-btn" data-rename="${this._esc(d.key)}" title="重命名设备" aria-label="重命名设备">${icon('edit', 12)}</button>
          ${tr && tr.known ? `<span class="on-dot ${online ? '' : 'off'}" title="${online ? '在线' : '离线'}"></span>` : ''}
        </div>
        ${agg && agg.hasPolicy ? `<div class="dev-pol">${policyChips(agg)}</div>` : ''}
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
      const agg = cagg[d.key];
      return `<div class="on-card ${on ? '' : 'off'} ${isSel ? 'on' : ''}" data-dev="${this._esc(d.key)}">
        <div class="on-top">
          <span class="on-dot ${on ? '' : 'off'}"></span>
          <button class="on-ic ctl-ic ${agg && agg.hasPolicy ? 'has-pol' : ''}" data-ctl="${this._esc(d.key)}" style="background:${this._hexA(d.color, .16)};color:${d.color}" title="设备管控：限速 / 禁止上网 / 流量配额 / 定时断网" aria-label="设备管控">${icon(d.icon, 14)}</button>
          <span class="on-name">${this._esc(d.name)}</span>
          <button class="ren-btn" data-rename="${this._esc(d.key)}" title="重命名设备" aria-label="重命名设备">${icon('edit', 12)}</button>
        </div>
        ${agg && agg.hasPolicy ? `<div class="on-pol">${policyChips(agg, true)}</div>` : ''}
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

    // ---- 设备重命名 / 设备管控弹窗 ----
    const renamePop = this._renamePopHtml();

    // ---- v2.0 顶部导航（总览 / 终端设备 / 网络与设置） ----
    const polDevs = (this._devices || []).filter(d => cagg[d.key] && cagg[d.key].hasPolicy);
    const navTabs = [
      ['overview', 'grid', '总览', ''],
      ['devices', 'list', '终端设备', `<em>${(this._devices || []).length}</em>`],
      ['network', 'sliders', '网络与设置', polDevs.length ? `<em class="pol-em">${polDevs.length} 台已管控</em>` : ''],
    ].map(([key, ic, label, extra]) => `<button class="nav-tab ${this._tab === key ? 'on' : ''}" data-tab="${key}">${icon(ic, 15)}<span>${label}</span>${extra}</button>`).join('');
    const nav = `<nav class="nav" role="tablist">${navTabs}<span class="nav-sp"></span><span class="nav-live"><i></i>实时监控中</span></nav>`;

    const devicePanel = `<section class="panel">
        <div class="panel-hd">
          <div>
            <h2>设备明细</h2>
            <p class="panel-sub">共 ${v.devStats.length} 台设备${v.hiddenCount ? `（已隐藏 ${v.hiddenCount} 台零流量）` : ''} · 数值为${this._esc(R.label)}流量 · 单击查看趋势 · 双击查看设备详情 · 点击左上角图标${icon('sliders', 11)}可设置限速 / 禁网 / 配额 / 定时</p>
          </div>
        </div>
        <div class="dev-grid">${devCards || '<div class="empty-box">暂无设备数据</div>'}</div>
      </section>`;

    let main;
    if (this._tab === 'devices') {
      main = `${onlinePanel}${devicePanel}`;
    } else if (this._tab === 'network') {
      main = `${this._netPanelHtml()}${this._policyPanelHtml(polDevs)}${routerPanel}`;
    } else {
      main = `${selBar}
      ${totalCard}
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
      ${devicePanel}`;
    }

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
          ${this._tab === 'overview' && sel ? `<button class="back" data-act="back">← 返回全网</button>` : ''}
          ${this._tab === 'overview' ? seg('period', QUICK.includes(this._rangeKey) ? this._rangeKey : '', [['today', '今日'], ['week', '本周'], ['month', '本月'], ['year', '今年']]) : ''}
          <button class="more ${nonQuick || this._settingsOpen ? 'on' : ''}" data-act="settings">⚙ ${nonQuick ? this._esc(R.label) : '设置'}</button>
        </div>
      </header>

      ${nav}

      ${main}

      ${setPop}
      ${renamePop}
      ${this._ctlPopHtml()}
    </div>`;
  }

  /* ---------------- v2.0 网络控制面板 ---------------- */

  _netPanelHtml() {
    const v = this._view || {};
    const ctrl = v.ctrl || {};
    const qosOn = !!ctrl.qosOn;
    const twt = ctrl.twt;
    const mlo = ctrl.mlo;
    const busy = !!this._netBusy;
    const dis = busy ? 'disabled' : '';
    const msg = (this._netMsg && this._tab === 'network') ? `<div class="ctl-msg ${this._netErr ? 'err' : ''}">${this._esc(this._netMsg)}</div>` : '';
    const qosMode = QOS_MODE[ctrl.qosMode] || '自动模式';
    const twtOn = twt === true, twtKnown = twt !== null && twt !== undefined;
    const mloOn = !!(mlo && mlo.enabled), mloSup = !!(mlo && mlo.supported);
    const mloConfirm = this._mloConfirm ? `
        <div class="mlo-warn">${icon('info', 13)}<span>确认<b>关闭 MLO</b>？路由器的 Wi-Fi 模块会重启，所有无线设备将断开并自动重连（约 10–30 秒），有线设备不受影响。</span></div>
        <div class="mlo-btns">
          <button class="btn" data-net-act="mlo-cancel">取消</button>
          <button class="btn-primary danger" data-net-act="mlo-go" ${dis}>确认关闭 MLO</button>
        </div>` : `
        <button class="btn ${mloOn ? '' : 'btn-primary'}" data-net-act="mlo" ${busy || !mloSup ? 'disabled' : ''}>${mloOn ? '关闭 MLO（会断网）' : '开启 MLO'}</button>`;

    return `<section class="panel net-panel">
      <div class="panel-hd">
        <div>
          <h2>${icon('sliders', 15)}网络控制</h2>
          <p class="panel-sub">直接下发到小米 BE6500 路由器 · 与路由器后台 / 米家 App 保持同步（约 30 秒内刷新）</p>
        </div>
      </div>
      ${msg}
      <div class="net-grid">
        <div class="net-card">
          <div class="nc-hd">${icon('speed', 14)}<span>QoS 智能限速</span><span class="nc-tag ${qosOn ? 'ok' : 'off'}">${qosOn ? '已开启' : '已关闭'}</span></div>
          <div class="nc-val">${qosOn ? this._esc(qosMode) : '未启用'}</div>
          <p class="nc-sub">限速总开关。关闭后各设备的限速数值仍保留，但不会生效；重新开启后恢复。</p>
          <button class="btn ${qosOn ? '' : 'btn-primary'}" data-net-act="qos" ${busy || !ctrl.qosKnown ? 'disabled' : ''}>${qosOn ? '关闭 QoS' : '开启 QoS'}</button>
        </div>
        <div class="net-card">
          <div class="nc-hd">${icon('moon', 14)}<span>TWT 目标唤醒</span><span class="nc-tag ${twtOn ? 'ok' : 'off'}">${twtKnown ? (twtOn ? '已开启' : '已关闭') : '未知'}</span></div>
          <div class="nc-val">${twtOn ? '设备按需唤醒更省电' : '常规省电模式'}</div>
          <p class="nc-sub">Wi-Fi 6/7 目标唤醒时间：降低 IoT 设备功耗，个别老旧设备不兼容时可关闭。</p>
          <button class="btn ${twtOn ? '' : 'btn-primary'}" data-net-act="twt" ${busy || !twtKnown ? 'disabled' : ''}>${twtOn ? '关闭 TWT' : '开启 TWT'}</button>
        </div>
        <div class="net-card">
          <div class="nc-hd">${icon('wifi', 14)}<span>MLO 多链路</span><span class="nc-tag ${mloOn ? 'ok' : 'off'}">${mloOn ? '已开启 · Wi-Fi 7' : (mloSup ? '未开启 · Wi-Fi 6' : '未知')}</span></div>
          <div class="nc-val">${mloOn ? '双频聚合 · Wi-Fi 7 模式' : 'Wi-Fi 6 兼容模式'}</div>
          <p class="nc-sub">开启后 2.4G / 5G 双频并发聚合进入 Wi-Fi 7（需开启多频合一、关闭 Wi-Fi 5 兼容）。切换会重启 Wi-Fi 模块，无线设备短暂断线。</p>
          ${mloConfirm}
        </div>
      </div>
      <div class="rt-note">${icon('info', 14)}<span>以上开关通过 Home Assistant 集成调用路由器接口；设备级限速 / 禁止上网 / 流量配额 / 定时断网请在「终端设备」或「总览」里点击设备卡片左上角图标设置。</span></div>
    </section>`;
  }

  _policyPanelHtml(polDevs) {
    const v = this._view || {};
    const cagg = v.ctrlAgg || {};
    const list = polDevs || [];
    const busy = !!this._ctlBusy;
    const msg = (this._netMsg && this._tab === 'network') ? '' : '';
    const rows = list.map(d => {
      const a = cagg[d.key] || {};
      const dayGb = (Number(a.day_bytes) || 0) / 1e9;
      const monGb = (Number(a.month_bytes) || 0) / 1e9;
      const usage = a.hasQuota ? `<div class="pol-usage">今日已用 ${fmtBytes(dayGb)}${a.daily_gb ? ` / ${a.daily_gb} GB` : ''} · 本月已用 ${fmtBytes(monGb)}${a.monthly_gb ? ` / ${a.monthly_gb} GB` : ''}${a.block_reason ? ` · ${REASON_LABEL[a.block_reason] || '已自动断网'}` : ''}</div>` : '';
      return `<div class="pol-row">
        <span class="pol-ic" style="background:${this._hexA(d.color, .16)};color:${d.color}">${icon(d.icon, 15)}</span>
        <div class="pol-main">
          <div class="pol-name">${this._esc(d.name)}</div>
          ${policyChips(a)}
          ${usage}
        </div>
        <div class="pol-acts">
          <button class="btn" data-ctl="${this._esc(d.key)}">${icon('sliders', 12)}管控</button>
          <button class="btn" data-ctl-clear="${this._esc(d.key)}" ${busy ? 'disabled' : ''}>清除策略</button>
        </div>
      </div>`;
    }).join('');
    return `<section class="panel pol-panel">
      <div class="panel-hd">
        <div>
          <h2>${icon('shield', 15)}已生效的设备策略</h2>
          <p class="panel-sub">限速 / 禁止上网 / 流量配额 / 定时断网 · 共 ${list.length} 台设备设有策略${list.length ? ' · 清除策略会恢复不限速、允许上网并取消配额与定时' : ''}</p>
        </div>
      </div>
      ${list.length ? `<div class="pol-list">${rows}</div>` : `<div class="empty-box">还没有设备设置策略。到「终端设备」或「总览」点击设备卡片左上角的图标，即可设置限速、禁止上网、流量配额或定时断网。</div>`}
    </section>`;
  }

  /* ---------------- v2.0 设备管控弹窗 ---------------- */

  _ctlDefaults(a) {
    const s = (a && a.schedule) || {};
    const days = (s.days && s.days.length) ? s.days.slice() : [0, 1, 2, 3, 4, 5, 6];
    const trimNum = (x) => {
      const n = Number(x) || 0;
      if (n <= 0) return '';
      return String(Number(n.toFixed(6)));
    };
    return {
      up: trimNum(a && a.qos_up),
      down: trimNum(a && a.qos_down),
      daily: trimNum(a && a.daily_gb),
      monthly: trimNum(a && a.monthly_gb),
      schedOn: !!s.enabled,
      days,
      start: s.start || '22:00',
      end: s.end || '07:00',
    };
  }

  _ctlPopHtml() {
    if (!this._ctlKey) return '';
    const d = (this._devices || []).find(x => x.key === this._ctlKey);
    if (!d) return '';
    const v = this._view || {};
    const a = (v.ctrlAgg && v.ctrlAgg[d.key]) || ctlAgg(d, (v.ctrl && v.ctrl.map) || {});
    const f = this._ctlForm || this._ctlDefaults(a);
    const tr = (v.track && v.track[d.key]) || {};
    const online = !!(tr.known && tr.online);
    const macs = (a.macs && a.macs.length) ? a.macs : (d.members || []).map(m => normMac(m.mac)).filter(Boolean);
    const qosOn = v.ctrl ? !!v.ctrl.qosOn : true;
    const busy = !!this._ctlBusy;
    const dis = busy ? 'disabled' : '';
    const esc = (x) => this._esc(x);

    const dayGb = (Number(a.day_bytes) || 0) / 1e9;
    const monGb = (Number(a.month_bytes) || 0) / 1e9;
    const qBar = (label, usedGb, limitGb) => {
      if (!(limitGb > 0)) return '';
      const pct = Math.max(0, Math.min(100, usedGb / limitGb * 100));
      return `<div class="qrow"><span>${label}</span><b>${fmtBytes(usedGb)} / ${limitGb} GB · ${pct >= 10 ? pct.toFixed(0) : pct.toFixed(1)}%</b></div><div class="qbar ${pct >= 90 ? 'warn' : ''}"><b style="width:${pct.toFixed(1)}%"></b></div>`;
    };

    const numField = (key, val, unit, ph) =>
      `<label class="ctl-num"><input type="number" min="0" step="any" inputmode="decimal" data-ctl-f="${key}" value="${esc(val == null ? '' : val)}" placeholder="${ph || '0'}" ${dis}><span>${unit}</span></label>`;
    const quickChips = (key, vals) =>
      `<div class="ctl-chips"><span>${key === 'down' ? '下载快捷' : '上传快捷'}</span>${vals.map(v =>
        `<button class="chip ${Number(f[key] || 0) === v ? 'on' : ''}" data-ctl-set="${key}:${v}">${v === 0 ? '不限' : fmtKbps(v)}</button>`).join('')}</div>`;

    const msg = this._ctlMsg ? `<div class="ctl-msg ${this._ctlErr ? 'err' : ''}">${this._esc(this._ctlMsg)}</div>` : '';

    return `<dialog class="rn-dlg ctl-dlg" data-act="close-ctl" aria-label="设备管控">
      <div class="rn-pop ctl-pop" role="document">
        <div class="set-hd"><h3>${icon('sliders', 16)} 设备管控</h3><button class="x" data-act="close-ctl" title="关闭">✕</button></div>
        <div class="ctl-dev">
          <span class="ctl-dev-ic" style="background:${this._hexA(d.color, .16)};color:${d.color}">${icon(d.icon, 20)}</span>
          <div class="ctl-dev-txt">
            <div class="ctl-dev-name">${esc(d.name)}<span class="on-dot ${online ? '' : 'off'}"></span><span class="ctl-dev-st">${online ? '在线' : '离线'}</span></div>
            <div class="ctl-dev-mac">${esc(macs.join(' / ') || '--')}${online && tr.ip ? ' · ' + esc(tr.ip) : ''}</div>
          </div>
          ${policyChips(a, true)}
        </div>
        ${msg}

        <div class="ctl-grid">
        <div class="ctl-sec">
          <div class="ctl-sec-h">${icon('speed', 14)}<span>限速</span><em>路由器 QoS 单设备限速 · 单位 KB/s · 0 = 不限</em></div>
          <div class="ctl-row">
            <span class="ctl-lbl">下载上限</span>${numField('down', f.down, 'KB/s')}
            <span class="ctl-lbl">上传上限</span>${numField('up', f.up, 'KB/s')}
          </div>
          ${quickChips('down', [0, 512, 1024, 5120, 20480])}
          ${quickChips('up', [0, 128, 512, 1024, 5120])}
          ${!qosOn ? `<div class="mlo-warn">${icon('info', 13)}<span>路由器 <b>QoS 总开关当前关闭</b>，保存后限速数值会写入路由器但暂不生效，可到「网络与设置」开启。</span></div>` : ''}
          <div class="ctl-act">
            <button class="btn-primary" data-ctl-act="qos" ${dis}>保存限速</button>
            <span class="ctl-cur">当前生效：↓ ${fmtKbps(a.qos_down)} · ↑ ${fmtKbps(a.qos_up)}</span>
          </div>
        </div>

        <div class="ctl-sec">
          <div class="ctl-sec-h">${icon('shield', 14)}<span>上网权限</span><em>${a.wan_allowed ? '当前允许访问外网' : '当前已禁止访问外网'}</em></div>
          ${a.auto_blocked ? `<div class="ctl-note warn">该设备正被自动策略断网（${esc(REASON_LABEL[a.block_reason] || a.block_reason || '自动断网')}）。手动允许后，若配额 / 定时条件仍满足，30 秒内会被再次自动断网。</div>` : ''}
          <div class="ctl-act">
            <button class="btn ${a.wan_allowed ? 'btn-primary' : ''}" data-ctl-act="allow" ${busy || a.wan_allowed ? 'disabled' : ''}>${icon('globe', 13)}允许上网</button>
            <button class="btn ${!a.wan_allowed ? 'btn-primary danger' : ''}" data-ctl-act="block" ${busy || !a.wan_allowed ? 'disabled' : ''}>${icon('ban', 13)}禁止上网</button>
            <span class="ctl-cur">禁止后无法访问互联网，仍可连路由器后台与局域网</span>
          </div>
        </div>

        <div class="ctl-sec">
          <div class="ctl-sec-h">${icon('shield', 14)}<span>流量配额</span><em>按 HA 长期统计用量计算，超出自动断网，次日 / 次月自动恢复</em></div>
          <div class="ctl-row">
            <span class="ctl-lbl">每日上限</span>${numField('daily', f.daily, 'GB')}
            <span class="ctl-lbl">每月上限</span>${numField('monthly', f.monthly, 'GB')}
          </div>
          ${qBar('今日已用', dayGb, Number(a.daily_gb) || 0)}
          ${qBar('本月已用', monGb, Number(a.monthly_gb) || 0)}
          <div class="ctl-act">
            <button class="btn-primary" data-ctl-act="quota" ${dis}>保存配额</button>
            <button class="btn" data-ctl-act="quota-clear" ${dis}>清除配额</button>
            <span class="ctl-cur">今日已用 ${fmtBytes(dayGb)} · 本月已用 ${fmtBytes(monGb)} · 0 或留空 = 不限制</span>
          </div>
        </div>

        <div class="ctl-sec">
          <div class="ctl-sec-h">${icon('moon', 14)}<span>定时断网</span><em>${a.schedule.enabled ? `已启用 · 周${a.schedule.days.length && a.schedule.days.length < 7 ? a.schedule.days.map(i => DAY_NAMES[i]).join('') : '每天'} ${esc(a.schedule.start)}–${esc(a.schedule.end)}` : '未启用'}</em></div>
          <div class="ctl-row">
            <label class="sw-row ctl-sw"><span>启用定时断网</span><span class="sw"><input type="checkbox" data-ctl-f="schedOn" ${f.schedOn ? 'checked' : ''} ${dis}><i></i></span></label>
          </div>
          <div class="ctl-days">${DAY_NAMES.map((n, i) =>
            `<button class="chip day ${(f.days || []).includes(i) ? 'on' : ''}" data-ctl-day="${i}" ${dis}>周${n}</button>`).join('')}</div>
          <div class="ctl-row">
            <span class="ctl-lbl">开始</span><input type="time" class="ctl-time" data-ctl-f="start" value="${esc(f.start || '22:00')}" ${dis}>
            <span class="ctl-lbl">结束</span><input type="time" class="ctl-time" data-ctl-f="end" value="${esc(f.end || '07:00')}" ${dis}>
          </div>
          <div class="ctl-act">
            <button class="btn-primary" data-ctl-act="schedule" ${dis}>保存定时</button>
            <button class="btn" data-ctl-act="schedule-off" ${dis}>关闭定时</button>
            <span class="ctl-cur">支持跨午夜（如 22:00–07:00）；不选星期 = 每天</span>
          </div>
        </div>
        </div>

        <div class="set-ft">
          <span class="ctl-ft-note">${macs.length > 1 ? `该设备有 ${macs.length} 个 MAC，以上操作会同时应用到全部 MAC` : `MAC ${esc(macs[0] || '--')}`}</span>
          <button class="btn-primary" data-act="close-ctl">${busy ? '处理中…' : '完成'}</button>
        </div>
      </div>
    </dialog>`;
  }

  _kickRefresh() {
    const h = this._hass;
    if (!h || typeof h.callWS !== 'function') return;
    const run = () => {
      try {
        const p = h.callWS({ type: 'homeassistant/update_entity', entity_id: WAN.online });
        if (p && typeof p.catch === 'function') p.catch(() => {});
      } catch (e) { /* ignore */ }
    };
    setTimeout(run, 1200);
    setTimeout(run, 3600);
  }

  _errText(e) {
    if (!e) return '未知错误';
    if (typeof e === 'string') return e;
    if (e.message) return String(e.message);
    if (e.code) return String(e.code);
    try { return JSON.stringify(e); } catch (x) { return String(e); }
  }

  async _ctlAct(act) {
    if (this._ctlBusy) return;
    const hass = this._hass;
    const key = this._ctlKey;
    const d = (this._devices || []).find(x => x.key === key);
    if (!hass || !d) return;
    const v = this._view || {};
    const a = (v.ctrlAgg && v.ctrlAgg[key]) || ctlAgg(d, (v.ctrl && v.ctrl.map) || {});
    const macs = (a.macs && a.macs.length) ? a.macs : (d.members || []).map(m => normMac(m.mac)).filter(Boolean);
    if (!macs.length) { this._ctlMsg = '该设备没有 MAC 地址，无法下发策略'; this._ctlErr = true; this._render(); return; }
    if (typeof hass.callService !== 'function') { this._ctlMsg = '当前环境不支持服务调用'; this._ctlErr = true; this._render(); return; }
    const f = this._ctlForm || this._ctlDefaults(a);
    const numv = (x) => { const n = Number(x); return isFinite(n) && n > 0 ? n : 0; };
    const calls = [];
    let okMsg = '已保存';
    if (act === 'qos') {
      const up = numv(f.up), down = numv(f.down);
      for (const mac of macs) calls.push(['set_qos_limit', { mac, up_kbps: up, down_kbps: down }]);
      okMsg = (up || down) ? `限速已保存：下载上限 ${fmtKbps(down)} · 上传上限 ${fmtKbps(up)}` : '已取消限速（恢复不限速）';
    } else if (act === 'allow' || act === 'block') {
      const allow = act === 'allow';
      for (const mac of macs) calls.push(['set_internet_access', { mac, allow }]);
      okMsg = allow ? '已允许访问外网' : '已禁止访问外网';
    } else if (act === 'quota') {
      const daily = numv(f.daily), monthly = numv(f.monthly);
      calls.push(['set_quota', { macs, daily_gb: daily, monthly_gb: monthly }]);
      okMsg = (daily || monthly) ? `流量配额已保存：每日 ${daily || '不限'} GB · 每月 ${monthly || '不限'} GB` : '已清除流量配额（恢复不限制）';
    } else if (act === 'quota-clear') {
      calls.push(['set_quota', { macs, daily_gb: 0, monthly_gb: 0 }]);
      if (this._ctlForm) { this._ctlForm.daily = ''; this._ctlForm.monthly = ''; }
      okMsg = '已清除流量配额（恢复不限制）';
    } else if (act === 'schedule' || act === 'schedule-off') {
      const enabled = act === 'schedule' ? !!f.schedOn : false;
      let days = (f.days || []).map(Number).filter(x => x >= 0 && x <= 6).sort();
      if (act === 'schedule' && enabled && !days.length) days = [0, 1, 2, 3, 4, 5, 6];
      const start = /^\d{2}:\d{2}$/.test(String(f.start || '')) ? String(f.start) : '22:00';
      const end = /^\d{2}:\d{2}$/.test(String(f.end || '')) ? String(f.end) : '07:00';
      for (const mac of macs) calls.push(['set_schedule', { mac, enabled, days, start, end }]);
      if (this._ctlForm) this._ctlForm.schedOn = enabled;
      okMsg = enabled ? `定时断网已启用：${days.length < 7 ? '周' + days.map(i => DAY_NAMES[i]).join('') : '每天'} ${start}–${end}` : '已关闭定时断网';
    } else {
      return;
    }
    this._ctlBusy = true;
    this._ctlMsg = '';
    this._ctlErr = false;
    this._render();
    try {
      for (const [svc, data] of calls) {
        // eslint-disable-next-line no-await-in-loop
        await hass.callService(POLICY_SVC, svc, data);
      }
      this._ctlBusy = false;
      this._ctlMsg = okMsg;
      this._ctlErr = false;
      this._render();
      this._kickRefresh();
    } catch (e) {
      this._ctlBusy = false;
      this._ctlErr = true;
      this._ctlMsg = '操作失败：' + this._errText(e);
      this._render();
    }
  }

  async _clearPolicy(key) {
    if (this._ctlBusy) return;
    const hass = this._hass;
    const d = (this._devices || []).find(x => x.key === key);
    if (!hass || !d) return;
    if (typeof hass.callService !== 'function') { this._netMsg = '当前环境不支持服务调用'; this._netErr = true; this._render(); return; }
    const v = this._view || {};
    const a = (v.ctrlAgg && v.ctrlAgg[key]) || ctlAgg(d, (v.ctrl && v.ctrl.map) || {});
    const macs = (a.macs && a.macs.length) ? a.macs : (d.members || []).map(m => normMac(m.mac)).filter(Boolean);
    if (!macs.length) { this._netMsg = '该设备没有 MAC 地址'; this._netErr = true; this._render(); return; }
    const calls = [];
    for (const mac of macs) {
      calls.push(['set_qos_limit', { mac, up_kbps: 0, down_kbps: 0 }]);
      calls.push(['set_internet_access', { mac, allow: true }]);
      calls.push(['set_schedule', { mac, enabled: false, days: [], start: '22:00', end: '07:00' }]);
    }
    calls.push(['set_quota', { macs, daily_gb: 0, monthly_gb: 0 }]);
    this._ctlBusy = true;
    this._netMsg = '';
    this._netErr = false;
    this._render();
    let failed = 0, lastErr = '';
    for (const [svc, data] of calls) {
      try {
        // eslint-disable-next-line no-await-in-loop
        await hass.callService(POLICY_SVC, svc, data);
      } catch (e) { failed++; lastErr = this._errText(e); }
    }
    this._ctlBusy = false;
    this._netErr = failed > 0;
    this._netMsg = failed > 0
      ? `已清除「${d.name}」策略，但有 ${failed} 项失败：${lastErr}`
      : `已清除「${d.name}」的全部策略：恢复不限速、允许上网，并取消配额与定时`;
    this._render();
    this._kickRefresh();
  }

  async _netAct(act) {
    if (this._netBusy) return;
    const hass = this._hass;
    const v = this._view || {};
    const ctrl = v.ctrl || {};
    if (!hass || typeof hass.callService !== 'function') { this._netMsg = '当前环境不支持服务调用'; this._netErr = true; this._render(); return; }
    if (act === 'mlo') {
      if (ctrl.mlo && ctrl.mlo.enabled) { this._mloConfirm = true; this._render(); return; }
      if (!ctrl.mlo || !ctrl.mlo.supported) { this._netMsg = '路由器未识别到 MLO 能力'; this._netErr = true; this._render(); return; }
    }
    if (act === 'mlo-cancel') { this._mloConfirm = false; this._render(); return; }
    const calls = [];
    let okMsg = '';
    if (act === 'qos') {
      const enabled = !ctrl.qosOn;
      calls.push(['set_qos_switch', { enabled }]);
      okMsg = enabled ? 'QoS 智能限速已开启' : 'QoS 智能限速已关闭（各设备限速数值保留但不生效）';
    } else if (act === 'twt') {
      const enabled = !(ctrl.twt === true);
      calls.push(['set_wifi_feature', { feature: 'twt', enabled }]);
      okMsg = enabled ? 'TWT 目标唤醒已开启' : 'TWT 目标唤醒已关闭';
    } else if (act === 'mlo' || act === 'mlo-go') {
      const enabled = act === 'mlo';
      calls.push(['set_wifi_feature', { feature: 'mlo', enabled }]);
      this._mloConfirm = false;
      okMsg = enabled ? '已请求开启 MLO，Wi-Fi 模块重启后进入 Wi-Fi 7' : '已请求关闭 MLO，Wi-Fi 模块正在重启，无线设备会短暂断线';
    } else {
      return;
    }
    this._netBusy = true;
    this._netMsg = '';
    this._netErr = false;
    this._render();
    try {
      for (const [svc, data] of calls) {
        // eslint-disable-next-line no-await-in-loop
        await hass.callService(POLICY_SVC, svc, data);
      }
      this._netBusy = false;
      this._netMsg = okMsg;
      this._netErr = false;
      this._render();
      this._kickRefresh();
    } catch (e) {
      this._netBusy = false;
      this._netErr = true;
      this._netMsg = '操作失败：' + this._errText(e);
      this._render();
    }
  }

  _openCtl(key) {
    const d = (this._devices || []).find(x => x.key === key);
    if (!d) return;
    const v = this._view || {};
    const a = (v.ctrlAgg && v.ctrlAgg[key]) || ctlAgg(d, (v.ctrl && v.ctrl.map) || {});
    this._settingsOpen = false;
    this._setMsg = '';
    this._renameKey = null;
    this._renameMsg = '';
    this._ctlKey = key;
    this._ctlForm = this._ctlDefaults(a);
    this._ctlMsg = '';
    this._ctlErr = false;
    this._ctlBusy = false;
    this._render();
  }

  _renamePopHtml() {
    const renDev = this._renameKey ? (this._devices || []).find(d => d.key === this._renameKey) : null;
    if (!renDev) return '';
    const renMacs = (renDev.members || []).map(m => m.mac).filter(Boolean).join(' / ');
    return `
      <dialog class="rn-dlg" data-act="close-rename" aria-label="重命名设备">
        <div class="rn-pop" role="document">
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
      </dialog>`;
  }

  _detailHtml() {
    const D = this._detail;
    if (!D) return '';
    const d = D.dev, tr = D.track || {}, s = D.sums, rng = D.rng;
    const online = !!(tr.known && tr.online);
    const agg = D.agg || (this._view && this._view.ctrlAgg && this._view.ctrlAgg[d.key]) || null;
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
              <button class="btn dt-ctl-btn" data-ctl="${this._esc(d.key)}">${icon('sliders', 13)}设备管控${agg && agg.hasPolicy ? ' · 已设策略' : ''}</button>
            </p>
            ${agg && agg.hasPolicy ? `<div class="dt-pol">${policyChips(agg)}</div>` : ''}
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
      ${this._ctlPopHtml()}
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
        if (e.target && e.target.closest && e.target.closest('[data-rename],[data-ctl]')) return;
        if (el._ntTimer) clearTimeout(el._ntTimer);
        el._ntTimer = setTimeout(() => { el._ntTimer = null; this._selectDevice(el.dataset.dev); }, 220);
      };
      el.ondblclick = (e) => {
        if (e.target && e.target.closest && e.target.closest('[data-rename],[data-ctl]')) return;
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
        if (b.tagName === 'DIALOG' && e.target !== b) return;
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

    /* ---------------- v2.0 导航 / 管控弹窗 / 网络设置 ---------------- */
    sr.querySelectorAll('[data-tab]').forEach(b => {
      b.onclick = () => {
        const t = b.dataset.tab;
        if (!['overview', 'devices', 'network'].includes(t) || t === this._tab) return;
        this._tab = t;
        this._settingsOpen = false;
        this._setMsg = '';
        this._mloConfirm = false;
        this._netMsg = '';
        this._netErr = false;
        this._savePrefs();
        this._render();
        this._scrollCardTop(10);
      };
    });
    sr.querySelectorAll('[data-ctl]').forEach(b => {
      b.onclick = (e) => { e.stopPropagation(); e.preventDefault(); this._openCtl(b.dataset.ctl); };
    });
    sr.querySelectorAll('[data-act="close-ctl"]').forEach(b => {
      b.onclick = (e) => {
        if (b.tagName === 'DIALOG' && e.target !== b) return;
        this._ctlKey = null;
        this._ctlMsg = '';
        this._ctlErr = false;
        this._ctlBusy = false;
        this._ctlForm = null;
        this._render();
      };
    });
    sr.querySelectorAll('[data-ctl-f]').forEach(inp => {
      const sync = () => {
        if (!this._ctlForm) return;
        const k = inp.dataset.ctlF;
        this._ctlForm[k] = inp.type === 'checkbox' ? inp.checked : inp.value;
        if (this._ctlMsg) { this._ctlMsg = ''; this._ctlErr = false; }
      };
      inp.oninput = sync;
      inp.onchange = sync;
    });
    sr.querySelectorAll('[data-ctl-set]').forEach(b => {
      b.onclick = () => {
        const parts = String(b.dataset.ctlSet || '').split(':');
        if (!this._ctlForm || parts.length < 2) return;
        const v = Number(parts[1]) || 0;
        this._ctlForm[parts[0]] = v > 0 ? String(v) : '';
        this._ctlMsg = '';
        this._ctlErr = false;
        this._render();
      };
    });
    sr.querySelectorAll('[data-ctl-day]').forEach(b => {
      b.onclick = () => {
        if (!this._ctlForm) return;
        const i = Number(b.dataset.ctlDay);
        if (isNaN(i) || i < 0 || i > 6) return;
        const set = new Set((this._ctlForm.days || []).map(Number));
        if (set.has(i)) set.delete(i); else set.add(i);
        this._ctlForm.days = [...set].sort((x, y) => x - y);
        this._ctlMsg = '';
        this._ctlErr = false;
        this._render();
      };
    });
    sr.querySelectorAll('[data-ctl-act]').forEach(b => {
      b.onclick = () => this._ctlAct(b.dataset.ctlAct);
    });
    sr.querySelectorAll('[data-net-act]').forEach(b => {
      b.onclick = () => this._netAct(b.dataset.netAct);
    });
    sr.querySelectorAll('[data-ctl-clear]').forEach(b => {
      b.onclick = () => this._clearPolicy(b.dataset.ctlClear);
    });
  }

  _openRename(key) {
    const d = (this._devices || []).find(x => x.key === key);
    if (!d) return;
    this._settingsOpen = false;
    this._setMsg = '';
    this._ctlKey = null;
    this._ctlMsg = '';
    this._ctlErr = false;
    this._ctlBusy = false;
    this._ctlForm = null;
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
    this._ctlKey = null;
    this._ctlMsg = '';
    this._ctlErr = false;
    this._ctlBusy = false;
    this._ctlForm = null;
    this._detailKey = key;
    this._detailRange = 'today';
    this._render();
    this._scrollCardTop(12);
  }

  _closeDetail() {
    this._detailKey = null;
    this._detail = null;
    this._detailRange = 'today';
    this._render();
    this._scrollCardTop(12);
  }

  /* 定位到卡片顶部时避开 HA 固定顶栏（否则卡片标题会被顶栏盖住） */
  _haTopOffset() {
    let off = 0;
    const scan = (root, d) => {
      if (!root || d > 20) return;
      let els;
      try { els = root.querySelectorAll('header, .header, ha-top-app-bar, ha-app-layout, app-header'); } catch (e) { return; }
      els.forEach(el => {
        let cs;
        try { cs = getComputedStyle(el); } catch (e) { return; }
        if (cs.position !== 'fixed' && cs.position !== 'sticky') return;
        const r = el.getBoundingClientRect();
        if (r.height > 16 && r.height < 140 && r.width >= window.innerWidth * 0.5 && r.top <= 2) off = Math.max(off, r.bottom);
      });
      let all;
      try { all = root.querySelectorAll('*'); } catch (e) { return; }
      all.forEach(el => { if (el.shadowRoot) scan(el.shadowRoot, d + 1); });
    };
    try { scan(document, 0); } catch (e) { /* ignore */ }
    return off;
  }

  _scrollCardTop(pad) {
    try {
      const p = (pad == null ? 12 : pad);
      const top = this.getBoundingClientRect().top + (window.pageYOffset || 0) - this._haTopOffset() - p;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    } catch (e) { /* ignore */ }
  }

  _selectDevice(key) {
    const same = this._selected === key;
    this._selected = same ? null : key;
    this._savePrefs();
    this._render();
    if (!same) this._scrollCardTop(12);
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
    .kpi-total {
      position: relative; overflow: hidden; display: flex; align-items: center; gap: 20px; flex-wrap: wrap;
      border-radius: 18px; padding: 16px 22px; margin-bottom: 14px; min-height: 104px;
      border: 1px solid rgba(245,176,65,.40);
      background: linear-gradient(120deg, rgba(245,170,70,.18), rgba(79,140,255,.07) 55%, rgba(255,255,255,.02) 92%);
    }
    .kpi-total::before {
      content: ''; position: absolute; left: 0; top: 16px; bottom: 16px; width: 4px; border-radius: 0 4px 4px 0;
      background: linear-gradient(180deg, #f0a63c, #ffd38a); z-index: 2;
    }
    .kpi-total::after {
      content: ''; position: absolute; width: 220px; height: 220px; right: -60px; top: -90px; border-radius: 50%;
      background: radial-gradient(circle, rgba(245,176,65,.20), transparent 70%); pointer-events: none;
    }
    .kt-main { display: flex; align-items: center; gap: 12px; flex: none; position: relative; z-index: 1; }
    .kt-ic {
      width: 42px; height: 42px; border-radius: 13px; display: grid; place-items: center; flex: none; color: #fff;
      background: linear-gradient(135deg, #c9772a, #f5b64d); box-shadow: 0 4px 14px rgba(245,176,65,.38);
    }
    .kt-name { font-size: 15.5px; font-weight: 800; color: #ffd39a; letter-spacing: .4px; white-space: nowrap; }
    .kt-note { margin-top: 4px; font-size: 11.5px; color: #9a8f80; white-space: nowrap; }
    .kt-val {
      font-size: 40px; font-weight: 800; line-height: 1; letter-spacing: -.5px; color: var(--txt);
      font-variant-numeric: tabular-nums; white-space: nowrap; position: relative; z-index: 1;
    }
    .kt-val > span { font-size: 15px; font-weight: 500; color: #f3cb96; margin-left: 5px; letter-spacing: 0; }
    .kt-split { margin-left: auto; display: flex; flex-direction: column; gap: 8px; min-width: 210px; position: relative; z-index: 1; }
    .kt-pills { display: flex; gap: 8px; flex-wrap: wrap; }
    .kt-pill {
      display: inline-flex; align-items: center; gap: 5px; padding: 4px 10px; border-radius: 999px;
      font-size: 12.5px; font-weight: 600; font-variant-numeric: tabular-nums; white-space: nowrap;
    }
    .kt-pill svg { flex: none; }
    .kt-pill.dl { color: #a9c6ff; background: rgba(79,140,255,.13); border: 1px solid rgba(79,140,255,.28); }
    .kt-pill.ul { color: #6fe6d6; background: rgba(66,201,186,.12); border: 1px solid rgba(66,201,186,.26); }
    .kt-bar { display: flex; height: 6px; border-radius: 3px; overflow: hidden; background: rgba(255,255,255,.07); }
    .kt-bar i { display: block; height: 100%; }
    .kt-spark { position: relative; z-index: 1; flex: none; opacity: .95; }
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

    /* modal dialog (v2.1): native <dialog> → top layer，全屏遮罩 + 背景 inert 不可操作 */
    .rn-dlg {
      position: fixed; inset: 0; margin: 0; padding: 16px; border: 0;
      width: 100vw; height: 100vh; max-width: none; max-height: none;
      background: transparent; color: var(--txt); outline: none;
      overflow: auto; overscroll-behavior: contain;
    }
    .rn-dlg[open] { display: flex; }
    .rn-dlg::backdrop { background: rgba(4,8,14,.74); }
    .rn-pop {
      width: 440px; margin: auto; max-width: 100%;
      max-height: calc(100vh - 32px); max-height: calc(100dvh - 32px);
      overflow: auto; overscroll-behavior: contain; color: var(--txt);
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", "PingFang SC", "Microsoft YaHei", "Noto Sans SC", sans-serif;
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

    /* ============ v2.0 视觉升级 + 设备管控 ============ */
    .nt::before {
      content: ''; position: absolute; left: 0; right: 0; top: 0; height: 2px; z-index: 3; pointer-events: none;
      background: linear-gradient(90deg, #3a7bd5, #00d2ff 45%, rgba(66,201,186,.6) 70%, transparent);
      opacity: .85;
    }
    .panel { position: relative; transition: border-color .2s, background .2s; }
    .panel:hover { border-color: rgba(126,172,255,.14); }
    .panel-sub svg { vertical-align: -1px; }
    .logo { background: linear-gradient(135deg, #3a7bd5, #00d2ff 70%, #42c9ba); border-color: transparent; color: #fff; box-shadow: 0 8px 26px rgba(58,123,213,.42); }

    /* top nav */
    .nav {
      display: flex; align-items: center; gap: 6px; margin: 0 0 16px; padding: 6px;
      border-radius: 14px; background: rgba(255,255,255,.035); border: 1px solid var(--line);
      overflow-x: auto; scrollbar-width: none;
    }
    .nav::-webkit-scrollbar { display: none; }
    .nav-tab {
      appearance: none; border: 1px solid transparent; background: transparent; color: var(--dim);
      font: inherit; font-size: 13px; font-weight: 600; padding: 8px 14px; border-radius: 10px; cursor: pointer;
      display: inline-flex; align-items: center; gap: 7px; white-space: nowrap; flex: none;
      transition: color .18s, background .18s, box-shadow .18s;
    }
    .nav-tab svg { flex: none; }
    .nav-tab:hover { color: var(--txt); background: rgba(255,255,255,.045); }
    .nav-tab.on {
      color: #fff;
      background: linear-gradient(135deg, rgba(58,123,213,.95), rgba(0,210,255,.55));
      box-shadow: 0 4px 18px rgba(58,123,213,.38);
    }
    .nav-tab em {
      font-style: normal; font-size: 10.5px; font-weight: 700; padding: 1px 7px; border-radius: 999px;
      background: rgba(255,255,255,.1); color: #cbd5e1; margin-left: 1px;
    }
    .nav-tab.on em { background: rgba(255,255,255,.24); color: #fff; }
    .nav-tab em.pol-em { background: rgba(237,182,108,.18); color: #f3c98b; }
    .nav-tab.on em.pol-em { background: rgba(255,255,255,.24); color: #fff; }
    .nav-sp { flex: 1; min-width: 8px; }
    .nav-live {
      display: inline-flex; align-items: center; gap: 6px; font-size: 11px; color: var(--dim2);
      white-space: nowrap; padding-right: 8px; flex: none;
    }
    .nav-live i {
      width: 6px; height: 6px; border-radius: 50%; background: #34d399; box-shadow: 0 0 8px rgba(52,211,153,.9);
      animation: ntcPulse 2.2s ease-in-out infinite;
    }
    @keyframes ntcPulse { 0%,100% { opacity: 1; } 50% { opacity: .35; } }

    /* policy chips */
    .pol-chips { display: inline-flex; flex-wrap: wrap; gap: 4px; }
    .pol-chip {
      display: inline-flex; align-items: center; gap: 3px; font-size: 10px; font-weight: 700;
      padding: 1px 6px; border-radius: 6px; line-height: 1.6; white-space: nowrap;
    }
    .pol-chip svg { flex: none; }
    .pol-chip.bad { color: #fca5a5; background: rgba(248,113,113,.14); border: 1px solid rgba(248,113,113,.32); }
    .pol-chip.lim { color: #a9c6ff; background: rgba(79,140,255,.14); border: 1px solid rgba(79,140,255,.32); }
    .pol-chip.quota { color: #f3c98b; background: rgba(237,182,108,.13); border: 1px solid rgba(237,182,108,.3); }
    .pol-chip.sched { color: #c4b5fd; background: rgba(147,130,255,.15); border: 1px solid rgba(147,130,255,.32); }
    .dev-pol, .on-pol { margin-top: 8px; }
    .on-pol { margin-top: 6px; }
    .dt-pol { margin-top: 8px; }

    /* device card icon = 管控入口 */
    .ctl-ic {
      appearance: none; border: 0; padding: 0; cursor: pointer; position: relative;
      transition: transform .16s, box-shadow .16s, background .16s;
    }
    .ctl-ic:hover { transform: translateY(-1px); box-shadow: 0 0 0 2px rgba(126,172,255,.45); }
    .ctl-ic.has-pol::after {
      content: ''; position: absolute; right: -2px; top: -2px; width: 8px; height: 8px; border-radius: 50%;
      background: #edb66c; border: 1.5px solid #0b1018; box-shadow: 0 0 7px rgba(237,182,108,.8);
    }

    /* network control panel */
    .net-panel { margin-bottom: 14px; }
    .net-grid { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 10px; margin-top: 8px; }
    .net-card {
      border-radius: 14px; padding: 13px 14px; min-width: 0; display: flex; flex-direction: column;
      background: linear-gradient(165deg, rgba(255,255,255,.05), rgba(255,255,255,.012));
      border: 1px solid var(--line);
    }
    .nc-hd { display: flex; align-items: center; gap: 6px; font-size: 12.5px; font-weight: 700; color: var(--txt); }
    .nc-hd svg { color: #7fb2ff; flex: none; }
    .nc-tag { margin-left: auto; font-size: 10.5px; font-weight: 700; padding: 1px 8px; border-radius: 999px; white-space: nowrap; }
    .nc-tag.ok { color: #86efac; background: rgba(52,211,153,.12); border: 1px solid rgba(52,211,153,.28); }
    .nc-tag.off { color: var(--dim); background: rgba(255,255,255,.06); border: 1px solid var(--line); }
    .nc-val { margin-top: 9px; font-size: 17px; font-weight: 800; letter-spacing: .2px; }
    .nc-sub { margin-top: 5px; margin-bottom: 10px; font-size: 11.5px; line-height: 1.6; color: var(--dim2); flex: 1; }
    .net-card .btn, .net-card .btn-primary { align-self: flex-start; }
    .mlo-warn {
      display: flex; align-items: flex-start; gap: 6px; font-size: 11.5px; line-height: 1.6;
      padding: 8px 10px; border-radius: 9px; margin-bottom: 8px;
      background: rgba(237,182,108,.1); border: 1px solid rgba(237,182,108,.3); color: #f0d3a4;
    }
    .mlo-warn b { color: #ffe2b5; }
    .mlo-warn svg { flex: none; margin-top: 2px; }
    .mlo-btns { display: flex; gap: 6px; flex-wrap: wrap; }

    /* policies list */
    .pol-panel { margin-bottom: 14px; }
    .pol-list { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
    .pol-row {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px;
      background: rgba(255,255,255,.035); border: 1px solid var(--line); flex-wrap: wrap;
    }
    .pol-ic { width: 30px; height: 30px; border-radius: 9px; display: grid; place-items: center; flex: none; }
    .pol-main { flex: 1; min-width: 180px; }
    .pol-name { font-size: 13px; font-weight: 600; margin-bottom: 5px; }
    .pol-usage { margin-top: 6px; font-size: 11px; color: var(--dim2); font-variant-numeric: tabular-nums; }
    .pol-acts { display: flex; gap: 6px; flex: none; flex-wrap: wrap; }

    /* control dialog */
    .ctl-pop { width: 880px; padding: 18px 22px 14px; }
    .ctl-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: 24px; align-items: start; }
    .ctl-chips { gap: 4px; }
    .ctl-chips > span { min-width: 44px; }
    .ctl-chips .chip { padding: 4px 9px; font-size: 11.5px; }
    .ctl-dev {
      display: flex; align-items: center; gap: 10px; padding: 10px 12px; border-radius: 12px; flex-wrap: wrap;
      background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.07);
    }
    .ctl-dev-ic { width: 38px; height: 38px; border-radius: 10px; display: grid; place-items: center; flex: none; }
    .ctl-dev-txt { min-width: 0; flex: 1; }
    .ctl-dev-name { display: flex; align-items: center; gap: 6px; font-size: 14px; font-weight: 700; }
    .ctl-dev-name .on-dot { width: 7px; height: 7px; }
    .ctl-dev-st { font-size: 11px; font-weight: 600; color: var(--dim); }
    .ctl-dev-mac {
      margin-top: 3px; font-size: 11px; color: var(--dim2); word-break: break-all;
      font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
    }
    .ctl-msg {
      margin-top: 10px; padding: 8px 11px; border-radius: 10px; font-size: 12px; line-height: 1.55;
      display: flex; align-items: center; gap: 6px; word-break: break-word;
      background: rgba(66,201,186,.1); border: 1px solid rgba(66,201,186,.3); color: #a9e6de;
    }
    .ctl-msg.err { background: rgba(248,113,113,.1); border-color: rgba(248,113,113,.35); color: #fca5a5; }
    .ctl-sec { padding: 12px 0 2px; border-top: 1px solid rgba(255,255,255,.06); margin-top: 10px; }
    .ctl-sec-h { display: flex; align-items: center; gap: 6px; font-size: 13px; font-weight: 700; color: #dbe7ff; margin-bottom: 8px; flex-wrap: wrap; }
    .ctl-sec-h svg { color: #7fb2ff; flex: none; }
    .ctl-sec-h em { font-style: normal; font-weight: 500; font-size: 11px; color: var(--dim2); margin-left: 2px; }
    .ctl-row { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin-bottom: 8px; }
    .ctl-lbl { font-size: 12px; color: var(--dim); flex: none; }
    .ctl-num {
      display: inline-flex; align-items: center; background: rgba(255,255,255,.05);
      border: 1px solid rgba(126,172,255,.28); border-radius: 9px; padding-right: 8px;
    }
    .ctl-num:focus-within { border-color: rgba(126,172,255,.75); box-shadow: 0 0 0 3px rgba(79,140,255,.15); }
    .ctl-num input {
      width: 92px; background: transparent; border: 0; outline: none; color: var(--txt);
      font: inherit; font-size: 13px; padding: 7px 0 7px 9px; font-variant-numeric: tabular-nums;
    }
    .ctl-num input::placeholder { color: var(--dim2); }
    .ctl-num span { font-size: 11px; color: var(--dim2); flex: none; }
    .ctl-time {
      background: rgba(255,255,255,.05); border: 1px solid rgba(126,172,255,.28); color: var(--txt);
      border-radius: 9px; padding: 6px 8px; font: inherit; font-size: 12.5px; color-scheme: dark; outline: none;
    }
    .ctl-time:focus { border-color: rgba(126,172,255,.75); }
    .ctl-chips { display: flex; align-items: center; gap: 4px; flex-wrap: wrap; margin-bottom: 7px; }
    .ctl-chips > span { font-size: 11px; color: var(--dim2); flex: none; min-width: 44px; }
    .ctl-act { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; margin: 4px 0; }
    .ctl-act .btn, .ctl-act .btn-primary { display: inline-flex; align-items: center; gap: 4px; }
    .ctl-cur { font-size: 11.5px; color: var(--dim2); line-height: 1.5; }
    .ctl-note { font-size: 11.5px; line-height: 1.6; padding: 7px 10px; border-radius: 9px; margin-bottom: 8px; background: rgba(255,255,255,.035); border: 1px solid rgba(255,255,255,.07); color: var(--dim); }
    .ctl-note.warn { background: rgba(237,182,108,.09); border-color: rgba(237,182,108,.28); color: #f0d3a4; }
    .ctl-days { display: flex; gap: 5px; flex-wrap: wrap; margin-bottom: 8px; }
    .chip.day { min-width: 38px; padding: 5px 6px; text-align: center; }
    .ctl-sw { padding: 0; margin-bottom: 4px; flex: 1; }
    .qrow { display: flex; justify-content: space-between; gap: 8px; font-size: 11.5px; color: var(--dim); margin-top: 2px; }
    .qrow b { color: var(--txt); font-weight: 600; font-variant-numeric: tabular-nums; }
    .qbar { height: 6px; border-radius: 3px; background: rgba(255,255,255,.07); overflow: hidden; margin: 4px 0 8px; }
    .qbar b { display: block; height: 100%; border-radius: 3px; background: linear-gradient(90deg, #3a7bd5, #00d2ff); }
    .qbar.warn b { background: linear-gradient(90deg, #edb66c, #f87171); }
    .ctl-ft-note { font-size: 11px; color: var(--dim2); align-self: center; line-height: 1.5; }
    .btn:disabled, .btn-primary:disabled { opacity: .48; cursor: not-allowed; filter: none; }
    .btn-primary.danger { background: linear-gradient(135deg, #b93a3a, #ef5350); }
    .btn { display: inline-flex; align-items: center; gap: 4px; }
    .btn-primary { display: inline-flex; align-items: center; gap: 4px; }
    .dt-ctl-btn { display: inline-flex; align-items: center; gap: 4px; }
    .dt-ctl-btn svg { flex: none; }

    @media (max-width: 1150px) {
      .row-main { grid-template-columns: minmax(0, 1fr); }
      .kpis { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .rt-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
      .dt-kpis { grid-template-columns: repeat(3, minmax(0, 1fr)); }
      .net-grid { grid-template-columns: minmax(0, 1fr); }
    }
    @media (max-width: 900px) {
      .ctl-grid { grid-template-columns: minmax(0, 1fr); }
      .kt-spark { display: none; }
      .kpi-total { gap: 12px 18px; padding: 14px 18px; }
      .kt-split { min-width: 180px; }
    }
    @media (max-width: 760px) {
      .kt-val { font-size: 32px; }
      .kt-note { display: none; }
      .kt-split { min-width: 0; flex: 1 1 100%; margin-left: 0; }
    }
    @media (max-width: 760px) {
      .nt { padding: 16px 14px 14px; border-radius: 16px; }
      .nav { margin-bottom: 12px; padding: 5px; }
      .nav-tab { padding: 7px 10px; font-size: 12.5px; }
      .nav-live { display: none; }
      .rn-dlg { padding: 10px; }
      .rn-pop { max-height: calc(100vh - 20px); max-height: calc(100dvh - 20px); }
      .ctl-pop { width: 100%; padding: 14px 14px 12px; }
      .ctl-row .ctl-num { flex: 1 1 118px; }
      .ctl-row .ctl-num input { width: 100%; min-width: 0; }
      .ctl-ft-note { width: 100%; }
      .set-ft { flex-wrap: wrap; }
      .pol-acts { width: 100%; justify-content: flex-end; }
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
    @media (max-width: 560px) {
      .kpi-spark { display: none; }
      .kt-name { font-size: 14px; }
      .kt-val { font-size: 28px; }
      .kt-ic { width: 36px; height: 36px; border-radius: 11px; }
      .kpi-sub { margin-top: 8px; padding-right: 0; }
      .kpi-val { font-size: 24px; }
      .kpi-val > .kpi-num { font-size: 24px; }
      .kpi-top { font-size: 13px; gap: 7px; }
      .kpi-ic { width: 26px; height: 26px; }
      .hd-l { gap: 10px; }
      .logo { width: 40px; height: 40px; border-radius: 12px; }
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
