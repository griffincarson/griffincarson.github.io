/* Small helpers: DOM, escaping, dates, text parsing, icons. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (n, a, b) => Math.min(b, Math.max(a, n));
const sum = a => a.reduce((x, y) => x + (+y || 0), 0);
const avg = a => a.length ? sum(a) / a.length : 0;
const plural = (n, one, many = one + 's') => `${n.toLocaleString('en-US')} ${n === 1 ? one : many}`;
const safeUrl = u => /^https?:\/\//i.test(u || '') ? u : '';

/* Dates are always local "YYYY-MM-DD" strings, never UTC. */
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d || 1); };
const today = () => iso(new Date());
const addDays = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (ym, n) => { const d = pd(ym + '-01'); d.setMonth(d.getMonth() + n); return iso(d).slice(0, 7); };
const diffDays = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const dow = s => (pd(s).getDay() + 6) % 7;            // Monday = 0
const monday = s => addDays(s, -dow(s));
const monthEnd = ym => addDays(addMonths(ym, 1) + '-01', -1);
const F = (s, o) => pd(s).toLocaleDateString('en-US', o);
const WD = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const dShort = s => s ? F(s, { month: 'short', day: 'numeric' }) + (s.slice(0, 4) !== today().slice(0, 4) && Math.abs(diffDays(today(), s)) > 200 ? `, ${s.slice(0, 4)}` : '') : '';
const dLong = s => F(s, { weekday: 'long', month: 'long', day: 'numeric' });
const rel = s => { const n = diffDays(today(), s); return n === 0 ? 'today' : n === 1 ? 'tomorrow' : n === -1 ? 'yesterday' : n > 0 ? `in ${n} days` : `${-n} days ago`; };
const fmtT = t => { if (!t) return ''; let [h, m] = t.split(':').map(Number); const p = h < 12 ? 'am' : 'pm'; h = h % 12 || 12; return `${h}${m ? ':' + String(m).padStart(2, '0') : ''} ${p}`; };
const fmtMin = m => m < 60 ? `${Math.round(m)} min` : `${+(m / 60).toFixed(1)} h`;
const money = n => (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('en-US', { maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0 });

/* "9:30 dentist", "call mom tomorrow at 3pm", "submit report friday" */
function parseEntry(raw, base, withDay) {
  let s = ' ' + raw.trim() + ' ', time = '', date = base;
  const setT = (h, m, ap) => {
    h = +h; m = +(m || 0);
    if (ap) { if (h < 1 || h > 12) return false; h = h % 12 + (/p/i.test(ap) ? 12 : 0); }
    if (h > 23 || m > 59) return false;
    time = `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`; return true;
  };
  let m = s.match(/\s(?:at\s+)?(\d{1,2}):(\d{2})\s*(am|pm)?\s/i) || null, t = m && [m[1], m[2], m[3]];
  if (!m) { m = s.match(/\s(?:at\s+)?(\d{1,2})\s*(am|pm)\s/i); t = m && [m[1], 0, m[2]]; }
  if (m && setT(...t)) s = s.replace(m[0], ' ');
  if (withDay) {
    const cut = re => { const k = s.match(re); if (k) s = s.replace(k[0], ' '); return k; };
    let k;
    if (cut(/\s(?:on\s+)?today\s/i)) date = today();
    else if (cut(/\s(?:on\s+)?tomorrow\s/i)) date = addDays(today(), 1);
    else if ((k = cut(/\s(?:on\s+)?(jan|feb|mar|apr|may|jun|jul|aug|sep|sept|oct|nov|dec)[a-z]*\.?\s+(\d{1,2})(?:st|nd|rd|th)?\s/i))) {
      const mo = MN.findIndex(x => x.toLowerCase().startsWith(k[1].toLowerCase().slice(0, 3)));
      const now = new Date(); let d = new Date(now.getFullYear(), mo, +k[2]);
      if (iso(d) < today()) d = new Date(now.getFullYear() + 1, mo, +k[2]);
      date = iso(d);
    } else if ((k = cut(/\s(?:on\s+|next\s+)?(monday|tuesday|wednesday|thursday|friday|saturday|sunday)\s/i) || cut(/\s(?:on\s+)?(mon|tue|wed|thu|fri|sat|sun)\s$/i))) {
      const i = WD.findIndex(x => x.toLowerCase().startsWith(k[1].toLowerCase().slice(0, 3)));
      date = addDays(today(), ((i - dow(today()) + 7) % 7) || 7);
    }
  }
  const title = s.replace(/\s+/g, ' ').trim() || raw.trim();
  return { title: title[0] ? title[0].toUpperCase() + title.slice(1) : '', time, date };
}

/* 8 by 8 icons, one character per pixel. */
const ICONS = {
  plus: '...##... ...##... ...##... ######## ######## ...##... ...##... ...##...',
  minus: '........ ........ ........ ######## ######## ........ ........ ........',
  left: '.....##. ....##.. ...##... ..##.... ..##.... ...##... ....##.. .....##.',
  right: '.##..... ..##.... ...##... ....##.. ....##.. ...##... ..##.... .##.....',
  check: '........ .......# ......## #....##. ##..##.. .####... ..##.... ........',
  x: '##....## .##..##. ..####.. ...##... ...##... ..####.. .##..##. ##....##',
  pen: '.....##. ....#### ...##.## ..##.##. .##.##.. ##.##... ####.... ###.....',
  search: '.####... ##..##.. #....#.. #....#.. ##..##.. .#####.. .....##. ......##',
  play: '.##..... .####... .######. .####### .####### .######. .####... .##.....',
  pause: '.##..##. .##..##. .##..##. .##..##. .##..##. .##..##. .##..##. .##..##.',
  moon: '..####.. .###.... ###..... ###..... ###....# .###..## ..#####. ...###..',
  sun: '...##... .#....#. ...##... #.####.# #.####.# ...##... .#....#. ...##...',
  up: '...##### ....#### ......## #....### ##..##.# .####... ..##.... ........',
  down: '........ ..##.... .####... ##..##.# #....### ......## ....#### ...#####',
  flag: '.#...... .#####.. .######. .####### .######. .#####.. .#...... .#......',
  repeat: '..####.# .#....## #....### #....... .......# ###....# ##....#. #.####..',
};
const ic = (n, s = 16) => `<svg class="ic" width="${s > 18 ? 24 : 16}" height="${s > 18 ? 24 : 16}" viewBox="0 0 8 8" shape-rendering="crispEdges" fill="currentColor" aria-hidden="true"><path d="${ICONS[n].split(' ').map((r, y) => [...r].map((c, x) => c === '#' ? `M${x} ${y}h1v1h-1z` : '').join('')).join('')}"/></svg>`;

/* data-a = action name, the rest become data-* arguments. */
const attrs = o => Object.entries(o || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const btn = (label, a, cls = '', data) => `<button type="button" class="btn ${cls}" data-a="${a}"${attrs(data)}>${label}</button>`;
const icb = (icon, label, a, data, cls = '') => `<button type="button" class="icb ${cls}" data-a="${a}"${attrs(data)} aria-label="${esc(label)}" title="${esc(label)}">${ic(icon)}</button>`;
const bar = (p, mark) => `<span class="bar"><i style="width:${clamp(p, 0, 100)}%"></i>${mark != null ? `<b style="left:${clamp(mark, 0, 100)}%" title="Where an even pace would be today"></b>` : ''}</span>`;
