/* A tiny pixel-art engine. Scenes are painted into a small buffer, one number per art pixel,
   and shown enlarged with hard edges. Everything is drawn by code; there are no image files. */
const PX = 3;                                             // screen pixels per art pixel
const rgb = h => { const n = parseInt(h.slice(1), 16); return (255 << 24 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0; };
const HEX = {}; const C = h => typeof h === 'number' ? h : HEX[h] ||= rgb(h);
const mix = (a, b, t) => { a = C(a); b = C(b); const f = s => Math.round((a >> s & 255) + ((b >> s & 255) - (a >> s & 255)) * t) << s; return (0xff000000 | f(0) | f(8) | f(16)) >>> 0; };
const rng = s => () => { s = s + 0x6D2B79F5 | 0; let t = Math.imul(s ^ s >>> 15, 1 | s); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
const hash = (x, y) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const noise = (x, y) => { const a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b, s = u * u * (3 - 2 * u), t = v * v * (3 - 2 * v), p = hash(a, b), q = hash(a + 1, b), r = hash(a, b + 1), w = hash(a + 1, b + 1); return p + (q - p) * s + (r - p) * t + (p - q - r + w) * s * t; };
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16);
const dith = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

class Pix {
  constructor(w, h, seed = 1) { this.w = w; this.h = h; this.b = new Uint32Array(w * h); this.r = rng(seed); this.seed = seed; }
  set(x, y, c) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.b[y * this.w + x] = C(c); }
  get(x, y) { return this.b[clamp(Math.round(y), 0, this.h - 1) * this.w + clamp(Math.round(x), 0, this.w - 1)]; }
  blend(x, y, c, t) { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < this.w && y < this.h) { const i = y * this.w + x; this.b[i] = mix(this.b[i], c, t); } }
  rect(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c); }
  disc(cx, cy, r, c) { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * .6) this.set(cx + x, cy + y, c); }
  line(x0, y0, x1, y1, c, w = 1) { const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1; for (let i = 0; i <= n; i++) for (let k = 0; k < w; k++) this.set(x0 + (x1 - x0) * i / n + k, y0 + (y1 - y0) * i / n, c); }
  /* Vertical gradient in stepped, dithered bands. */
  sky(cols, y0, y1, steps = 5) {
    const n = (cols.length - 1) * steps, pal = Array.from({ length: n + 1 }, (_, i) => { const k = Math.min(cols.length - 2, Math.floor(i / steps)); return mix(cols[k], cols[k + 1], i / steps - k); });
    for (let y = y0; y < y1; y++) for (let x = 0; x < this.w; x++) { const t = (y - y0) / (y1 - y0) * n, i = Math.floor(t); this.set(x, y, pal[Math.min(n, i + (t - i > dith(x, y) ? 1 : 0))]); }
  }
  /* Fill below a height line; col may be a function of x, y and depth. */
  land(f, col, y1 = this.h) { for (let x = 0; x < this.w; x++) { const t = Math.round(f(x)); for (let y = Math.max(0, t); y < y1; y++) this.set(x, y, typeof col === 'function' ? col(x, y, y - t) : col); } }
  /* A mountain range: bright on the sun side, cool in shadow, snow near the tops. */
  range(base, amp, wl, pal, { snow = 0, off = 0 } = {}) {
    const f = x => { const u = (x + off) / wl, k = Math.floor(u), v = u - k, a = hash(k, 7), b = hash(k + 1, 7), pk = .35 + .3 * hash(k, 9), top = amp * (.55 + .45 * hash(k, 3)), lo = amp * .28; const h = v < pk ? lo * a + (top - lo * a) * (v / pk) : lo * b + (top - lo * b) * (1 - (v - pk) / (1 - pk)); return base - h - (noise(x / 3.1, wl) - .5) * 3; };
    for (let x = 0; x < this.w; x++) {
      const t = Math.round(f(x)), u = (x + off) / wl, k = Math.floor(u), pk = .35 + .3 * hash(k, 9), top = base - amp * (.55 + .45 * hash(k, 3));
      for (let y = t; y < base + 2; y++) {
        const d = y - top, ridge = (u - k - pk) * wl + (noise(x / 5, y / 4) - .5) * 7 - d * .12, lit = ridge < 0;
        let c = lit ? pal[noise(x / 4 + 9, y / 3) > .52 ? 2 : 1] : pal[noise(x / 4, y / 3) > .6 ? 1 : 0];
        if (snow && d < amp * snow + (noise(x / 2.3, 4) - .5) * amp * .3) c = lit ? '#ffffff' : '#b9d3ee';
        this.set(x, y, c);
      }
    }
  }
  /* Leaves, blossom, foam and cloud are all heaps of small clumps, dark at the back and lit from the upper left. */
  clump(cx, cy, rx, ry, pal, { size = 2, dens = 1, sun = 1, rough = .5 } = {}) {
    const r = this.r, n = Math.ceil(rx * ry * 3.1 / (size * size) * dens), list = [];
    for (let y = -ry; y <= ry; y++) for (let x = -rx; x <= rx; x++) if ((x / rx) ** 2 + (y / ry) ** 2 < .62 + noise((cx + x) / 2.2, (cy + y) / 2.2) * .5) this.set(cx + x, cy + y, pal[0]);
    for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 1.02, u = Math.cos(a) * q, v = Math.sin(a) * q; list.push([u, v, .5 - .2 * u * sun - .42 * v + (r() - .5) * rough]); }
    list.sort((a, b) => a[2] - b[2]);
    for (const [u, v, l] of list) { const c = pal[clamp(Math.floor(l * pal.length), 0, pal.length - 1)], s = size * (.6 + r() * .6), X = cx + u * rx, Y = cy + v * ry; for (let y = -s; y <= s; y++) for (let x = -s; x <= s; x++) if (x * x + y * y <= s * s && r() > .16) this.set(X + x, Y + y, c); }
  }
  trunk(x, y0, y1, w, pal, lean = 0) {
    for (let y = y0; y <= y1; y++) { const t = (y1 - y) / Math.max(1, y1 - y0), ww = w * (1 - t * .42) + (t < .16 ? (.16 - t) * w * 2.6 : 0), cx = x + lean * t * t + (noise(y / 7, x) - .5) * 2; for (let i = 0; i < ww; i++) { const u = i / ww, k = u * 1.15 + (noise((cx + i) / 1.3, y / 4.5) - .5) * .8; this.set(cx - ww / 2 + i, y, pal[clamp(Math.floor((1 - k) * pal.length), 0, pal.length - 1)]); } }
  }
  pine(x, y, h, pal) {
    const s = Math.max(2, Math.round(h / 6)); this.rect(x - (h > 14 ? 1 : 0), y - 2, h > 14 ? 2 : 1, 3, '#4a2f26');
    for (let j = 0; j < h; j++) { const t = j / h, w = Math.max(.5, (t * .8 + (j % s) / s * .32) * h * .36), yy = y - 2 - h + j; for (let i = -Math.round(w); i <= Math.round(w); i++) { const l = -i / w * .42 + .36 - (j % s) / s * .28 + (hash(x + i, yy) - .5) * .5; this.set(x + i, yy, pal[clamp(Math.floor((l + .2) * pal.length), 0, pal.length - 1)]); } }
  }
  tree(x, y, s, pal, bark = BARK) { this.trunk(x, y - s * .9, y, Math.max(2, s * .2), bark); this.clump(x, y - s * 1.35, s * .72, s * .6, pal, { size: s > 14 ? 2 : 1.4 }); if (s > 9) { this.clump(x - s * .45, y - s, s * .42, s * .32, pal, { size: 1.4 }); this.clump(x + s * .45, y - s * 1.05, s * .42, s * .34, pal, { size: 1.4 }); } }
  palm(x, y, h, lean, s = 1) {
    let X = x, Y = y; for (let i = 0; i <= h; i++) { const t = i / h; X = x + lean * t * t; Y = y - i; const w = 3 * s * (1 - t * .45); for (let k = 0; k < w; k++) this.set(X + k, Y, i % 4 === 0 ? '#6b3f2c' : k < w * .4 ? '#e0a86c' : '#a86b42'); }
    for (const [a, len, c] of [[-2.75, 19, 0], [-.35, 19, 0], [-2.2, 17, 1], [-.95, 17, 1], [-3.3, 15, 1], [.2, 15, 0], [-1.6, 13, 2]]) for (let i = 0; i < len * s; i++) {
      const t = i / (len * s), px = X + 1 + Math.cos(a) * i, py = Y + Math.sin(a) * i * .8 + t * t * 13 * s, d = Math.round((1 - Math.abs(t - .45) * 1.5) * 6 * s);
      for (let k = 0; k < d; k++) if ((i + k) % 3) this.set(px + (Math.cos(a) > 0 ? -k * .35 : k * .35), py + k, ['#0e6a4a', '#1d9156', '#5cc457'][clamp(c + (k < 2 ? 1 : 0), 0, 2)]); this.set(px, py, '#a6e05c');
    }
  }
  /* Grass with light strokes, tufts and a scatter of flowers. */
  meadow(f, pal, flowers = [], amount = 1, y1 = this.h) {
    this.land(f, (x, y, d) => pal[clamp(Math.floor((.78 - d / 60 + (noise(x / 11, y / 3.2) - .5) * .95 + (dith(x, y) - .5) * .16) * pal.length), 0, pal.length - 1)], y1);
    const n = this.w * (y1 - f(this.w / 2)) / 26 * amount * Math.min(1, 150 / this.h);
    for (let i = 0; i < n * 2.4; i++) { const x = this.r() * this.w, y = f(x) + this.r() * (y1 - f(x)), c = pal[this.r() > .5 ? pal.length - 1 : 0]; if (y < y1 - 1) { this.set(x, y, c); this.set(x, y - 1, c); if (this.r() > .5) this.set(x + 1, y, c); } }
    if (flowers.length) for (let i = 0; i < n; i++) { const x = this.r() * this.w, y = f(x) + 2 + this.r() * (y1 - f(x) - 3), c = flowers[Math.floor(this.r() * flowers.length)]; this.set(x, y, c); if (y > f(x) + 14) { this.set(x + 1, y, c); this.set(x, y - 1, c); this.set(x + 1, y - 1, mix(c, '#ffffff', .4)); } }
  }
  /* Still water: mirrors what is above the shore, tinted and broken into strokes. */
  water(top, bot, tint, amt = .42, glint = '#e9fbff', axis) {
    const src = this.b.slice(), w = this.w;
    for (let x = 0; x < w; x++) { const a = Math.round(top(x)), b = Math.round(bot(x)), ax = axis ?? a; for (let y = Math.max(0, a); y < Math.min(b, this.h); y++) { const d = y - ax, j = Math.round(Math.sin(y * 1.9) * (1 + d / 12) + (noise(x / 9, y) - .5) * 4), sy = clamp(Math.round(ax - d * .95 - 1), 0, this.h - 1), sx = clamp(x + j, 0, w - 1); this.b[y * w + x] = mix(src[sy * w + sx], tint, amt + (noise(x / 14, y / 1.4) - .5) * .4); } }
    for (let i = 0; i < w / 3.4; i++) { const x = this.r() * w, a = top(x), b = Math.min(bot(x), this.h), y = a + 1 + this.r() * (b - a - 2), l = 2 + this.r() * 7; if (b - a > 4) for (let k = 0; k < l; k++) if (y > top(x + k) + 1 && y < bot(x + k) - 1) this.blend(x + k, y, glint, .62); }
  }
  beams(x, y, list, c = '#fff3b0', amt = .24) { for (const [dx, wd, len] of list) for (let j = 0; j < len; j++) for (let i = 0; i < wd * (1 + j / len * .8); i++) this.blend(x + dx * j / len + i, y + j, c, amt * (1 - Math.floor(j / len * 5) / 5)); }
  cloud(cx, cy, s, pal = ['#a9dcf5', '#d3effc', '#f3fcff', '#ffffff']) { for (const [x, y, r] of [[-1.3, .25, .55], [1.35, .3, .5], [-.6, -.15, .75], [.65, -.1, .7], [0, .2, .6], [0, -.5, .8]]) this.clump(cx + x * s, cy + y * s, s * r, s * r * .72, pal, { size: Math.max(1.4, s / 5) }); }
  rock(cx, cy, rx, ry, pal = ['#3f4a58', '#66727c', '#94a09f', '#c9d0bd']) { for (let y = -ry; y <= ry * .5; y++) for (let x = -rx; x <= rx; x++) { const q = (x / rx) ** 2 + (y / ry) ** 2; if (q < .86 + noise((cx + x) / 3, (cy + y) / 3) * .25) { const l = .52 - x / rx * .25 - y / ry * .4 + (noise((cx + x) / 2.2, (cy + y) / 2.2) - .5) * .7; this.set(cx + x, cy + y, pal[clamp(Math.floor(l * pal.length), 0, pal.length - 1)]); } } }
  sprite(rows, pal, x, y, flip) { rows.forEach((r, j) => [...r].forEach((c, i) => { if (pal[c]) this.set(x + (flip ? r.length - 1 - i : i), y + j, pal[c]); })); }
  /* Close any gap two shapes left between them with the color just below, or above at the bottom edge. */
  heal() { const { w, h, b } = this; for (let x = 0; x < w; x++) { for (let y = h - 2; y >= 0; y--) if (!b[y * w + x]) b[y * w + x] = b[(y + 1) * w + x]; for (let y = 1; y < h; y++) if (!b[y * w + x]) b[y * w + x] = b[(y - 1) * w + x]; } return this; }
  toCanvas(cv = document.createElement('canvas')) { cv.width = this.w; cv.height = this.h; cv.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.b.buffer), this.w, this.h), 0, 0); return cv; }
}
const BARK = ['#3a1f2b', '#6a3a30', '#a5613c', '#e09a57'];
const LEAF = { green: ['#0c3b2e', '#15603a', '#2c8f3f', '#63bf3f', '#b8e34c'], deep: ['#08283a', '#0d4440', '#14694a', '#2f9350', '#7fcb52'], lime: ['#1c5a3a', '#3f8f3a', '#7fc33c', '#bfe34a', '#f2f57a'], pink: ['#6b1f5c', '#b43a80', '#ee6aa3', '#ff9dc4', '#ffd7e6'], gold: ['#7a2b1c', '#c04a20', '#ee7f26', '#ffb437', '#ffe574'], blue: ['#12304f', '#1d4d70', '#2f7593', '#58a5b4', '#9cd6cf'], red: ['#5a1428', '#9a2333', '#d9413c', '#f4784c', '#ffb06a'] };

