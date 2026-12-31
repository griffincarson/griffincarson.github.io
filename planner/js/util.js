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

const ICONS = {
  plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', left: 'M14 6l-6 6 6 6', right: 'M10 6l6 6-6 6', check: 'M5 12.5l4.5 4.5L19 7.5',
  pen: 'M4 20l4-1L19 8l-3-3L5 16zM14 7l3 3', x: 'M6 6l12 12M18 6L6 18', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  play: 'M8 5l11 7-11 7z', pause: 'M8 5v14M16 5v14', reset: 'M4 11a8 8 0 1 1 2 6M4 5v6h6',
  moon: 'M19 14.5A8 8 0 0 1 9.5 5 8 8 0 1 0 19 14.5z', sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6L7 7M17 17l1.4 1.400M5.6 18.4L7 17M17 7l1.4-1.4',
  up: 'M4 16l5-5 4 4 7-8M15 7h5v5', down: 'M4 8l5 5 4-4 7 8M15 17h5v-5', flag: 'M6 21V4h11l-2 4 2 4H6', repeat: 'M4 12a7 7 0 0 1 12-5l3 3M19 5v5h-5M20 13a7 7 0 0 1-12 5l-3-3M5 19v-5h5',
};
const ic = (n, s = 18) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

/* data-a = action name, the rest become data-* arguments. */
const attrs = o => Object.entries(o || {}).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('');
const btn = (label, a, cls = '', data) => `<button type="button" class="btn ${cls}" data-a="${a}"${attrs(data)}>${label}</button>`;
const icb = (icon, label, a, data, cls = '') => `<button type="button" class="icb ${cls}" data-a="${a}"${attrs(data)} aria-label="${esc(label)}" title="${esc(label)}">${ic(icon)}</button>`;
const bar = (p, mark) => `<span class="bar"><i style="width:${clamp(p, 0, 100)}%"></i>${mark != null ? `<b style="left:${clamp(mark, 0, 100)}%" title="Where an even pace would be today"></b>` : ''}</span>`;
