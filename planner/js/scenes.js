/* The places. Each function paints one scene into a Pix buffer; `move` names what drifts over it. */
const SKYC = {
  dawn: ['#6fa8ec', '#ffb3a8', '#ffe3a0'], day: ['#2f9df0', '#6cc8f8', '#d2f3fb'], gold: ['#5a6fd0', '#ff8f8a', '#ffd27a'], night: ['#101a4a', '#26358a', '#5a4fb0'],
};
const phaseAt = h => h < 5 || h >= 20 ? 'night' : h < 9 ? 'dawn' : h < 16 ? 'day' : 'gold';
const wave = (a, b, c = 0) => x => Math.sin(x / a + c) * b + Math.sin(x / a * 2.3 + c * 2) * b * .4;
const treeline = (p, y, pal, s = 9, step = 7) => { for (const pass of [0, 1]) for (let x = -4 + pass * step * .5; x < p.w + 8; x += step * (.9 + p.r() * .6)) p.clump(x, y - s * (pass ? .3 : .6) + p.r() * 3, s * (.7 + p.r() * .4), s * (.6 + p.r() * .5), pal, { size: s > 9 ? 2.2 : 1.5, rough: .26 }); };
/* Dark leaves and a trunk framing one side, as if you are standing under a big tree. */
const frame = (p, side, pal = LEAF.green, w = 1, bark = BARK) => {
  const X = side > 0 ? p.w : 0, d = -side, q = Math.min(1, p.w / 260) * w;
  const H = Math.min(p.h, 130); p.trunk(X + d * 9 * q, -4, p.h, 15 * q, bark, d * 5); p.line(X + d * 10 * q, H * .34, X + d * 34 * q, H * .1, bark[1], 3); p.line(X + d * 10 * q, H * .33, X + d * 34 * q, H * .09, bark[2], 1);
  for (const [x, y, rx, ry] of [[2, 4, 24, 13], [22, 0, 20, 11], [40, 0, 17, 8], [6, 20, 11, 7], [32, 10, 12, 6]]) p.clump(X + d * x * q, y, rx * q, ry, pal, { size: 2 });
};
const FLOWERC = ['#ff5a9e', '#ffffff', '#ffd23e', '#ff6f59', '#8a74f5', '#5cc8fa'];