/* ---------- small sprites, cached as data URLs ---------- */
const SPR = {};
const spriteURL = (key, w, h, draw) => SPR[key] ||= (() => { const p = new Pix(w, h, 5); draw(p); return p.toCanvas().toDataURL(); })();
const spriteImg = (key, w, h, draw, k = PX, cls = '') => `<img class="pxa ${cls}" src="${spriteURL(key, w, h, draw)}" width="${w * k}" height="${h * k}" alt="" decoding="sync">`;

const HEADS = [
  { rows: ['...ww.ww...', '..wwwwwww..', '.wwswwwsww.', 'wwwwyyywwww', 'wswyyyoywsw', '.wwyyyoyww.', 'wswyyooywsw', 'wwwwoo.wwww', '.wwswwwsww.', '..wwwwwww..', '...ww.ww...'], pal: { w: '#ffffff', s: '#cfe0f2', y: '#ffd23e', o: '#f09a25' } },
  { rows: ['...rrrrr...', '..rrRRrrr..', '.rRRrrrRRr.', 'rrRrdddrRrr', 'rrrdkkkdrrr', 'rRrdkykdrRr', 'rRrdkkkdrrr', 'rrrrdddrrDr', '.rrRrrrrDD.', '..rrDDDDD..', '...DDDDD...'], pal: { r: '#ff4b3a', R: '#ff8a62', d: '#c21f33', D: '#cf2536', k: '#3a1230', y: '#ffd23e' } },
  { rows: ['.....v.....', '....vV.....', '....VvL....', '...vVvv....', '...VLvVv...', '..vVvVvL...', '...vVvVvv..', '..VvLvVv...', '..vVvVvVL..', '...vVvVv...', '....vvv....'], pal: { v: '#5b46d6', V: '#8a74f5', L: '#c6b8ff' } },
  { rows: ['..p..p..p..', '.pPp.P.pPp.', '.pPPpPpPPp.', '.pPPPPPPPp.', '.pPPLPLPPp.', '.pPLPPPLPd.', '.pPPPPPPPd.', '..pPPPPPd..', '..dpPPPdd..', '...ddddd...', '....ddd....'], pal: { p: '#ff5a9e', P: '#ff86b8', L: '#ffc4dc', d: '#d22f7a' } },
  { rows: ['...y.y.y...', '.y.yYyYy.y.', '.yYyYYYyYy.', '..YYbbbYYy.', 'yYYbBbBbYYy', '.yYbbBbbYy.', 'yYYbBbBbYYy', '..yYbbbYY..', '.yYyYYYyYy.', '.y.yYyYy.y.', '...y.y.y...'], pal: { y: '#ffb01f', Y: '#ffd93b', b: '#7a3b1e', B: '#a8582a' } },
  { rows: ['...bbbbb...', '..bBBBBbb..', '.bBBLLBBBb.', 'bBBLbbLBBbd', 'bBLbBBbLBbd', 'bBLbBybLBbd', 'bBBLbbLBBdd', '.bBBLLBBbd.', '.dbBBBBbdd.', '..ddbbbdd..', '...ddddd...'], pal: { b: '#28a9e8', B: '#5cc8fa', L: '#b9ecff', d: '#1677b8', y: '#ffe574' } },
];
const BUD = { rows: ['...p...', '..pPp..', '.pPPPp.', '.gpPpg.', 'ggpppgg', 'gGgpgGg', '.gGGGg.', '..ggg..'], pal: { g: '#2c8f3f', G: '#6fcf4a', p: '#ff7ab0', P: '#ffd0e2' } };
/* x, y is where the stem meets the ground. */
function drawFlower(p, i, open, x, y, tall = 12 + (i * 5) % 6) {
  for (let k = 0; k < tall; k++) { const b = Math.round(Math.sin(k / tall * 3) * (i % 2 ? 1 : -1)); p.set(x + b, y - k, '#1f7a3c'); p.set(x + b + 1, y - k, '#6fcf4a'); }
  p.sprite(['.gG', 'gGG', 'gg.'], { g: '#1f7a3c', G: '#6fcf4a' }, i % 2 ? x + 2 : x - 3, y - Math.round(tall * .45), !(i % 2));
  const H = HEADS[i % HEADS.length];
  if (open) p.sprite(H.rows, H.pal, x - 5, y - tall - 8); else p.sprite(BUD.rows, BUD.pal, x - 3, y - tall - 5);
}
const flowerTile = (i, open) => spriteImg(`fl${i % 6}${open}`, 19, 27, p => { p.sky(['#5cc4f4', '#c9f0fb'], 0, 21, 3); p.meadow(() => 20, LEAF.green.slice(1)); drawFlower(p, i, open, 9, 25, 12); }, PX, 'tile');

