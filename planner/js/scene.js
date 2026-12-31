/* The valley at the top of Today. The sky follows the clock; each habit is a flower that opens when it is ticked,
   and the forest on the hills thickens as ticks add up over the year. */
const SKY = {
  dawn: ['#f2b8a0', '#f9dcc0', '#f7e8d0'], day: ['#a9cbd8', '#cfe2e0', '#f1ecd9'], gold: ['#a79bc0', '#e6aa9c', '#f6cfa4'], night: ['#1a1d3a', '#343158', '#6a4f6e'],
};
const phaseAt = h => h < 5 || h >= 20 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : 'gold';
const FLOWERS = [
  (o) => [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<ellipse cx="0" cy="-10" rx="4.4" ry="9" fill="#fffaf0" transform="rotate(${a})"/>`).join('') + '<circle r="5" fill="#eab14c"/>',
  () => [0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-8" r="8" fill="#d9593a" transform="rotate(${a})"/>`).join('') + '<circle r="4.5" fill="#43201b"/>',
  () => [[-1, -26], [4, -20], [-5, -15], [5, -9], [-4, -4], [2, 1]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="#7a78c0"/><circle cx="${x + 1.5}" cy="${y - 1.5}" r="2" fill="#a9a6df"/>`).join(''),
  () => '<path d="M-11-8Q-13-24-5-17Q0-28 5-17Q13-24 11-8Q8 5 0 5T-11-8Z" fill="#e7838a"/><path d="M-5-17Q0-28 5-17Q4-4 0 4Q-4-4-5-17Z" fill="#f2a9a8"/>',
  () => [0, 60, 120, 180, 240, 300].map(a => `<path d="M0 0Q-7-10 0-17Q7-10 0 0Z" fill="#e9a33b" transform="rotate(${a})"/>`).join('') + '<circle r="4" fill="#a45a1c"/>',
  () => '<circle r="12" fill="#c8607c"/><path d="M-8 1a8 8 0 0 1 14-6M-4 3a5 5 0 0 1 8-5M-9 5a11 11 0 0 0 17 1" stroke="#8c3551" stroke-width="2" fill="none" stroke-linecap="round"/>',
];
function flower(i, open, scale = 1) {
  const h = 34 + (i * 13) % 20;
  return `<g transform="scale(${scale})"><path d="M0 0Q${i % 2 ? 4 : -4}-${h / 2} 0-${h}" stroke="#40613f" stroke-width="2.6" fill="none"/><path d="M0-${h * .35}q${i % 2 ? 12 : -12}-10 ${i % 2 ? 15 : -15}-2q${i % 2 ? -7 : 7} 6 ${i % 2 ? -15 : 15} 2z" fill="#547a50"/>
  <g transform="translate(0-${h})" class="${open ? 'bloom' : ''}">${open ? FLOWERS[i % FLOWERS.length]() : '<path d="M-5 2Q-6-9 0-13Q6-9 5 2Z" fill="#6f8f62"/><path d="M-2-7Q0-14 2-7Z" fill="#e9b7a6"/>'}</g></g>`;
}
const pine = (x, y, s, c = '#3f5d4a') => `<g transform="translate(${x} ${y})scale(${s})"><path d="M-2 0h4v8h-4z" fill="#5b4132"/><path d="M0-44L12-22H7L16-6H9L18 2H-18L-9-6H-16L-7-22H-12Z" fill="${c}"/><path d="M0-44L12-22H7L16-6H9L18 2H0Z" fill="#000" opacity=".14"/></g>`;

function scene(hour, flowers, trees = 0, W = 1200) {
  const ph = phaseAt(hour), c = SKY[ph], night = ph === 'night', H = 330;
  const t = night ? ((hour + 4) % 24) / 9 : (hour - 5) / 15, small = W < 1000, sx = W * ((small ? .5 : .6) + .22 * clamp(t, 0, 1)), sy = small ? 172 : 178 - Math.sin(Math.PI * clamp(t, 0, 1)) * 100; // kept clear of the greeting
  const hill = x => 262 + Math.sin(x / W * 5.2 + .6) * 13 - Math.sin(x / W * 11) * 5;
  const pts = Array.from({ length: 31 }, (_, i) => `${(i * W / 30).toFixed(0)} ${hill(i * W / 30).toFixed(1)}`).join('L');
  const far = night ? '#3d3a62' : ph === 'gold' ? '#8f7f9f' : ph === 'dawn' ? '#c39a9b' : '#86a5b3', near = night ? '#2c2f52' : ph === 'gold' ? '#76688a' : ph === 'dawn' ? '#a57f88' : '#6b8f9d';
  const snow = night ? '#b9b8d6' : '#fff6ee', water = night ? '#3b3c69' : ph === 'gold' ? '#e2a99e' : ph === 'dawn' ? '#f0c3ab' : '#a8cbd0';
  const g1 = night ? '#33513f' : '#8faa73', g2 = night ? '#274334' : '#6d9162', g3 = night ? '#1c3329' : '#567c53';
  const peak = (x, y, w) => `<path d="M${x - w} 200L${x} ${y}L${x + w} 200Z" fill="${far}"/><path d="M${x} ${y}L${x + w} 200H${x + w * .2}Z" fill="#000" opacity=".08"/><path d="M${x} ${y}l${w * .24} ${(200 - y) * .24}l-${w * .1}-6l-${w * .1} 12l-${w * .1}-13l-${w * .16} 6Z" fill="${snow}" opacity=".9"/>`;
  const n = flowers.length;
  return `<svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
  <defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c[0]}"/><stop offset=".55" stop-color="${c[1]}"/><stop offset="1" stop-color="${c[2]}"/></linearGradient>
  <radialGradient id="glow"><stop offset="0" stop-color="${night ? '#e9e4ff' : '#fff0cf'}" stop-opacity=".75"/><stop offset="1" stop-color="${night ? '#e9e4ff' : '#fff0cf'}" stop-opacity="0"/></radialGradient>
  <linearGradient id="gr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${g2}"/><stop offset="1" stop-color="${g3}"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#sky)"/>
  ${night ? Array.from({ length: 46 }, (_, i) => `<circle cx="${(i * 197) % W}" cy="${(i * 53) % 150}" r="${.7 + (i % 3) * .5}" fill="#fff" opacity="${.35 + (i % 4) * .15}"/>`).join('') : ''}
  <circle cx="${sx}" cy="${sy}" r="95" fill="url(#glow)"/>${night ? `<path transform="translate(${sx} ${sy})" d="M8-20A22 22 0 1 0 20 10A17 17 0 0 1 8-20Z" fill="#f4efdd"/>` : `<circle cx="${sx}" cy="${sy}" r="28" fill="${ph === 'day' ? '#fbe3a2' : '#f6a35f'}"/>`}
  ${night ? '' : (small ? [[.86, 150, .6]] : [[.57, 92, .7], [.9, 118, .85]]).map(([x, y, s]) => `<g class="cloud" transform="translate(${W * x} ${y})scale(${s})" fill="#fffaf4" opacity=".8"><path d="M-46 10a13 13 0 0 1 8-23a21 21 0 0 1 39-5a16 16 0 0 1 28 10a10 10 0 0 1 4 18Z"/></g>`).join('')}
  ${peak(W * .12, 118, 190)}${peak(W * .88, 108, 210)}${peak(W * .3, 142, 170)}${peak(W * .69, 134, 180)}
  <path d="M0 200Q${W * .12} 168 ${W * .26} 188T${W * .55} 182T${W * .8} 186T${W} 174V216H0Z" fill="${near}"/>
  <rect y="204" width="${W}" height="60" fill="${water}"/><path d="M${sx - 34} 216h68M${sx - 22} 224h50M${sx - 40} 232h56" stroke="#fff6e6" stroke-width="2.5" opacity=".55" stroke-linecap="round"/>
  <path d="M0 236Q${W * .2} 214 ${W * .42} 236T${W * .78} 230T${W} 238V300H0Z" fill="${g1}"/>
  ${Array.from({ length: Math.min(trees, 90) }, (_, i) => { const u = (i * .618034 + .21) % 1, v = (i * .381966) % 1; return [W * (.13 + u * .66), 226 + v * 26, .34 + v * .34, i]; }).sort((a, b) => a[1] - b[1]).map(([x, y, k, i]) => pine(x.toFixed(0), y.toFixed(0), k.toFixed(2), i % 3 ? (night ? '#22402f' : '#4c7153') : (night ? '#1b3527' : '#3d6148'))).join('')}
  ${pine(W * .045, 240, .9)}${pine(W * .075, 244, 1.15, '#365241')}${pine(W * .11, 240, .8)}${pine(W * .955, 242, 1.1, '#365241')}${pine(W * .925, 238, .8)}
  <g transform="translate(${W * .82} 232)"><path d="M-20 0h40v-20h-40z" fill="${night ? '#5b4a50' : '#efe0c8'}"/><path d="M-25-19L0-37L25-19Z" fill="#7d3a35"/><path d="M-5 0v-12h10v12z" fill="#5b3a30"/><path d="M9-14h7v7H9z" fill="${night || ph === 'gold' ? '#ffd27a' : '#8fb0b8'}"/></g>
  <path d="M${pts}V${H}H0Z" fill="url(#gr)"/>
  ${Array.from({ length: Math.round(W / 16) }, (_, i) => { const x = (i * 131.7) % W, y = hill(x) + 10 + (i * 37) % 52; return i % 4 ? `<path d="M${x.toFixed(0)} ${y.toFixed(0)}q-1-6-4-8m4 8q0-7 1-10m-1 10q2-5 5-7" stroke="${night ? '#456a52' : '#3f6343'}" stroke-width="1.4" fill="none" opacity=".7"/>` : `<circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="1.9" fill="${['#fff4d6', '#f4b9a5', '#f1c65c'][i % 3]}" opacity=".9"/>`; }).join('')}
  ${flowers.map((o, i) => { const x = W * (n === 1 ? .5 : .13 + .7 * i / (n - 1)); return `<g transform="translate(${x.toFixed(0)} ${(hill(x) + 16 + (i % 3) * 7).toFixed(0)})"><title>${esc(o.title)}</title>${flower(i, o.open, n > 9 ? .85 : 1.08)}</g>`; }).join('')}
  </svg>`;
}


/* Contour lines behind every page title. */
function contours(seed) {
  let p = '';
  [[180 + seed * 90 % 500, 40, 11], [900 - seed * 70 % 400, 130, 13], [1330, 10 + seed * 13 % 60, 9]].forEach(([cx, cy, n], k) => {
    for (let r = 1; r <= n; r++) {
      const R = r * 19 + k * 5, q = seed + k * 2 + r * .09; let d = '';
      for (let i = 0; i <= 40; i++) { const a = i / 40 * Math.PI * 2, z = R * (1 + .17 * Math.sin(3 * a + q) + .09 * Math.sin(5 * a - q * 2)); d += `${i ? 'L' : 'M'}${(cx + z * 1.5 * Math.cos(a)).toFixed(0)} ${(cy + z * Math.sin(a)).toFixed(0)}`; }
      p += `<path d="${d}Z"${r % 5 ? '' : ' stroke-width="1.8"'}/>`;
    }
  });
  return `<svg class="topo" viewBox="0 0 1400 170" preserveAspectRatio="xMidYMid slice" fill="none" stroke="currentColor" aria-hidden="true">${p}</svg>`;
}

/* A goal drawn as a trail: the climb, a waypoint per step, you, and the summit. */
function trail(g, m) {
  const W = 560, H = 132, st = g.steps || [], n = Math.max(st.length, 1), sd = [...g.title].reduce((a, c) => a + c.charCodeAt(0), 0);
  const y = u => 112 - 78 * Math.pow(u, 1.15) + Math.sin(u * 9 + sd) * 7 * (1 - u) + Math.sin(u * 17 + sd * 2) * 4 * (1 - u), x = u => 18 + u * (W - 62);
  const line = (a, b) => { let d = ''; for (let i = 0; i <= 40; i++) { const u = a + (b - a) * i / 40; d += `${i ? 'L' : 'M'}${x(u).toFixed(1)} ${y(u).toFixed(1)}`; } return d; };
  const p = m.p / 100, sorted = [...st].sort((a, b) => (b.done - a.done) || (a.date || '9').localeCompare(b.date || '9'));
  const pt = (u, s) => `<circle cx="${x(u)}" cy="${y(u)}" r="5.5" class="wp ${s.done ? 'on' : ''}"><title>${esc(s.title)}${s.date ? ', ' + dShort(s.date) : ''}</title></circle>`;
  const back = `M0 ${H}V92Q70 40 130 78T270 52T400 44T${W} 20V${H}Z`;
  return `<svg class="trail" viewBox="0 0 ${W} ${H}" role="img" aria-label="${m.p}% of the way up"><path class="t-back" d="${back}"/><path class="t-hill" d="${line(0, 1)}L${W} ${y(1) + 14}V${H}H0V${y(0)}Z"/>
  <path class="t-todo" d="${line(0, 1)}"/>${p > 0 ? `<path class="t-done" d="${line(0, p)}"/>` : ''}
  ${m.pace > 2 && m.p < 100 ? `<g class="t-pace" transform="translate(${x(m.pace / 100)} ${y(m.pace / 100)})"><title>An even pace would be here today</title><path d="M0 0v-15"/><path d="M-4-15h8l-4 5z"/></g>` : ''}
  ${sorted.map((s, i) => pt((i + 1) / n, s)).join('')}
  <g class="t-flag" transform="translate(${x(1)} ${y(1) - 5})"><path d="M0 0v-25" /><path class="f" d="M0-25l17 5.5-17 6z"/></g>
  <g class="t-you" transform="translate(${x(p)} ${y(p) - 7})"><circle cy="-17" r="4.2"/><path d="M0-12.500q-4.5 1-4 8l4 0 4 0q.5-7-4-8z"/><path d="M-3-11q-5 0-5 5h4z"/><path d="M-2-5l-2 9M2-5l3 9M3-9l5 3v10" fill="none"/></g></svg>`;
}

/* Weather for how the day felt, 1 to 5. */
const WX = [
  '<path d="M9 19a6 6 0 1 1 1.5-11.800A8 8 0 0 1 25 10a5 5 0 0 1 0 9z"/><path d="M17 17l-4 7h4l-2 6 7-9h-4l2-4z" class="hot"/>',
  '<path d="M9 19a6 6 0 1 1 1.5-11.800A8 8 0 0 1 25 10a5 5 0 0 1 0 9z"/><path d="M11 23l-2 5M17 23l-2 5M23 23l-2 5" fill="none"/>',
  '<path d="M9 23a6 6 0 1 1 1.5-11.800A8 8 0 0 1 25 14a5 5 0 0 1 0 9z"/>',
  '<circle cx="21" cy="11" r="6" class="hot"/><path d="M8 25a5.5 5.5 0 1 1 1.5-10.800A7 7 0 0 1 22 17a4 4 0 0 1 0 8z"/>',
  '<circle cx="16" cy="16" r="6.5" class="hot"/><path d="M16 3v4M16 25v4M3 16h4M25 16h4M7 7l2.5 2.500M22.5 22.500L25 25M7 25l2.5-2.500M22.5 9.500L25 7" fill="none"/>',
];
const wx = (m, s = 32) => `<svg class="wx" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">${WX[m - 1]}</svg>`;

/* Pressed leaves for the gratitude pages. */
const LEAVES = [
  'M0-34C16-22 18 2 0 22C-18 2-16-22 0-34Z', 'M0-32C8-30 6-22 14-22C12-14 20-10 14-4C16 4 8 6 8 14L0 22L-8 14C-8 6-16 4-14-4C-20-10-12-14-14-22C-6-22-8-30 0-32Z',
  'M0-26C20-34 28-8 0 22C-28-8-20-34 0-26Z', 'M0-36C9-18 9 6 0 22C-9 6-9-18 0-36Z', 'M0-34L6-20L18-24L13-10L24-4L11 3L13 14L0 11L-13 14L-11 3L-24-4L-13-10L-18-24L-6-20Z',
];
function leaf(seed) {
  const k = seed % LEAVES.length, c = ['#7d9a5b', '#c98a2e', '#a9552f', '#5d8a72', '#b8a045', '#8a6a3a'][seed % 6];
  return `<svg class="leaf" viewBox="-28 -40 56 80" aria-hidden="true"><g transform="rotate(${seed % 23 - 11})"><path d="${LEAVES[k]}" fill="${c}"/><path d="M0-28V34M0-14l9-7M0-14l-9-7M0-2l10-7M0-2l-10-7M0 9l7-5M0 9l-7-5" stroke="#fbf7ea" stroke-opacity=".6" stroke-width="1.3" fill="none"/><path d="M0 6v30" stroke="${c}" stroke-width="2.5"/></g></svg>`;
}