const SCENES = {
  /* A flower meadow by a creek. The sky follows the clock, habits bloom in front, the forest grows behind. */
  today(p, { hour = 10, flowers = [], trees = 0 }) {
    const { w, h } = p, ph = phaseAt(hour), night = ph === 'night', dim = night ? pal => pal.map(c => mix(c, '#101a4a', .5)) : pal => pal, g = Math.round(h * .56);
    p.sky(SKYC[ph], 0, g);
    if (night) for (let i = 0; i < w / 4; i++) p.set(p.r() * w, p.r() * g * .8, p.r() > .7 ? '#ffffff' : '#9fb4f5');
    const t = clamp(night ? ((hour + 4) % 24) / 9 : (hour - 5) / 15, 0, 1), small = w < 200, sx = w * (small ? .74 : .6 + .2 * t), sy = h * (small ? .2 : .3 - Math.sin(Math.PI * t) * .14);
    for (let r = 17; r > 8; r -= 3) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r) p.blend(sx + x, sy + y, night ? '#c9c4ff' : '#fff3b0', .13);
    p.disc(sx, sy, night ? 6 : 8, night ? '#f7f3da' : ph === 'day' ? '#ffe574' : '#ffb437'); if (night) p.disc(sx + 3, sy - 2, 5, '#2a3a92'); else p.disc(sx - 1, sy - 1, 6, ph === 'day' ? '#fff6b8' : '#ffd23e');
    const cp = night ? ['#26358a', '#33449a', '#4457b0', '#5a6cc4'] : ph === 'day' ? undefined : ['#f09aa6', '#ffc0b0', '#ffe0c4', '#fff4e0'];
    p.cloud(w * .9, h * .2, small ? 8 : 13, cp); if (!small) { p.cloud(w * .52, h * .12, 8, cp); p.cloud(w * .3, h * .36, 11, cp); }
    p.range(g, h * .34, w / 3.4, dim(['#4a62b0', '#6f8fd6', '#9db8ee']), { snow: .34, off: 20 }); p.range(g, h * .16, w / 6, dim(['#2d6f8f', '#3f93a5', '#63b9b5']), { off: 9 });
    treeline(p, g + 2, dim(LEAF.blue), 6, 6);
    const wt = x => g + 1, wb = x => g + h * .1 + wave(30, 1.6)(x); p.water(wt, wb, night ? '#24409a' : '#39b4e6', .5);
    const m = x => g + h * .09 + wave(46, 2.2, 1)(x); p.meadow(m, dim(['#1c7a45', '#33a147', '#5cc445', '#8fdc4a', '#c5ee5c']), night ? ['#c9c4ff'] : FLOWERC, .9);
    const kinds = [LEAF.green, LEAF.lime, LEAF.deep, LEAF.pink, LEAF.green, LEAF.gold], list = Array.from({ length: Math.min(trees, 70) }, (_, i) => [(i * .618034 + .3) % 1, (i * .381966) % 1, i]).sort((a, b) => a[1] - b[1]);
    for (const [u, v, i] of list) { const x = w * (.04 + u * .92), y = m(x) + 2 + v * h * .1, s = 5 + v * 5; i % 3 === 1 ? p.pine(x, y, s * 2, dim(LEAF.deep)) : p.tree(x, y, s, dim(kinds[i % 6])); }
    const cb = x => h * .8 + wave(38, 3, 2)(x), ct = x => cb(x) - 5 - wave(23, 1.4)(x); p.water(ct, cb, night ? '#24409a' : '#2fb5e0', .5, '#ffffff', h * .72);
    p.meadow(x => cb(x), dim(['#11613a', '#1f8a43', '#3fae46', '#79d049']), night ? ['#c9c4ff'] : FLOWERC, .8);
    if (!small) { frame(p, -1, dim(LEAF.green), .85, dim(BARK)); frame(p, 1, dim(LEAF.lime), 1, dim(BARK)); }
    const n = flowers.length, a = small ? .08 : .13, b = small ? .92 : .85; flowers.forEach((o, i) => drawFlower(p, i, o, w * (n === 1 ? .5 : a + (b - a) * i / (n - 1)), h - 3 - (i % 3) * 3, 14 + (i * 5) % 7));
    return { move: night ? 'fireflies' : 'butterflies' };
  },
  /* A turquoise wave rolling onto a palm beach. */
  week(p) {
    const { w, h } = p, g = Math.round(h * .5); p.sky(SKYC.day, 0, g); p.cloud(w * .66, h * .3, h * .2); p.cloud(w * .5, h * .42, h * .12); p.cloud(w * .8, h * .42, h * .13); p.cloud(w * .97, h * .3, h * .1);
    const sea = ['#0b6f8f', '#1290a4', '#1fb0b4', '#4fd0c6', '#9beadb'];
    for (let y = g; y < h; y++) for (let x = 0; x < w; x++) p.set(x, y, sea[clamp(Math.floor((y - g) / (h - g) * 3 + noise(x / 13, y / 1.6) * 2.4), 0, 4)]);
    const cx = w * .74, wd = Math.min(w * .3, 100), top = x => { const u = (x - cx) / wd; return h * .88 - h * .5 * Math.exp(-u * u * 2.6) - noise(x / 5, 3) * 2; };
    for (let x = Math.floor(cx - wd * 1.2); x < cx + wd * 1.4; x++) { const t = top(x); for (let y = Math.round(t); y < h * .95; y++) { const d = (y - t) / (h * .95 - t), s = Math.sin((x - cx) * .16 + d * d * 9) + noise(x / 4, y / 3) * 1.1 - .5; p.set(x, y, sea[clamp(Math.floor(2.1 + s * 1.3 + (1 - d) * 1.2), 0, 4)]); } for (let k = 0; k < 3 + noise(x / 3, 8) * 4; k++) p.set(x, t + k - 1, k < 3 ? '#ffffff' : '#c9f6ef'); }
    const foam = ['#4fd0c6', '#9beadb', '#d6faf2', '#ffffff', '#ffffff']; for (let i = 0; i < 11; i++) { const u = i / 10; p.clump(cx - wd * (.12 + u * .95), h * (.52 + u * .3), 8 - u * 2, 6 + (1 - u) * 6, foam, { size: 1.5 }); }
    for (let i = 0; i < 40; i++) p.set(cx - wd * .4 + (p.r() - .5) * wd * 1.5, h * .34 + p.r() * h * .2, '#ffffff');
    const sand = x => h * (.6 + .42 * (x / (w * .46)) ** 2) + wave(9, 1)(x); p.land(sand, (x, y, d) => d < 2 ? '#fff6dc' : ['#c98f52', '#e5b56e', '#f6d592', '#ffe9b5'][clamp(Math.floor(noise(x / 8, y / 2.4) * 3 + (d < 9 ? 1 : .3)), 0, 3)]);
    treeline({ ...p, w: w * .2, r: p.r, clump: p.clump.bind(p) }, h * .62, LEAF.green, 11, 6); const q = Math.min(1.15, h / 80);
    p.palm(w * .06, h * .68, h * .46, 12, q); p.palm(w * .17, h * .7, h * .36, 14, q * .85); if (w > 200) p.palm(w * .3, h * .76, h * .26, -8, q * .6);
    return { move: 'gulls' };
  },
  /* A still pond under cherry blossom. */
  month(p) {
    const { w, h } = p, g = Math.round(h * .5); p.sky(['#3fa4ee', '#8ad4f7', '#dff6fb'], 0, g); p.cloud(w * .5, h * .18, 11);
    treeline(p, g - 6, LEAF.blue, 17, 9); treeline(p, g, ['#16405a', '#1b5f5f', '#2c8a62', '#57b04f', '#9bd651'], 9, 9);
    for (const u of [.4, .47, .55]) { const x = w * u; p.trunk(x, g - 24, g + 3, 3, ['#8a7a86', '#d9d3cf', '#ffffff']); p.clump(x, g - 27, 12, 11, LEAF.lime); p.clump(x + 6, g - 18, 7, 6, LEAF.lime, { size: 1.5 }); }
    p.meadow(x => g + 1 + wave(30, 1)(x), ['#c98f52', '#5fae3f', '#8fd146', '#c9ec5a'], ['#ff9dc4', '#ff5a9e'], .6, Math.round(h * .66));
    const t = x => h * .62 + ((x - w * .56) / (w * .5)) ** 2 * h * .2 + wave(12, .8)(x), b = x => h * 1.02 - Math.max(0, Math.abs(x - w * .56) / (w * .5) - .4) * h * .16;
    p.meadow(x => h * .6, LEAF.green.slice(1), ['#ff9dc4', '#ff5a9e'], 1); p.water(t, () => h, '#1b7fc4', .36, '#d8f4ff', h * .6);
    p.land(x => x < w * .3 || x > w * .84 ? b(x) - 2 : h + 5, (x, y) => LEAF.green[Math.floor(noise(x / 3, y / 2) * 3.9)]);
    p.rock(w * .43, h * .63, 9, 5); p.rock(w * .7, h * .62, 7, 4); p.rock(w * .74, h * .64, 5, 3);
    p.trunk(w * .9, h * .1, h * .72, 15, BARK, -9); p.line(w * .88, h * .36, w * .72, h * .16, '#6a3a30', 3);
    for (const [x, y, rx, ry] of [[.93, .08, 34, 17], [.8, .06, 24, 12], [.7, .13, 16, 8], [.99, .34, 16, 10], [.79, .3, 11, 6]]) p.clump(w * x, h * y, rx, ry, LEAF.pink);
    p.clump(w * .02, h * .05, 26, 13, ['#4a1650', '#8a2b78', '#c94a94', '#f07db0', '#ffb8d6']); p.clump(w * .02, h * .5, 20, 15, LEAF.pink); p.clump(w * .13, h * .56, 12, 8, ['#8a2b78', '#d9417f', '#ff7a6e', '#ffb0a0']);
    for (let i = 0; i < w / 5; i++) { const x = p.r() * w, y = h * .68 + p.r() * h * .3; p.blend(x, y, '#ff9dc4', .9); p.blend(x + 1, y, '#ff6fa8', .8); }
    return { move: 'petals' };
  },
  /* One valley, four seasons, left to right: the year at a glance. */
  year(p) {
    const { w, h } = p, g = Math.round(h * .58), S4 = [['#7fb8ea', '#d5ecfa'], ['#4fb4f2', '#d9f5e8'], ['#2f9df0', '#c4f0ff'], ['#f08a5a', '#ffe0a0']];
    for (let x = 0; x < w; x++) { const u = x / w * 4 - .5, i = clamp(Math.floor(u), 0, 2), t = clamp((u - i - .5) * 1.25 + .5, 0, 1), a = mix(S4[i][0], S4[i + 1][0], t), b = mix(S4[i][1], S4[i + 1][1], t); for (let y = 0; y < g; y++) p.set(x, y, mix(a, b, Math.floor(y / g * 12 + dith(x, y)) / 12)); }
    p.cloud(w * .4, h * .2, 9); p.cloud(w * .63, h * .16, 12); p.disc(w * .72, h * .2, 7, '#ffe574'); p.disc(w * .72 - 1, h * .2 - 1, 5, '#fff6b8');
    p.range(g, h * .44, w / 4.6, ['#4a62b0', '#7292d8', '#a5bff0'], { snow: .4, off: 14 });
    const G = [['#8fb6de', '#bcd9f2', '#e6f3fd', '#ffffff'], ['#1f8a43', '#4fbb47', '#93de50', '#cbf06a'], ['#0f7a4a', '#22a04a', '#54c43f', '#a5e043'], ['#9a4a1e', '#d9782a', '#f5a836', '#ffd667']], T = [null, LEAF.pink, LEAF.green, LEAF.gold], line = x => h * .66 + wave(34, 3)(x), q = (x, y) => clamp(Math.floor(x / w * 4 + (noise(x / 6, y / 4) - .5) * .5), 0, 3);
    treeline(p, g + 5, LEAF.blue, 7, 6);
    p.land(line, (x, y, d) => G[q(x, y)][clamp(Math.floor((.85 - d / 70 + (noise(x / 9, y / 3) - .5) * .9) * 4), 0, 3)]);
    for (let i = 0; i < w / 7; i++) { const u = (i + p.r()) / (w / 7), x = u * w, k = q(x, 0), y = line(x) + 2 + p.r() * h * .16, s = 6 + p.r() * 6; if (k === 0) p.pine(x, y, s * 2.1, ['#1d4d70', '#2f7593', '#d9ecf8', '#ffffff']); else if (p.r() > .24) p.tree(x, y, s, T[k]); else p.pine(x, y, s * 2, LEAF.deep); }
    const c = x => h * .9 + wave(28, 2)(x); p.water(c, x => c(x) + 7, '#3fa9e8', .55, '#ffffff', h * .84);
    for (let i = 0; i < w / 3; i++) { const x = p.r() * w, k = q(x, 0), y = h * .82 + p.r() * h * .18; if (k) p.set(x, y, [0, '#ff9dc4', '#ffffff', '#d9413c'][k]); }
    return { move: 'birds' };
  },
  /* The climb: a switchback trail to a flag on the summit. */
  goals(p) {
    const { w, h } = p; p.sky(['#3f8ff0', '#86cdfa', '#ffe9c4'], 0, h); p.cloud(w * .5, h * .24, 11); p.cloud(w * .93, h * .3, 13);
    p.range(h * .74, h * .4, w / 5, ['#5a78c8', '#86a8ea', '#b5d0fa'], { snow: .3, off: 33 }); p.land(x => h * .73 + wave(26, 2)(x), (x, y) => LEAF.blue[1 + Math.floor(noise(x / 7, y / 3) * 3.4)]);
    const cx = w * .73, pk = h * .19, base = h * .86, half = Math.min(w * .32, 105), top = x => pk + Math.abs(x - cx) ** 1.08 / half * (base - pk) * .74 + (noise(x / 4, 2) - .5) * 4;
    for (let x = Math.floor(cx - half * 1.35); x < cx + half * 1.35; x++) for (let y = Math.round(top(x)); y < base + 6; y++) { const d = y - pk, lit = x - cx - (noise(x / 6, y / 5) - .5) * 14 < d * .16, n = noise(x / 3.4, y / 3.2); let c = lit ? ['#8a6a7a', '#c08a78', '#eab58c'][n > .62 ? 2 : n > .3 ? 1 : 0] : ['#5a4a72', '#6f5a82', '#8a6a8a'][n > .62 ? 2 : n > .3 ? 1 : 0]; if (d < h * .2 + n * 9) c = lit ? '#ffffff' : '#bcd4f2'; else if (d > h * .47 + n * 14) c = (lit ? LEAF.lime : LEAF.green)[1 + Math.floor(n * 3)]; p.set(x, y, c); }
    p.meadow(x => base + wave(30, 2)(x), LEAF.green.slice(1), FLOWERC);
    let px = cx - half * .55, py = base + 5, dir = 1, len = half * .92; for (let i = 0; i < 7; i++) { const nx = px + dir * len, ny = py - (base - pk) / 7.2; p.line(px, py + 1, nx, ny + 1, '#8a5a3c', 2); p.line(px, py, nx, ny, '#ffe9b5', 2); px = nx; py = ny; dir *= -1; len *= .74; }
    p.line(cx, pk - 11, cx, pk + 1, '#3a1f2b'); p.sprite(['rrrr....', 'rRrrrr..', 'rrrrrrrr', 'rrrrrr..', 'rrr.....'], { r: '#ff3b3b', R: '#ff9a8a' }, cx + 1, pk - 11);
    for (let i = 0; i < w / 9; i++) { const x = p.r() * w, y = base + p.r() * 6; if (Math.abs(x - cx) > half * .5) p.pine(x, y, 11 + p.r() * 13, i % 3 ? LEAF.deep : LEAF.green); }
    if (w > 200) frame(p, -1, LEAF.lime, .8); return { move: 'birds' };
  },
  /* A kitchen garden with a greenhouse. */
  habits(p) {
    const { w, h } = p, g = Math.round(h * .5); p.sky(SKYC.day, 0, g); p.cloud(w * .52, h * .2, 11); p.cloud(w * .88, h * .16, 9); treeline(p, g - 3, LEAF.blue, 14, 13); treeline(p, g + 2, LEAF.green, 10, 11);
    p.meadow(x => g + 3, LEAF.lime.slice(1), FLOWERC, .5);
    const x0 = w * .72, y0 = h * .28; for (let y = 0; y < h * .34; y++) for (let x = 0; x < 44; x++) { const roof = Math.max(0, 12 - Math.abs(x - 22) * .55); if (y < 12 - roof) continue; const fr = x % 11 === 0 || x === 43 || y % 10 === 0 || Math.abs(y - (12 - roof)) < 1.3; p.set(x0 + x, y0 + y, fr ? '#ffffff' : mix(p.get(x0 + x, y0 + y), (x + y) % 17 < 4 ? '#ffffff' : '#8fe3e8', .55)); } for (let i = 0; i < 7; i++) p.clump(x0 + 5 + i * 6, y0 + h * .3, 4, 5, i % 2 ? LEAF.pink : LEAF.green, { size: 1.2 }); p.rect(x0 + 18, y0 + h * .16, 8, h * .18, '#c96a3a'); p.rect(x0 + 19, y0 + h * .16 + 1, 6, h * .18 - 2, '#ff9a5a');
    for (let x = 0; x < w; x += 6) { p.rect(x, g + 1, 3, 9, '#ffffff'); p.set(x + 1, g, '#ffffff'); p.rect(x + 2, g + 2, 1, 8, '#b9d3ee'); } p.rect(0, g + 4, x0 - 3, 1, '#ffffff'); p.rect(x0 + 47, g + 4, w, 1, '#ffffff');
    for (let r = 0; r < 4; r++) { const y = h * (.68 + r * .1), s = 1 + r * .22; for (let x = 0; x < w; x++) for (let k = 0; k < 4 * s; k++) p.set(x, y + k, ['#5a2f2a', '#7d4433', '#a5613c'][Math.floor(noise(x / 3, y + k) * 3)]); for (let x = (r * 5) % 9; x < w; x += 9 * s) { const c = [['#ff3b5c', '#ff8fa8'], ['#ffb01f', '#ffe574'], ['#ffffff', '#ffd6e8'], ['#8a5cf5', '#c6b0ff']][r]; p.rect(x, y - 4 * s, 1, 5 * s, '#1f8a43'); p.set(x - 1, y - 1, '#63bf3f'); p.set(x + 1, y - 2, '#63bf3f'); p.disc(x, y - 5 * s, s > 1.4 ? 2 : 1, c[0]); p.set(x - 1, y - 5 * s - 1, c[1]); p.set(x, y - 5 * s, c[1]); } }
    if (w > 200) p.clump(4, 2, 34, 14, LEAF.green); return { move: 'butterflies' };
  },
  /* A sunlit clearing. */
  gratitude(p) {
    const { w, h } = p, g = Math.round(h * .55); p.sky(['#4fb8f0', '#a5e4f5', '#f2fbc9'], 0, g); treeline(p, g - 12, ['#1d5a78', '#2a7f85', '#3f9f7a', '#7fc95a', '#cdf07a'], 20, 19); for (let i = 0; i < w / 15; i++) { const x = p.r() * w; p.rect(x, g - 24, 2, 28, i % 2 ? '#12405a' : '#1a5266'); } treeline(p, g - 16, LEAF.deep, 13, 15); treeline(p, g + 4, ['#0c3b2e', '#15603a', '#2c8f3f', '#63bf3f'], 8, 12);
    p.meadow(x => g + 3 + wave(40, 1.5)(x), ['#1f7a3c', '#3fa63f', '#7fcf3f', '#bdea48', '#e8f86a'], FLOWERC, .8);
    const c = x => h * .86 + wave(36, 4, 1)(x); p.water(x => c(x) - 6 - wave(20, 1.5)(x), c, '#2f9fd6', .42, '#ffffff', h * .7); p.meadow(c, LEAF.green.slice(0, 4), FLOWERC, 1.3); for (let y = g - 10; y < h; y++) for (let x = 0; x < w; x++) { const e = Math.abs(x - w * .66) / (w * .5) + (noise(x / 9, y / 5) - .5) * .3; if (e > .6) p.blend(x, y, '#08283a', e > .95 ? .4 : .2); }
    p.beams(w * .66, 0, [[-34, 10, h * .8], [-12, 7, h * .85], [14, 11, h * .8], [40, 6, h * .75]], '#fff9b0', .26);
    frame(p, 1, LEAF.green, 1.25); frame(p, -1, LEAF.deep); return { move: 'butterflies' };
  },
  /* Camp by a lake: tent, fire and a canoe. */
  projects(p) {
    const { w, h } = p, g = Math.round(h * .52); p.sky(['#4a5fd6', '#f58ab0', '#ffd08a'], 0, g); p.disc(w * .55, g - 6, 8, '#ffb437'); p.disc(w * .55, g - 6, 6, '#ffe574'); p.cloud(w * .85, h * .16, 11, ['#d9709e', '#ff9db5', '#ffc9b8', '#ffecd0']);
    p.range(g, h * .3, w / 4, ['#5a4aa0', '#8a68c4', '#c48ad6'], { off: 5 }); treeline(p, g + 2, LEAF.blue, 6, 5); p.water(() => g + 1, () => h * .74, '#5a7be0', .38, '#ffe9b5');
    p.meadow(x => h * .72 + wave(30, 2)(x), ['#175a45', '#2a8a4a', '#5fb845', '#a5d948'], ['#ffd23e', '#ff9dc4', '#ffffff'], .8);
    const tx = w * .74, ty = h * .9; for (let y = 0; y < 27; y++) for (let x = -y * .85; x <= y * .85; x++) p.set(tx + x, ty - 27 + y, x > y * .3 ? (hash(x, y) > .9 ? '#e0672a' : '#f0802f') : '#ffb53f'); for (let y = 8; y < 27; y++) for (let x = -(y - 8) * .32; x <= (y - 8) * .32; x++) p.set(tx - 5 + x, ty - 27 + y, '#5a2a3a'); p.line(tx, ty - 29, tx, ty - 27, '#3a1f2b'); p.rect(tx + 13, ty - 27, 1, 1, '#fff');
    const fx = w * .88, fy = h * .93; for (let r = 15; r > 4; r -= 3) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r) p.blend(fx + x, fy - 4 + y, '#ffb437', .1); p.line(fx - 6, fy + 1, fx + 6, fy - 1, '#6a3a30', 2); p.line(fx - 6, fy - 1, fx + 6, fy + 1, '#a5613c', 2);
    p.sprite(['......rrrr......', '..rrRRRRRRRRrr..', 'rrRRRRRRRRRRRRrr', '.rrrrrrrrrrrrrr.', '...dddddddddd...'], { r: '#d9332f', R: '#ff7a5a', d: '#7a1f2f' }, w * .55, h * .72);
    p.pine(w * .97, h * .86, 46, LEAF.deep); p.pine(w * .92, h * .78, 30, LEAF.green); p.pine(w * .64, h * .77, 26, LEAF.green); if (w > 200) { p.pine(w * .02, h * .95, 60, LEAF.deep); p.pine(w * .09, h * .86, 40, LEAF.green); } return { move: 'fire', at: [fx, fy - 2] };
  },
  /* Sunrise over a bridge into the city. */
  jobs(p) {
    const { w, h } = p, g = Math.round(h * .66); p.sky(['#2f7fe0', '#7cc4f5', '#ffd9a0', '#ffb58a'], 0, g); p.disc(w * .5, h * .4, 9, '#ffd23e'); p.disc(w * .5 - 1, h * .4 - 1, 7, '#fff0a0'); p.cloud(w * .4, h * .18, 9, ['#f5a88a', '#ffc9a8', '#ffe6c9', '#fffaf0']); p.cloud(w * .92, h * .14, 11, ['#f5a88a', '#ffc9a8', '#ffe6c9', '#fffaf0']);
    p.range(g, h * .22, w / 4, ['#5a8ac8', '#7cb0dc', '#a5d2e8'], { off: 40 });
    const pal = [['#2a7f9f', '#3fa9c4', '#7fdcf0'], ['#c9577a', '#f07d8f', '#ffc0b0'], ['#4a5fc0', '#6f8cf0', '#b0c8ff'], ['#d98a3a', '#ffb45a', '#ffe0a0'], ['#1f9a8a', '#3fc9ae', '#a5f0d8']];
    for (let i = 0, x = w * .58; x < w; i++) { const bw = 9 + Math.floor(p.r() * 8), bh = h * (.14 + .4 * Math.sin((x / w - .5) / .5 * 3.1) * (.3 + p.r() * .85)) + 5, c = pal[i % 5]; for (let y = 0; y < bh; y++) for (let k = 0; k < bw; k++) p.set(x + k, g - y, k < 2 ? c[2] : k > bw - 3 ? c[0] : c[1]); for (let y = 3; y < bh - 2; y += 4) for (let k = 3; k < bw - 3; k += 3) p.rect(x + k, g - y - 1, 1, 2, p.r() > .35 ? '#fff6b8' : c[0]); if (i % 3 === 0) p.rect(x + bw / 2, g - bh - 6, 1, 6, c[0]); x += bw - 1; }
    treeline(p, g + 2, LEAF.green, 4, 5); p.water(() => g + 1, () => h, '#2f9fe0', .42, '#fff3c4');
    const by = Math.round(h * .74), a = w * .3, b = w * .74; for (let x = 0; x < w * .8; x++) { p.rect(x, by, 1, 2, '#ff6f59'); p.set(x, by + 2, '#b53a4a'); } for (const t of [a, b]) { p.rect(t - 1, by - h * .4, 4, h * .52, '#e8503f'); p.rect(t - 1, by - h * .4, 1, h * .52, '#ff9a7a'); p.rect(t - 3, by - h * .3, 8, 2, '#e8503f'); } for (let x = 0; x < w * .8; x++) { const s = (b - a), u = ((x - a) / s % 1 + 1) % 1, y = by - h * .38 + (1 - (2 * u - 1) ** 2) * h * .31; p.set(x, y, '#ff8f6a'); if (x % 6 === 0) for (let k = y; k < by; k++) p.set(x, k, '#ffb59a'); }
    p.meadow(x => h * (x < w * .34 ? .9 + x / w * .5 : 2), LEAF.green.slice(1), FLOWERC); return { move: 'birds' };
  },
  /* Sunflower fields and a windmill: things you plant and later harvest. */
  money(p) {
    const { w, h } = p, g = Math.round(h * .54); p.sky(['#2f9df0', '#86d4fa', '#fff0c0'], 0, g); p.cloud(w * .48, h * .22, 12); p.cloud(w * .93, h * .24, 9); p.land(x => g - 8 + wave(50, 5)(x), (x, y) => ['#5fb845', '#8fd146', '#bdea58'][Math.floor(noise(x / 8, y / 3) * 3)]); p.land(x => g + wave(38, 4, 2)(x), (x, y, d) => (Math.floor((x + d * 2.2) / 7) & 1 ? ['#f0b52f', '#ffd23e'] : ['#7fc33c', '#a5da48'])[noise(x / 3, y) > .5 ? 1 : 0]); treeline({ w: w * .5, r: p.r, clump: p.clump.bind(p) }, g + 2, LEAF.green, 5, 9);
    const mx = w * .78, my = h * .74; for (let y = 0; y < 34; y++) { const q = 5 + y * .14; for (let x = -q; x <= q; x++) p.set(mx + x, my - 34 + y, x < -q * .3 ? '#ffffff' : x < q * .45 ? '#ffe9d0' : '#e0b08f'); } for (let y = 0; y < 8; y++) p.rect(mx - y * .9, my - 42 + y, y * 1.8 + 1, 1, y < 4 ? '#ff6f59' : '#d9413c'); p.rect(mx - 2, my - 8, 4, 8, '#8a4b2c'); p.rect(mx - 1, my - 24, 3, 4, '#2f7593');
    p.land(x => h * .74 + wave(40, 1.5)(x), (x, y) => LEAF.green[Math.floor(noise(x / 2, y / 2) * 4)]);
    for (let r = 0; r < 4; r++) for (let x = (r * 4) % 8 - 3; x < w; x += 8 + r) { const y = h * (.77 + r * .075) + p.r() * 2, s = 2 + (r > 1); p.disc(x, y, s, '#ffb01f'); p.set(x - s, y - s, '#ffd93b'); p.set(x + s, y - s, '#ffd93b'); p.set(x - s, y + s, '#f0901f'); p.disc(x - .5, y - .5, s - 1, '#ffd93b'); p.disc(x, y, s > 2 ? 1 : 0, '#7a3b1e'); }
    if (w > 200) frame(p, -1, LEAF.green, .8); return { move: 'mill', at: [mx, my - 32] };
  },
  /* Balloons over a red canyon. */
  trips(p) {
    const { w, h } = p, g = Math.round(h * .62); p.sky(['#2a8fe8', '#7fd0f8', '#ffe6b8'], 0, g); p.cloud(w * .5, h * .3, 10); p.cloud(w * .97, h * .2, 10);
    const lay = [['#8a3a5a', '#b04f5f'], ['#d9603a', '#f0803f'], ['#ffa85a', '#ffc27a'], ['#c94a3a', '#e8693f'], ['#ffb870', '#ffd79a']], mesa = (x0, wd, top, k) => { for (let x = 0; x < wd; x++) { const e = Math.min(x, wd - x), t = top + Math.max(0, 5 - e) * 3 + noise(x / 4, k) * 3; for (let y = Math.round(t); y < h * .82; y++) { const L = lay[Math.floor((y + noise(x / 9, 5) * 3) / 5) % 5], sh = x > wd * .62 || hash(Math.floor((x + noise(y / 6, k) * 3) / 3), k) > .78; p.set(x0 + x, y, sh ? L[0] : L[1]); } for (let y = 0; y < 2; y++) p.set(x0 + x, t + y, '#ffe0a8'); } };
    p.range(g, h * .2, w / 5, ['#a05a9a', '#c97aa8', '#f0a8b0'], { off: 8 }); p.land(() => g - 1, (x, y) => ['#e88a6a', '#ffb07f', '#ffc99a'][Math.floor(noise(x / 9, y / 2) * 3)]); mesa(w * .4, w * .13, h * .48, 1); mesa(w * .84, w * .2, h * .3, 2); mesa(w * .6, w * .1, h * .44, 3); mesa(-10, w * .2, h * .34, 4);
    p.land(x => h * .74 + wave(26, 2)(x), (x, y, d) => ['#c9603a', '#e88a4a', '#ffb870', '#ffd79a'][clamp(Math.floor(noise(x / 9, y / 2.4) * 3 + (d < 3 ? 1.2 : 0)), 0, 3)]); const c = x => h * .86 + wave(30, 3)(x); p.water(c, x => c(x) + 8, '#1fb8c4', .6, '#ffffff', h * .8);
    for (let i = 0; i < w / 22; i++) { const x = p.r() * w, y = h * (.78 + p.r() * .2), s = 5 + p.r() * 5; p.rect(x, y - s * 1.6, 2, s * 1.6, '#1f9a5a'); p.set(x, y - s, '#8fdc6a'); if (s > 6) { p.rect(x - 3, y - s * 1.1, 1, 4, '#1f9a5a'); p.rect(x - 3, y - s * 1.1 + 4, 3, 1, '#1f9a5a'); p.rect(x + 4, y - s * 1.3, 1, 4, '#1f9a5a'); p.rect(x + 2, y - s * 1.3 + 4, 3, 1, '#1f9a5a'); } p.set(x, y - s * 1.6 - 1, '#ff5a9e'); }
    const ball = (x, y, r, a, b) => { for (let j = -r; j <= r * 1.3; j++) { const q = j < 0 ? Math.sqrt(r * r - j * j) : r * (1 - (j / (r * 1.45)) ** 1.8); for (let i = -Math.round(q); i <= q; i++) { const s = Math.floor((i / Math.max(1, q) + 1) * 2.99); p.set(x + i, y + j, mix(s % 2 ? a : b, i < -q * .35 ? '#ffffff' : i > q * .5 ? '#5a1f5a' : a, i < -q * .35 ? .28 : i > q * .5 ? .22 : 0)); } } p.line(x - 2, y + r * 1.3, x - 2, y + r * 1.3 + 3, '#6a3a30'); p.line(x + 2, y + r * 1.3, x + 2, y + r * 1.3 + 3, '#6a3a30'); p.rect(x - 2, y + r * 1.3 + 3, 5, 3, '#a5613c'); };
    ball(w * .74, h * .26, Math.round(h * .16), '#ff3b6a', '#ffd23e'); ball(w * .56, h * .2, Math.round(h * .1), '#2a7fe0', '#ffffff'); if (w > 200) { ball(w * .9, h * .14, Math.round(h * .075), '#1fae7a', '#ffe574'); ball(w * .36, h * .3, Math.round(h * .07), '#ff8a1f', '#8a5cf5'); } return { move: 'birds' };
  },
  /* An autumn reading spot. */
  books(p) {
    const { w, h } = p, g = Math.round(h * .58); p.sky(['#4a9fe8', '#a5dcf5', '#ffeec4'], 0, g); p.cloud(w * .46, h * .2, 10); treeline(p, g - 10, ['#8a4a5a', '#b5604f', '#d98a4a', '#f0b35a', '#ffd98a'], 17, 17); treeline(p, g - 2, LEAF.red, 11, 17); treeline(p, g + 4, ['#2a5a3a', '#4f8a3a', '#8ab03f', '#c4cf52'], 7, 11);
    p.meadow(x => g + 3, ['#3f7a2f', '#6fa83a', '#a5c23f', '#d9cf4a'], ['#d9413c', '#ee7f26', '#ffb437'], .9);
    const tx = w * .82; p.trunk(tx, h * .1, h * .86, 20, BARK, -4); p.line(tx - 4, h * .4, tx - 40, h * .16, '#6a3a30', 4); p.line(tx + 4, h * .36, tx + 34, h * .16, '#6a3a30', 4); for (const [x, y, rx, ry] of [[0, .06, 40, 16], [-40, .12, 25, 12], [38, .1, 27, 13], [-18, .24, 15, 7], [22, .26, 15, 7]]) p.clump(tx + x, h * y, rx, ry, LEAF.gold);
    const bx = w * .62, by = h * .8; p.rect(bx, by - 9, 30, 2, '#ffffff'); p.rect(bx, by - 6, 30, 2, '#d2e6f2'); p.rect(bx - 1, by - 1, 32, 2, '#ffffff'); p.rect(bx - 1, by + 1, 32, 1, '#8fb0c8'); p.rect(bx + 1, by - 9, 2, 15, '#5a2a3a'); p.rect(bx + 27, by - 9, 2, 15, '#5a2a3a');
    [['#2a7fe0', 11], ['#ffd23e', 9], ['#1fae7a', 12], ['#ff5a9e', 10]].forEach(([c, l], i) => { p.rect(bx + 15 + (i % 2), by - 3 - i * 2, l, 2, c); p.rect(bx + 15 + (i % 2) + l - 1, by - 3 - i * 2, 1, 2, '#ffffff'); }); p.sprite(['ww.ww', 'wkwkw', 'wwwww', '.www.'], { w: '#ff8a2f', k: '#3a1f2b' }, bx + 4, by - 8); p.rect(bx + 4, by - 4, 8, 3, '#ff8a2f'); p.rect(bx + 11, by - 5, 1, 3, '#ffe9d0');
    if (w > 200) frame(p, -1, LEAF.red, .9); return { move: 'leaves' };
  },
  /* Northern lights over a lake. */
  vision(p) {
    const { w, h } = p, g = Math.round(h * .62); p.sky(['#0d1450', '#1b2f86', '#3a5cc0', '#6fa0e0'], 0, g); for (let i = 0; i < w / 2.4; i++) p.set(p.r() * w, p.r() * g * .8, ['#ffffff', '#c9d8ff', '#ffe574'][Math.floor(p.r() * 3)]);
    for (const [y0, c, s, k] of [[.3, '#2ff5a8', 26, 0], [.22, '#5cf0e0', 34, 2], [.36, '#c45cf5', 22, 4]]) for (let x = 0; x < w; x++) { const y = h * y0 + Math.sin(x / s + k) * h * .08 + Math.sin(x / 11 + k) * 2, l = h * (.14 + noise(x / 5, k) * .2); for (let j = 0; j < l; j++) if (dith(x, y + j) < 1.1 - j / l) p.blend(x, y - l * .5 + j, c, .55 * Math.min(1, j / 6) * (1 - j / l * .5)); }
    p.range(g, h * .3, w / 4, ['#1b2a6e', '#2f4a9a', '#5a7fd0'], { snow: .3, off: 12 }); treeline(p, g + 2, ['#0a1f3f', '#0f3a4a', '#1a5a55', '#2f8a6a'], 5, 5); p.water(() => g + 1, () => h, '#1b3f9a', .28, '#b0ffe6');
    p.meadow(x => h * .93 + wave(24, 2)(x), ['#0a2a3a', '#0f4a45', '#1f7a55'], ['#5cf0e0', '#ff9dc4', '#ffffff']); for (const [x, s] of [[.97, 54], [.91, 38], [.86, 27], [.03, 48], [.09, 32]]) if (w > 200 || x > .5) p.pine(w * x, h * .97, s, ['#0a1f3f', '#0f3a4a', '#1a5a55', '#3a9a78']); return { move: 'twinkle' };
  },
  /* A waterfall in a mossy gorge with the sun coming through. */
  reflect(p) {
    const { w, h } = p, m = w * .68; p.sky(['#2f8a5a', '#8fd15a', '#fff0a0', '#8fc96a'], 0, h); treeline(p, h * .16, ['#1f6a55', '#2f8f55', '#5fb84a', '#a5dc52', '#f0f57a'], 15, 17); treeline({ w: m - 40, r: p.r, clump: p.clump.bind(p) }, h * .36, LEAF.deep, 17, 16); for (let i = 0; i < 6; i++) p.clump(m + 44 + i * 16, h * .3 + p.r() * 5, 14, 11, LEAF.deep, { rough: .3 }); for (let r = 20; r > 3; r -= 3) for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y < r * r) p.blend(m + x, h * .13 + y, '#fff6b8', .2);
    const rk = ['#2f3f5a', '#4a6470', '#7a938a', '#b5c4a5', '#dfe6c4'], cl = (a, b, f) => { for (let x = Math.round(a); x < b; x++) for (let y = Math.round(f(x)); y < h; y++) { const n = noise(x / 8 + y / 30, y / 5) * .72 + noise(x / 2.4, y / 1.8) * .22 - (y - f(x)) / h * .16; p.set(x, y, y - f(x) < 3 + n * 9 ? LEAF.green[1 + Math.floor(n * 3.6)] : rk[Math.floor(clamp(n * 1.25 - .05, 0, .99) * 5)]); } };
    cl(0, m - 16, x => h * .44 - (m - 16 - x) / w * 30 + wave(11, 2)(x)); cl(m + 16, w, x => h * .42 - (x - m) / w * 60 + wave(9, 2)(x)); cl(m - 18, m + 18, () => h * .4);
    for (let x = -13; x <= 13; x++) for (let y = Math.round(h * .38 + Math.abs(x) * .2); y < h * .8; y++) p.set(m + x, y, ['#4fa8e8', '#8fd0f8', '#d2f0ff', '#ffffff'][clamp(Math.floor(noise((x + 40) / 1.7, y / 13) * 4.4), 0, 3)]);
    p.water(x => h * .78 + wave(12, 1)(x), () => h, '#2f9fe0', .52, '#ffffff', h * .78); p.clump(m, h * .8, 24, 5, ['#8fd0f8', '#c9ecfc', '#ffffff', '#ffffff'], { size: 1.5 }); p.rock(m - 30, h * .86, 13, 9); p.rock(m + 31, h * .87, 16, 11); p.rock(m + 12, h * .95, 9, 6); p.clump(m + 28, h * .78, 8, 2.5, LEAF.lime, { size: 1.2 }); p.clump(m - 32, h * .79, 7, 2.5, LEAF.lime, { size: 1.2 });
    p.beams(m + 4, h * .04, [[-46, 9, h * .8], [-22, 7, h * .85], [6, 8, h * .8], [34, 9, h * .75]], '#fff3a0', .3); for (const [x, y] of [[m - 50, .5], [m + 52, .44], [m - 72, .62], [m + 74, .6]]) p.clump(x, h * y, 14, 7, LEAF.green, { size: 1.5 }); frame(p, 1, LEAF.green, 1); if (w > 200) frame(p, -1, LEAF.deep, 1.1); return { move: 'mist', at: [m, h * .78] };
  },
  /* A lighthouse on a green headland. */
  preferences(p) {
    const { w, h } = p, g = Math.round(h * .56); p.sky(['#3fa8f5', '#9bdcfa', '#fff0e0'], 0, g); p.cloud(w * .54, h * .24, 13); p.cloud(w * .95, h * .26, 9);
    for (let y = g; y < h; y++) for (let x = 0; x < w; x++) p.set(x, y, ['#1577b8', '#1f98d0', '#3fbce0', '#8fe6ec'][clamp(Math.floor((y - g) / (h - g) * 1.6 + noise(x / 12, y / 1.5) * 2.4), 0, 3)]);
    const c = x => h * (.62 + Math.max(0, .66 - x / w) * 1.7) + wave(14, 1.5)(x); for (let x = Math.round(w * .5); x < w; x++) for (let y = Math.round(c(x)); y < h; y++) { const d = y - c(x), n = noise(x / 4, y / 5); p.set(x, y, d < 6 + n * 5 ? LEAF.lime[1 + Math.floor(n * 3.6)] : ['#7a5266', '#a5705f', '#d9a57a', '#f5d0a0'][Math.floor(noise(x / 9, y / 2.6) * 3.9)]); }
    const lx = w * .82, ly = h * .64; for (let y = 0; y < 38; y++) { const q = 4 + y * .09; for (let x = -q; x <= q; x++) { const red = Math.floor(y / 8) % 2; p.set(lx + x, ly - 38 + y, red ? (x > q * .4 ? '#c22f3a' : '#ff4b3a') : (x > q * .4 ? '#c9dcea' : '#ffffff')); } } p.rect(lx - 6, ly - 39, 13, 2, '#3a2f5a'); p.rect(lx - 3, ly - 45, 7, 6, '#ffe574'); p.rect(lx - 4, ly - 47, 9, 2, '#d9332f'); p.rect(lx - 2, ly - 49, 5, 2, '#d9332f'); for (let i = 0; i < 46; i++) for (let k = -i * .16; k <= i * .16; k++) if (dith(i, k + 40) < 1 - i / 50) p.blend(lx - 5 - i, ly - 42 + k, '#fff6b8', .5);
    p.rect(lx + 12, ly - 9, 15, 10, '#ffffff'); for (let y = 0; y < 6; y++) p.rect(lx + 11 + y, ly - 15 + y, 17 - y * .4, 1, '#ff6f59'); p.rect(lx + 17, ly - 6, 3, 3, '#3fbce0'); return { move: 'gulls' };
  },
};