/* Weather for how the day felt, 1 to 5. */
const CL = ['....cccc.....', '...cCCCCcc...', '.ccCCCCCCCcc.', 'cCCCCCCCCCCCc', 'cCCCCCCCCCCCs', '.sssssssssss.'];
const WX = [
  p => { p.sprite(CL, { c: '#6d6ea8', C: '#8d8fc9', s: '#4b4a80' }, 1, 1); p.sprite(['..yy', '.yy.', 'yyyy', '..yy', '.yy.', '.y..'], { y: '#ffd23e' }, 6, 7); },
  p => { p.sprite(CL, { c: '#8fb6d6', C: '#b7d6ec', s: '#6590b5' }, 1, 1); for (const [x, y] of [[3, 8], [7, 8], [11, 8], [2, 11], [6, 11], [10, 11]]) { p.set(x, y, '#2a94e0'); p.set(x, y + 1, '#2a94e0'); } },
  p => p.sprite(CL, { c: '#c4d9e8', C: '#eef8fd', s: '#8fb0c8' }, 1, 4),
  p => { p.disc(10, 5, 4, '#ffc62e'); p.disc(9, 4, 2, '#ffe574'); p.sprite(CL, { c: '#c4d9e8', C: '#ffffff', s: '#8fb0c8' }, 0, 6); },
  p => { p.disc(7, 7, 4, '#ffb01f'); p.disc(6, 6, 3, '#ffd93b'); for (const [x, y] of [[7, 0], [7, 1], [7, 13], [7, 14], [0, 7], [1, 7], [13, 7], [14, 7], [2, 2], [12, 2], [2, 12], [12, 12], [3, 3], [11, 3], [3, 11], [11, 11]]) p.set(x, y, '#ff9a1f'); },
];
const wx = (m, k = 2) => spriteImg('wx' + m, 15, 15, WX[m - 1], k, 'wx');