/* ---------- a goal drawn as a trail ---------- */
const BIOME = {
  Career: [['#4f8ff0', '#9ccaff', '#ffe2d0'], ['#7f9ae0', '#a5bff5'], LEAF.green, 'city'], Health: [['#2f9df0', '#c9f2fb'], ['#3f9a8a', '#6fc9a0'], LEAF.green, 'tree'], Travel: [['#2a8fe8', '#8fd6fb', '#ffe6b8'], ['#c96a8a', '#f0a08f'], ['#8a3a2f', '#c9603a', '#f0903f', '#ffc06a', '#ffe0a0'], 'cactus'], Hobbies: [['#6f8ff5', '#c4b4ff', '#ffd6e8'], ['#8a6ad0', '#c49af0'], LEAF.lime, 'blossom'],
  School: [['#4a9fe8', '#ffeec4'], ['#c97a4a', '#f0b06a'], ['#5a7a2a', '#8aa83a', '#d0b03f', '#f5cf52', '#ffeb9a'], 'autumn'], Money: [['#2f9df0', '#fff0c0'], ['#5fb845', '#9bd651'], ['#a5702a', '#d9a02f', '#f5c23e', '#ffdf5a', '#fff2a0'], 'tree'], Growth: [['#1f8a7a', '#e5f5a0'], ['#1f6a5a', '#2f8f6a'], LEAF.deep, 'pine'], People: [['#3fb0f5', '#d6fbf5'], ['#1f98c4', '#4fc9d6'], ['#b0783f', '#e0aa5f', '#f8d48a', '#ffe9b5', '#fff8dc'], 'palm'],
};
const TRAIL_H = 56;
const trailY = (g, u) => { const sd = [...g.title].reduce((a, c) => a + c.charCodeAt(0), 0) % 50; return 43 - 25 * Math.pow(u, 1.15) + Math.sin(u * 9 + sd) * 2.4 * (1 - u) + Math.sin(u * 17 + sd * 2) * 1.3 * (1 - u); };
function drawTrail(p, { g, m, done, n }) {
  const [sky, far, land, kind] = BIOME[g.area] || BIOME.Growth, w = p.w, X = u => 8 + u * (w - 24), Y = u => trailY(g, clamp(u, 0, 1)) + (u > 1 ? (u - 1) * 40 : 0), U = x => (x - 8) / (w - 24);
  p.sky(sky.length > 2 ? sky : [sky[0], mix(sky[0], sky[1], .6), sky[1]], 0, 46); p.cloud(w * .3, 9, 6); p.cloud(w * .72, 7, 5); p.range(44, 24, w / 4, [far[0], mix(far[0], far[1], .5), far[1]], { off: g.title.length * 3 });
  if (kind === 'city') for (let x = w * .52; x < w; x += 7) { const b = 8 + p.r() * 17; p.rect(x, 40 - b, 6, b + 6, p.r() > .5 ? '#6f8cf0' : '#f08a9a'); for (let y = 2; y < b; y += 3) for (const k of [1, 3]) p.set(x + k, 40 - b + y, '#fff0a0'); }
  p.meadow(x => Y(U(x)) + 2, land, FLOWERC, .7);
  const deco = { tree: (x, y, s) => p.tree(x, y, s, LEAF.green), city: (x, y, s) => p.tree(x, y, s, LEAF.lime), blossom: (x, y, s) => p.tree(x, y, s, LEAF.pink), autumn: (x, y, s) => p.tree(x, y, s, LEAF.gold), pine: (x, y, s) => p.pine(x, y, s * 2.2, LEAF.green), palm: (x, y, s) => p.palm(x, y, s * 1.5, 3, .36), cactus: (x, y, s) => { p.rect(x, y - s * 1.2, 2, s * 1.2, '#1f9a5a'); p.rect(x - 3, y - s, 1, 3, '#1f9a5a'); p.rect(x - 3, y - s + 3, 3, 1, '#1f9a5a'); p.rect(x + 4, y - s * 1.1, 1, 3, '#1f9a5a'); p.rect(x + 2, y - s * 1.1 + 3, 3, 1, '#1f9a5a'); } }[kind];
  for (let i = 0; i < w / 19; i++) { const x = 4 + p.r() * (w - 30), q = m.p / 100; if (Math.abs(U(x) - q) > .05) deco(x, Y(U(x)) + 3, 5 + p.r() * 4); }
  for (let x = 4; x < X(1); x++) { const u = U(x), y = Y(u) + 3, on = u <= m.p / 100 && m.p > 0; p.set(x, y + 2, '#7a4a32'); if (on) { p.set(x, y, '#fff6b8'); p.set(x, y + 1, '#ffd23e'); } else if (x % 5 < 3) { p.set(x, y, '#ffffff'); p.set(x, y + 1, '#e0b88a'); } else p.set(x, y + 1, '#a5704a'); }
  for (let i = 1; i <= n; i++) { const u = i / n, x = X(u), y = Y(u) + 3, on = i <= done; if (i < n || !n) p.sprite(['.kkk.', 'kcCck', 'kCCck', 'kccck', '.kkk.'], on ? { k: '#7a3b1e', c: '#ffb01f', C: '#ffe574' } : { k: '#12324a', c: '#dcecf5', C: '#ffffff' }, x - 2, y - 2); }
  if (m.pace > 2 && m.p < 100) p.sprite(['kkkkk', '.kwk.', '..k..'], { k: '#12324a', w: '#ffffff' }, X(m.pace / 100) - 2, Y(m.pace / 100) - 5);
  const fx = X(1), fy = Y(1) + 4; p.rect(fx, fy - 17, 1, 17, '#3a1f2b'); p.sprite(m.p >= 100 ? ['yYy...', 'yyYyy.', 'yyyyyy', 'yyyy..', 'yy....'] : ['rRr...', 'rrRrr.', 'rrrrrr', 'rrrr..', 'rr....'], { r: '#ff3b3b', R: '#ff9a8a', y: '#ffb01f', Y: '#fff0a0' }, fx + 1, fy - 17);
  p.sprite(['..hhh..', '.hhhhh.', '..sss..', '..sks..', '.gbbb..', 'ggbBbs.', 'ggbbb.t', '.gbbb.t', '..n.n.t', '..n.n.t', '.kk.kkt'], { h: '#ff6f2f', s: '#ffd0a0', k: '#3a1f2b', g: '#1f9a5a', b: '#2a7fe0', B: '#7fc0ff', n: '#3a3f7a', t: '#8a5a3c' }, X(m.p / 100) - 3, Y(m.p / 100) - 8);
}