/* Pressed leaves: drawn as shapes, then snapped to the pixel grid. */
const LEAVES = [
  'M0-34C16-22 18 2 0 22C-18 2-16-22 0-34Z', 'M0-32C8-30 6-22 14-22C12-14 20-10 14-4C16 4 8 6 8 14L0 22L-8 14C-8 6-16 4-14-4C-20-10-12-14-14-22C-6-22-8-30 0-32Z',
  'M0-26C20-34 28-8 0 22C-28-8-20-34 0-26Z', 'M0-36C9-18 9 6 0 22C-9 6-9-18 0-36Z', 'M0-34L6-20L18-24L13-10L24-4L11 3L13 14L0 11L-13 14L-11 3L-24-4L-13-10L-18-24L-6-20Z',
];
const LEAFC = [LEAF.green, LEAF.gold, LEAF.red, LEAF.pink, LEAF.lime, LEAF.blue];
function leaf(seed, k = PX) {
  const a = seed % LEAVES.length, c = seed % LEAFC.length, tilt = (seed >> 3) % 3 - 1;
  return spriteImg(`leaf${a}.${c}.${tilt}`, 24, 30, p => {
    const cv = document.createElement('canvas'); cv.width = 24; cv.height = 30; const x = cv.getContext('2d'); x.translate(12, 15); x.rotate(tilt * .22); x.scale(.4, .4); x.fill(new Path2D(LEAVES[a]));
    const m = x.getImageData(0, 0, 24, 30).data, pal = LEAFC[c], on = (i, j) => i >= 0 && j >= 0 && i < 24 && j < 30 && m[(j * 24 + i) * 4 + 3] > 110, cs = Math.cos(tilt * .22), sn = Math.sin(tilt * .22);
    for (let j = 0; j < 30; j++) for (let i = 0; i < 24; i++) if (on(i, j)) { const u = i - 11.5, v = j - 14.5, X = u * cs + v * sn, Y = -u * sn + v * cs, edge = !on(i + 1, j) || !on(i, j + 1), vein = Math.abs(X) < .6 || Math.abs((Y + Math.abs(X) * .7 + 40) % 5) < .8; p.set(i, j, edge ? pal[1] : vein ? pal[4] : pal[X < 0 ? 3 : 2]); }
    for (let t = 6; t < 14; t++) p.set(11.5 - sn * t, 14.5 + cs * t, pal[1]);
  }, k, 'leaf');
}
const bottle = f => spriteImg('btl' + Math.round(f * 17), 16, 25, p => {
  p.sprite(['.....kkkkkk.....', '.....kbbbbk.....', '.....kkkkkk.....', '......kwwk......', '.....kwwwwk.....', '...kkwwwwwwkk...', '..kwwwwwwwwwwk..', ...Array(16).fill('.kwwwwwwwwwwwwk.'), '..kwwwwwwwwwwk..', '...kkkkkkkkkk...'], { k: '#12324a', b: '#ff6f59', w: '#e6f6fb' }, 0, 0);
  const top = 24 - Math.round(f * 17), w = C('#e6f6fb'); for (let y = top; y < 24; y++) for (let x = 0; x < 16; x++) if (p.get(x, y) === w) p.set(x, y, y === top ? '#b9ecff' : x < 5 ? '#5cc8fa' : '#28a9e8');
});
const envelope = ready => spriteImg('env' + ready, 24, 17, p => { p.rect(0, 0, 24, 17, '#8a4b2c'); p.rect(1, 1, 22, 15, '#ffe2a8'); for (let i = 0; i < 11; i++) { p.set(1 + i, 1 + i * .8, '#c98a4b'); p.set(22 - i, 1 + i * .8, '#c98a4b'); } if (!ready) { p.disc(11, 9, 3, '#e23b4e'); p.disc(12, 9, 3, '#e23b4e'); p.set(10, 8, '#ff9aa5'); } }, PX);
/* Progress rings and the focus dial, drawn on the same grid. */
function ringPix(vals) {
  return spriteImg('ring' + vals.map(v => Math.round(v * 48)), 41, 41, p => vals.forEach((v, i) => { const R = 19 - i * 5.5; for (let y = 0; y < 41; y++) for (let x = 0; x < 41; x++) { const u = x - 20, w = y - 20, d = Math.hypot(u, w); if (d <= R + .4 && d > R - 3.4) { const a = (Math.atan2(u, -w) / 6.2832 + 1) % 1; p.set(x, y, v > 0 && a <= v ? [['#1f9a4d', '#6fcf4a'], ['#f0901f', '#ffd23e'], ['#1b86cf', '#5cc8fa']][i][d > R - 1.4 ? 1 : 0] : FAINT); } } }), PX);
}
const FAINT = 0x44a08a70;                                // see-through grey-blue, so it suits day and night
const dialURL = f => { const n = Math.round(f * 60); return spriteURL('dial' + n, 47, 47, p => { for (let y = 0; y < 47; y++) for (let x = 0; x < 47; x++) { const u = x - 23, w = y - 23, d = Math.hypot(u, w); if (d > 23.3 || d < 18.6) continue; const a = (Math.atan2(u, -w) / 6.2832 + 1) % 1; p.set(x, y, n && a * 60 < n ? (d > 21.4 ? '#ffd23e' : d > 20 ? '#ffab2e' : '#f0801f') : FAINT); } for (let i = 0; i < 12; i++) p.set(23 + Math.sin(i * .5236) * 16, 23 - Math.cos(i * .5236) * 16, '#ff5a4a'); }); };