/* ---------- what moves: a few pixels at eight frames a second ---------- */
const MOVES = {
  petals: { n: 26, f: (x, t, s, w, h, i) => { const y = (s * h * 3 + t * (3 + s * 4)) % (h + 6) - 3, X = (x * w + Math.sin(t * .7 + i) * 6 - t * 2 % w + w * 9) % w; return [[X, y, '#ffd0e2'], [X + 1, y, '#ff7ab0']]; } },
  leaves: { n: 18, f: (x, t, s, w, h, i) => { const y = (s * h * 3 + t * (4 + s * 4)) % (h + 6) - 3, X = (x * w + Math.sin(t + i) * 7 + w) % w, c = ['#ffb437', '#ee5a26', '#ffe574'][i % 3]; return [[X, y, c], [X + 1, y, c], [X + 1, y + 1, '#c04a20']]; } },
  butterflies: { n: 4, f: (x, t, s, w, h, i) => { const X = w * (.45 + .5 * ((x + t * .008) % 1)) + Math.sin(t * .9 + i * 2) * 8, y = h * (.42 + s * .25) + Math.sin(t * 1.7 + i) * 5, c = ['#ff6a2f', '#ffffff', '#ffd23e', '#5cc8fa'][i % 4], o = Math.floor(t * 5 + i) % 2; return o ? [[X, y, '#3a1f2b'], [X - 1, y - 1, c], [X + 1, y - 1, c], [X - 2, y - 1, c], [X + 2, y - 1, c], [X - 1, y, c], [X + 1, y, c]] : [[X, y, '#3a1f2b'], [X, y - 1, c], [X + 1, y - 1, c], [X + 1, y, c]]; } },
  fireflies: { n: 22, f: (x, t, s, w, h, i) => Math.sin(t * 1.3 + i * 2) > 0 ? [[x * w + Math.sin(t * .4 + i) * 6, h * (.55 + s * .4) + Math.cos(t * .5 + i) * 3, Math.sin(t * 1.3 + i * 2) > .5 ? '#fff6a0' : '#b5d94a']] : [] },
  gulls: { n: 4, f: (x, t, s, w, h, i) => { const X = w * ((x + t * .012) % 1), y = h * (.08 + s * .22) + Math.sin(t + i) * 2, o = Math.floor(t * 2 + i) % 2, c = '#ffffff'; return [[X, y, c], [X - 1, y - 1, c], [X + 1, y - 1, c], [X - 2, y - (o ? 1 : 0), c], [X + 2, y - (o ? 1 : 0), c], [X - 3, y + (o ? -1 : 1), c], [X + 3, y + (o ? -1 : 1), c]]; } },
  birds: { n: 5, f: (x, t, s, w, h, i) => { const X = w * ((x * .3 + .1 + t * .014) % 1), y = h * (.1 + s * .16) + Math.sin(t * .8 + i) * 2, o = Math.floor(t * 3 + i) % 2, c = '#2a3a6a'; return [[X, y, c], [X - 1, y - o, c], [X + 1, y - o, c], [X - 2, y + 1 - o * 2, c], [X + 2, y + 1 - o * 2, c]]; } },
  twinkle: { n: 34, f: (x, t, s, w, h, i) => { const k = Math.sin(t * 1.5 + i * 1.7), X = Math.round(x * w), y = Math.round(s * h * .5); return k > .8 ? [[X, y, '#ffffff'], [X - 1, y, '#9fc4ff'], [X + 1, y, '#9fc4ff'], [X, y - 1, '#9fc4ff'], [X, y + 1, '#9fc4ff']] : k > 0 ? [[X, y, '#ffffff']] : []; } },
  mist: { n: 40, f: (x, t, s, w, h, i, at) => { const k = (s + t * .5) % 1; return i < 22 ? [[at[0] - 12 + x * 24, h * .4 + k * h * .38, '#ffffff'], [at[0] - 12 + x * 24, h * .4 + k * h * .38 + 1, '#d2f0ff']] : [[at[0] + (x - .5) * 56, at[1] - k * 9, '#e9fbff']]; } },
  fire: { n: 26, f: (x, t, s, w, h, i, at) => { const k = (s + t * (.7 + x * .5)) % 1, q = (1 - k) * 4; return i < 20 ? [[at[0] + (x - .5) * 2 * q, at[1] - k * 10, k < .3 ? '#fff0a0' : k < .6 ? '#ffb437' : '#ff5a2a'], [at[0] + (x - .5) * 2 * q + 1, at[1] - k * 10, k < .45 ? '#ffd23e' : '#ff7a2f']] : [[at[0] + Math.sin(t + i) * 5, at[1] - 10 - k * 18, '#ffd27a']]; } },
  mill: { n: 4, f: (x, t, s, w, h, i, at) => { const a = t * .5 + i * Math.PI / 2, o = []; for (let k = 2; k < 19; k++) { const X = at[0] + Math.cos(a) * k, y = at[1] + Math.sin(a) * k; o.push([X, y, '#7a3b2f']); if (k > 5) for (let j = 1; j < 4; j++) o.push([X - Math.sin(a) * j, y + Math.cos(a) * j, (k + j) % 4 ? '#ffffff' : '#c9dcea']); } return o; } },
};

/* ---------- putting scenes on the page ---------- */
const CALM = matchMedia('(prefers-reduced-motion: reduce)');
const Stage = {
  cache: new Map(), live: [], data: {},
  html(kind, args = {}, cls = '') { const id = 'px' + (this.n = (this.n || 0) + 1); this.data[id] = { kind, args }; return `<canvas class="pxa art ${cls}" id="${id}" aria-hidden="true"></canvas>`; },
  paint(root = document) {
    this.live = [];
    for (const cv of $$('canvas.art', root)) {
      const d = this.data[cv.id]; if (!d) continue;
      const w = Math.max(60, Math.ceil(cv.clientWidth / PX)), h = d.kind === 'trail' ? TRAIL_H : Math.ceil(cv.clientHeight / PX), key = `${d.kind}|${w}|${h}|${JSON.stringify(d.args)}`;
      let s = this.cache.get(key);
      if (!s) { const p = new Pix(w, h, 7 + d.kind.length * 31); const out = (d.kind === 'trail' ? drawTrail : SCENES[d.kind])(p, d.args) || {}; s = { base: p.heal().toCanvas(), out }; if (this.cache.size > 40) this.cache.delete(this.cache.keys().next().value); this.cache.set(key, s); }
      const x = cv.getContext('2d'), same = cv.shown === key; cv.shown = key;
      if (!same) { cv.width = w; cv.height = h; x.drawImage(s.base, 0, 0); }
      if (s.out.move) { const L = { cv, x, s, m: MOVES[s.out.move], w, h }; if (!same) this.frame(L); this.live.push(L); }
    }
    this.data = Object.fromEntries(Object.entries(this.data).filter(([id]) => document.getElementById(id)));
  },
  frame({ x, s, m, w, h }) { const t = CALM.matches ? 5 : performance.now() / 1000; x.drawImage(s.base, 0, 0); for (let i = 0; i < m.n; i++) for (const [a, b, c] of m.f(hash(i, 1), t, hash(i, 2), w, h, i, s.out.at)) { x.fillStyle = c; x.fillRect(Math.round(a), Math.round(b), 1, 1); } },
  tick() { if (document.hidden || CALM.matches) return; for (const L of this.live) { const r = L.cv.getBoundingClientRect(); if (r.bottom > 0 && r.top < innerHeight) this.frame(L); } },
};
setInterval(() => Stage.tick(), 125);
