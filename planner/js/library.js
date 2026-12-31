/* The Books page: genres, spines, covers, the bookcase and the moonlit library above it. */
const BSTATE = [['reading', 'Reading now'], ['done', 'Read'], ['next', 'Want to read']];
/* Each genre has a spine color (dark, main, light) and a 7 by 7 emblem. */
const GENRES = {
  'Economics': [['#0b4a3a', '#14705a', '#3fb58a'], '..ccc..,.cyyyc.,cyyKyyc,cyKyyyc,cyyKyyc,.cyyyc.,..ccc..'],
  'Self help': [['#8a3208', '#b84a12', '#f0883a'], '...y...,.y.y.y.,..yyy..,yyyYyyy,..yyy..,.y.y.y.,...y...'],
  'Fantasy': [['#3d1f78', '#6233ad', '#a176ec'], '...w...,...w...,...w...,...w...,.yyyyy.,...o...,...y...'],
  'Science fiction': [['#0f3478', '#1b55b5', '#5aa0f5'], '...w...,..www..,..wbw..,..www..,.rwwwr.,.r.o.r.,...y...'],
  'Fiction': [['#7a1230', '#ad1f45', '#ec5f7f'], '.....ww,...www.,..wwww.,.wwww..,.www...,.w.....,y......'],
  'Mystery': [['#20264a', '#39427a', '#7682c9'], '.yy....,y..y...,y..y...,.yy....,..y....,..yy...,..y.y..'],
  'History': [['#5a3418', '#80502a', '#c98f52'], '.yyyyy.,..y.y..,..y.y..,..y.y..,..y.y..,.yyyyy.,yyyyyyy'],
  'Biography': [['#7a1f66', '#a33089', '#e577c9'], '..www..,..www..,..www..,...w...,.wwwww.,wwwwwww,wwwwwww'],
  'Science': [['#0a5560', '#0f7686', '#48c4cf'], '..www..,...w...,...w...,..w.w..,.wgggw.,wgggggw,wwwwwww'],
  'Philosophy': [['#4a4a10', '#6b6a1a', '#b8b548'], '.......,..www..,.w.K.w.,w.KKK.w,.w.K.w.,..www..,.......'],
};
const PLAINBOOK = [['#3f3a4a', '#5f586e', '#9d95b0'], '...y...,...y...,yyyyyyy,.yyyyy.,..yyy..,.yy.yy.,.y...y.'];
const EMBPAL = { y: '#ffd23e', Y: '#fff0a0', w: '#fff6dc', o: '#ff9a3f', r: '#ff5a4a', b: '#5cc8fa', g: '#7fe05a', c: '#f0a52e', K: '#2a1a3a' };
const sumStr = s => [...s].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const genreArt = g => GENRES[g] || (g ? [Object.values(GENRES)[sumStr(g) % 10][0], PLAINBOOK[1]] : PLAINBOOK);
const allGenres = () => [...new Set([...Object.keys(GENRES).filter(g => !(cfg().noGenres || []).includes(g)), ...(cfg().genres || []), ...L('books').map(b => b.genre).filter(Boolean)])];
const emblem = (p, rows, x, y, k = 1) => rows.split(',').forEach((r, j) => [...r].forEach((c, i) => { if (EMBPAL[c]) p.rect(x + i * k, y + j * k, k, k, EMBPAL[c]); }));

/* Thicker books for more pages; height and trim vary by title so a shelf looks lived in. */
const bookSize = b => { const n = sumStr(b.title); return { w: clamp(Math.round(11 + (b.pages || 260) / 80), 14, 20), h: 54 + n % 11 }; };
/* A title on a spine gets two lines; what doesn't fit ends in an ellipsis. */
function spineTitle(b) {
  const room = Math.floor((bookSize(b).h * PX - 76) / 7.4), out = ['']; let cut = false;
  for (const word of b.title.split(/\s+/)) { const line = out.at(-1), next = line ? line + ' ' + word : word; if (next.length <= room) out[out.length - 1] = next; else if (!line) { out[out.length - 1] = word.slice(0, room - 1) + '…'; cut = true; break; } else if (out.length < 2) out.push(word.length <= room ? word : word.slice(0, room - 1) + '…'); else { cut = true; break; } }
  if (cut && !out.at(-1).endsWith('…')) out[out.length - 1] = out.at(-1).slice(0, room - 1).trimEnd() + '…';
  return out.map(esc).join('<br>');
}
const MARK = {
  reading: ['rrr', 'rRr', 'rRr', 'rRr', 'rRr', 'r.r'], done: ['..y..', 'yyYyy', '.yYy.', 'yy.yy'], next: ['www', 'wkw', 'www', '.w.'],
};
const MARKPAL = { r: '#ff3b4a', R: '#ff8a8a', y: '#ffd23e', Y: '#fff6b8', w: '#fff6dc', k: '#7a4a2a' };
function spine(b) {
  const { w, h } = bookSize(b), [pal, em] = genreArt(b.genre), v = sumStr(b.title + 'x') % 4, st = b.state || 'next';
  return spriteImg(`sp${w}.${h}.${b.genre || ''}.${v}.${st}`, w, h + 3, p => {
    const [d, m, l] = v % 2 ? pal : [pal[0], mix(pal[1], pal[0], .32), pal[2]], T = 3;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) p.set(x, T + y, x === 0 || x === w - 1 || y === 0 || y === h - 1 ? mix(d, '#0a0618', .45) : x === 1 ? l : x > w - 4 ? d : hash(x + v * 9, y >> 1) > .93 ? mix(m, l, .25) : m);
    const gold = v === 2 ? '#d9d2ec' : '#ffc94a', band = y => { p.rect(1, T + y, w - 2, 1, gold); }; band(3); band(5); band(h - 5); if (v > 1) band(h - 7);
    emblem(p, em, Math.floor((w - 7) / 2), T + h - 16);
    if (st === 'reading') p.sprite(MARK.reading, MARKPAL, w - 6, 0); if (st === 'done') p.sprite(MARK.done, MARKPAL, w - 7, 0);
    if (st === 'next') { p.rect(3, 0, 5, 5, '#fff6dc'); p.rect(4, 1, 3, 1, '#c98a4b'); p.rect(4, 3, 2, 1, '#c98a4b'); }
  });
}
const markIcon = st => spriteImg('mk' + st, 7, 7, p => { if (st === 'next') { p.rect(1, 0, 5, 7, '#c98a4b'); p.rect(2, 1, 3, 5, '#fff6dc'); p.rect(2, 2, 3, 1, '#c98a4b'); p.rect(2, 4, 2, 1, '#c98a4b'); } else p.sprite(MARK[st], st === 'done' ? { y: '#e08a00', Y: '#ffc62e' } : { r: '#d11f33', R: '#ff6a6a' }, st === 'done' ? 1 : 2, st === 'done' ? 1 : 0); }, 2);
const cover = b => spriteImg(`cv${b.genre || ''}.${sumStr(b.title) % 3}`, 46, 64, p => {
  const [[d, m, l], em] = genreArt(b.genre), v = sumStr(b.title) % 3;
  for (let y = 0; y < 64; y++) for (let x = 0; x < 46; x++) p.set(x, y, x > 43 ? (y % 2 ? '#fff6dc' : '#e0cfa8') : x < 4 ? d : hash(x, y) > .95 ? mix(m, l, .3) : mix(m, d, Math.floor(y / 16) * .13));
  p.rect(4, 0, 1, 64, mix(d, '#0a0618', .5)); for (const [x, y, w, h] of [[7, 3, 34, 1], [7, 60, 34, 1], [7, 3, 1, 58], [40, 3, 1, 58]]) p.rect(x, y, w, h, '#ffc94a');
  if (v) for (const [x, y] of [[8, 4], [38, 4], [8, 58], [38, 58]]) p.rect(x, y, 2, 2, l); emblem(p, em, 17, 37, 2);
}, PX, 'cvr');

/* ---------- things that live between the books: each stands on y ---------- */
const candle = (p, x, y, h = 9) => { p.rect(x - 1, y - 2, 6, 2, '#b07a2a'); p.rect(x, y - 3, 4, 1, '#ffd27a'); p.rect(x + 1, y - 3 - h, 2, h, '#fff0c9'); p.rect(x + 2, y - 3 - h, 1, h, '#e0b98a'); p.set(x, y - h, '#fff0c9'); return [x + 1, y - 5 - h]; };
const DECOR = {
  candle: [7, (p, x, y) => candle(p, x + 1, y, 10)], candles: [19, (p, x, y) => [candle(p, x + 1, y, 6), candle(p, x + 7, y, 12), candle(p, x + 13, y, 8)]],
  globe: [17, (p, x, y) => { p.rect(x + 4, y - 2, 9, 2, '#8a4b2c'); p.rect(x + 7, y - 5, 3, 3, '#c98a4b'); p.disc(x + 8, y - 13, 7, '#1b86cf'); p.disc(x + 7, y - 14, 5, '#3fb0f0'); p.clump(x + 6, y - 15, 3, 3, ['#1f8a43', '#4fbb47', '#93de50'], { size: 1 }); p.clump(x + 11, y - 10, 2, 3, ['#1f8a43', '#4fbb47'], { size: 1 }); for (let i = -8; i <= 8; i++) p.set(x + 8 + Math.round(Math.sqrt(66 - i * i) * .98) + (i < 0 ? 0 : 0), y - 13 + i, '#ffc94a'); }],
  hourglass: [11, (p, x, y) => { p.rect(x, y - 2, 10, 2, '#a5613c'); p.rect(x, y - 19, 10, 2, '#a5613c'); for (let i = 0; i < 15; i++) { const q = Math.round(1 + Math.abs(i - 7) * .5); for (let k = -q; k < q; k++) p.set(x + 5 + k, y - 17 + i, i < 7 ? (i > 3 ? '#ffc94a' : '#cfeaf5') : i > 10 ? '#ffc94a' : k === 0 ? '#ffc94a' : '#cfeaf5'); } p.rect(x, y - 17, 1, 15, '#e09a57'); p.rect(x + 9, y - 17, 1, 15, '#7a4530'); }],
  plant: [15, (p, x, y) => { p.rect(x + 4, y - 7, 8, 7, '#c9573a'); p.rect(x + 3, y - 8, 10, 2, '#f08a5a'); p.rect(x + 10, y - 6, 2, 6, '#9a3528'); p.clump(x + 8, y - 14, 7, 6, LEAF.green, { size: 1.4 }); for (const [a, b] of [[1, 5], [14, 6]]) for (let i = 0; i < b; i++) p.set(x + a, y - 11 + i, i % 2 ? '#63bf3f' : '#2c8f3f'); }],
  orb: [15, (p, x, y) => { p.rect(x + 3, y - 3, 9, 3, '#ffc94a'); p.rect(x + 4, y - 4, 7, 1, '#b07a2a'); p.disc(x + 7, y - 10, 6, '#6a42d8'); p.disc(x + 6, y - 11, 4, '#a176ec'); p.disc(x + 5, y - 13, 1, '#ffffff'); p.set(x + 9, y - 8, '#5cf0e0'); p.set(x + 10, y - 11, '#ff9dc4'); }],
  stack: [23, (p, x, y) => { [['#14705a', 0, 22], ['#ad1f45', 2, 19], ['#1b55b5', 1, 17], ['#f0a52e', 4, 14]].forEach(([c, o, w], i) => { const Y = y - 4 - i * 4; p.rect(x + o, Y, w, 4, c); p.rect(x + o, Y, w, 1, mix(c, '#ffffff', .35)); p.rect(x + o + w - 2, Y + 1, 2, 2, '#fff0c9'); p.rect(x + o + 3, Y, 1, 4, '#ffd27a'); }); }],
  cat: [25, (p, x, y) => p.sprite(['...o...o...............', '...oo.oo...............', '...ooooo....ooooooo....', '..oookook.oooOooOoooo..', '..oowwwoooooOooOooOooo.', '..ooowoooooOooOooOooooo', '...oooooooooooooooooooo', '....ooooowwoooooooooooo', '...wwoooooooooooooooow.', '..oooooooooooooooooww..'], { o: '#ff9a3f', O: '#d9661f', w: '#fff0dc', k: '#3a1f2b' }, x + 1, y - 10)],
  quill: [13, (p, x, y) => { p.rect(x + 1, y - 6, 8, 6, '#26327a'); p.rect(x + 2, y - 8, 6, 2, '#4a5fc0'); p.rect(x + 2, y - 5, 1, 3, '#8fa8ff'); for (let i = 0; i < 15; i++) { p.set(x + 5 + i * .4, y - 9 - i, '#c9dcea'); if (i > 4) { p.set(x + 6 + i * .4, y - 9 - i, '#ffffff'); p.set(x + 7 + i * .4, y - 9 - i, i % 3 ? '#ffffff' : '#c9dcea'); p.set(x + 4 + i * .4, y - 8 - i, '#9fb8cc'); } } }],
  potion: [11, (p, x, y) => { p.disc(x + 5, y - 5, 4, '#1f9a8a'); p.disc(x + 4, y - 5, 3, '#4ff0c4'); p.rect(x + 4, y - 13, 3, 5, '#cfeaf5'); p.rect(x + 3, y - 14, 5, 2, '#a5613c'); p.set(x + 3, y - 7, '#ffffff'); p.set(x + 6, y - 4, '#c9fff0'); }],
  owl: [13, (p, x, y) => p.sprite(['.b.......b.', '.bb.....bb.', '.bbbbbbbbb.', 'bbwwbbbwwbb', 'bwykwbwykwb', 'bbwwbobwwbb', '.bbbbobbbb.', '.bBtBtBtBb.', 'bbtBtBtBtbb', 'bbBtBtBtBbb', '.bbBtBtBbb.', '..bbbbbbb..', '...o...o...'], { b: '#7a4a2a', B: '#d9a57a', t: '#a5705f', w: '#fff6dc', y: '#ffc62e', k: '#1a1020', o: '#ff9a3f' }, x + 1, y - 13)],
};
const DECOR_ORDER = ['candle', 'globe', 'cat', 'hourglass', 'candles', 'plant', 'orb', 'stack', 'candle', 'owl', 'quill', 'potion'];

/* ---------- the bookcase: sizes in art pixels ---------- */
const CASE = { side: 10, top: 40, row: 82, board: 9, base: 10 };
const WOOD = ['#3a1a1c', '#5a2a22', '#7d3f2a', '#a5613c', '#d98f52', '#ffc07a'];
function drawCase(p, { rows, decor }) {
  const { w, h } = p, { side, top, row, board, base } = CASE, at = [], grain = (x, y, a = 2) => WOOD[clamp(a + Math.floor((noise(x / 13, y / 1.7) - .5) * 2.6 + .5), 0, 5)];
  p.rect(0, 0, w, h, '#171232'); for (let i = 0; i < w / 5; i++) p.set(p.r() * w, p.r() * (top - 14), p.r() > .6 ? '#4a5fc0' : '#2f3670');
  /* cornice */
  for (let y = top - 16; y < top; y++) { const j = y - top + 16, inset = j < 3 ? 0 : j < 6 ? 2 : j < 12 ? 5 : 3; for (let x = inset; x < w - inset; x++) p.set(x, y, j === 0 || j === 12 ? WOOD[5] : j === 2 || j === 5 || j === 15 ? WOOD[0] : j > 5 && j < 12 ? ((x + 2) % 8 < 4 && j < 10 ? WOOD[4] : WOOD[1]) : grain(x, y, 3)); }
  const m = Math.round(w / 2); p.rect(m - 15, top - 21, 30, 17, WOOD[1]); p.rect(m - 14, top - 20, 28, 15, '#7d3f2a'); p.rect(m - 14, top - 20, 28, 1, WOOD[5]); p.sprite(['.wwwww...wwwww.', 'wwwwwww.wwwwwww', 'wkkkkkwywkkkkkw', 'wwwwwwwywwwwwww', 'wkkkkwwywwkkkkw', 'wwwwwwwywwwwwww', '.wwwwwwywwwwww.', '......yyy......'], { w: '#fff0c9', k: '#c98a4b', y: '#ffc62e' }, m - 7, top - 17);
  /* shelves */
  for (let r = 0; r < rows; r++) {
    const y0 = top + r * row, yb = y0 + row - board;
    for (let y = y0; y < yb; y++) for (let x = side; x < w - side; x++) { const d = y - y0, e = Math.min(x - side, w - side - 1 - x); let c = (x - side) % 23 === 0 ? '#1a0e20' : noise(x / 6, y / 14) > .58 ? '#35202f' : '#2b1927'; if (d < 5 || e < 3) c = '#150b1b'; else if (d < 8 && dith(x, y) > .5) c = '#1c1020'; p.set(x, y, c); }
    for (let y = yb; y < yb + board; y++) for (let x = side - 1; x < w - side + 1; x++) { const j = y - yb; p.set(x, y, j === 0 ? WOOD[5] : j === 1 ? WOOD[4] : j === board - 1 ? WOOD[0] : j === board - 2 ? WOOD[1] : grain(x, y)); }
  }
  /* sides and foot */
  for (const s of [0, w - side]) for (let y = top; y < h; y++) for (let x = 0; x < side; x++) { const k = s ? side - 1 - x : x; p.set(s + x, y, k === 0 || k === side - 1 ? WOOD[0] : k === 1 ? WOOD[4] : k === 4 || k === 6 ? WOOD[1] : k === 5 ? WOOD[4] : grain(x * 3 + s, y / 6, 2)); }
  for (let r = 0; r <= rows; r++) for (const s of [0, w - side]) { const y = top + r * row - (r ? board : 0); p.rect(s, y, side, 7, WOOD[2]); p.rect(s, y, side, 1, WOOD[5]); p.rect(s, y + 6, side, 1, WOOD[0]); p.rect(s + side / 2 - 1, y + 2, 2, 3, '#ffc62e'); }
  for (let y = h - base; y < h; y++) for (let x = 0; x < w; x++) { const j = y - h + base; p.set(x, y, j === 0 ? WOOD[5] : j === 1 ? WOOD[4] : j > base - 3 ? WOOD[0] : grain(x, y)); }
  /* on top of the case, then on the shelves; candles light what is around them */
  const put = (k, x, y) => { const f = DECOR[k][1](p, x, y); if (f) at.push(...(Array.isArray(f[0]) ? f : [f])); }, T = top - 16;
  put('candles', 6, T); put('candles', w - 25, T); if (w > 200) { put('stack', w * .2, T); put('globe', w * .32, T); put('owl', w * .65, T); put('plant', w * .8, T); }
  for (const [k, x, r] of decor) put(k, x, top + r * row + row - board);
  for (const [cx, cy] of at) for (let y = -26; y <= 26; y++) for (let x = -34; x <= 34; x++) { const q = Math.hypot(x / 1.3, y); const ed = Math.min(1, Math.min(cx + x, w - 1 - cx - x, cy + y + 3) / 16); if (q < 26 && ed > 0) p.blend(cx + x, cy + y, '#ff9a3f', (q < 7 ? .26 : q < 14 ? .16 : q < 20 ? .1 : .05) * ed); }
  return { move: 'candles', at };
}

/* The library itself: a tall window, the moon, and someone's desk. */
SCENES.books = p => {
  const { w, h } = p, m = Math.round(w * .68), fl = Math.round(h * .8), at = [];
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const r = Math.floor(y / 6), o = r % 2 * 7; p.set(x, y, y % 6 === 0 || (x + o) % 14 === 0 ? '#141a3e' : ['#232c5e', '#2a3570', '#323f80'][Math.floor(hash(Math.floor((x + o) / 14), r) * 3)]); }
  const books = ['#6233ad', '#1b55b5', '#ad1f45', '#d98a3a', '#e0c08a', '#14705a', '#8a5a3c', '#b84a12', '#4a4a8a'];
  const stackCase = (x0, x1) => { x0 = Math.round(x0); x1 = Math.round(x1); p.rect(x0, 0, x1 - x0, fl, '#1c0f22'); for (let y = 13; y < fl + 4; y += 15) { for (let x = x0 + 3; x < x1 - 4;) { const bw = 2 + Math.floor(p.r() * 4), bh = 8 + Math.floor(p.r() * 5), c = books[Math.floor(p.r() * books.length)]; if (p.r() > .07) { p.rect(x, y - bh, Math.min(bw, x1 - 3 - x), bh, c); p.rect(x, y - bh, 1, bh, mix(c, '#ffffff', .25)); if (bw > 2) { p.rect(x + bw - 1, y - bh, 1, bh, mix(c, '#0a0618', .5)); p.rect(x + 1, y - bh + 2, bw - 2, 1, '#ffd27a'); } } x += bw; } p.rect(x0, y, x1 - x0, 1, WOOD[4]); p.rect(x0, y + 1, x1 - x0, 1, WOOD[1]); } for (const s of [x0, x1 - 3]) { p.rect(s, 0, 3, fl, WOOD[2]); p.rect(s, 0, 1, fl, WOOD[4]); p.rect(s + 2, 0, 1, fl, WOOD[0]); } };
  const gap = Math.min(w * .12, 40); for (let x = m - gap; x > -10; x -= 58) stackCase(x - 58, x); for (let x = m + gap; x < w + 10; x += 58) stackCase(x, x + 58);
  /* window */
  const ww = 16, wt = Math.round(h * .07), wb = Math.round(h * .6), arch = x => wt + Math.round((Math.abs(x) / ww) ** 1.8 * ww * 1.05);
  for (let x = -ww - 3; x <= ww + 3; x++) for (let y = Math.max(0, arch(x * ww / (ww + 3)) - 3); y < wb + 3; y++) p.set(m + x, y, '#4a5fc0');
  for (let x = -ww; x <= ww; x++) for (let y = Math.max(1, arch(x)); y < wb; y++) p.set(m + x, y, mix('#16246e', '#2f6fe0', clamp((y - wt) / (wb - wt) + (dith(x + 40, y) - .5) * .2, 0, 1)));
  for (let i = 0; i < 26; i++) { const x = (p.r() - .5) * ww * 2, y = wt + p.r() * (wb - wt); if (y > arch(x) + 1) p.set(m + x, y, '#cfe0ff'); }
  for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) if (x * x + y * y < 80) p.blend(m + 5 + x, h * .24 + y, '#cfe0ff', .22); p.disc(m + 5, h * .24, 6, '#fff6dc'); p.disc(m + 7, h * .24 + 2, 1, '#d9d2c0'); p.set(m + 3, h * .24 - 2, '#d9d2c0'); p.set(m + 4, h * .24 + 3, '#d9d2c0');
  p.rect(m, wt - 1, 1, wb - wt + 1, '#0f1640'); for (let y = wt + 12; y < wb; y += 11) p.rect(m - ww, y, ww * 2 + 1, 1, '#0f1640'); p.rect(m - ww - 4, wb, ww * 2 + 9, 3, '#6f8cf0');
  /* floor with the window's light on it */
  for (let y = fl; y < h; y++) for (let x = 0; x < w; x++) { const d = y - fl, lit = Math.abs(x - m + 6) < 20 + d * 1.6 && Math.abs(x - m + 6) > 1; p.set(x, y, (x + d) % 26 === 0 || d % 6 === 0 ? '#2a1838' : lit ? ['#2f6fe0', '#3f86f0'][hash(x >> 2, y) > .6 ? 1 : 0] : ['#4a2c4a', '#553350'][hash(x >> 3, y) > .5 ? 1 : 0]); }
  /* darken by distance, then let the moon and the candles back in */
  for (let y = 0; y < fl; y++) for (let x = 0; x < w; x++) if (Math.abs(x - m) > ww + 4 || y > wb + 3) p.blend(x, y, '#0d1238', .34);
  for (let y = wb + 3; y < h; y++) for (let x = -ww - (y - wb) * .5; x < ww + (y - wb) * .2; x++) p.blend(m + x, y, '#6fb0ff', .17);
  const small = w < 200, dx = m - 27, dy = Math.round(h * .74), dw = 56;
  p.rect(dx - 2, dy, dw + 4, 3, WOOD[4]); p.rect(dx - 2, dy, dw + 4, 1, WOOD[5]); p.rect(dx, dy + 3, dw, 5, WOOD[2]); p.rect(dx, dy + 7, dw, 1, WOOD[0]); for (const x of [dx + 1, dx + dw - 6]) { p.rect(x, dy + 8, 5, h - dy, WOOD[2]); p.rect(x, dy + 8, 1, h - dy, WOOD[4]); } p.rect(dx + 22, dy + 4, 11, 3, WOOD[1]); p.rect(dx + 27, dy + 5, 2, 1, '#ffc62e');
  at.push(candle(p, dx + 3, dy, 9)); p.sprite(['.wwwwww.wwwwww.', 'wkkkkkwwwkkkkkw', 'wwwwwwwkwwwwwww', 'cccccccccccccccc'], { w: '#fff6dc', k: '#c98a4b', c: '#ad1f45' }, dx + 13, dy - 4); DECOR.cat[1](p, dx + 31, dy);
  if (!small) { DECOR.globe[1](p, m + gap + 14, h - 3); DECOR.stack[1](p, m - gap - 34, h - 2); at.push(candle(p, m - gap - 24, h - 18, 7), candle(p, w * .95, h * .32 + 1, 6)); } at.push(candle(p, m + gap + 38, h - 3, 12));
  for (const [cx, cy] of at) for (let y = -32; y <= 32; y++) for (let x = -44; x <= 44; x++) { const q = Math.hypot(x / 1.4, y); if (q < 32) p.blend(cx + x, cy + y, '#ff9a3f', q < 8 ? .3 : q < 16 ? .2 : q < 24 ? .12 : .06); }
  return { move: 'candles', at };
};
MOVES.candles = { n: 34, f: (x, t, s, w, h, i, at) => {
  if (i < at.length) { const [X, y] = at[i], k = Math.floor(t * 5 + i * 1.7) % 3; return [[X, y + 1, '#fff6d0'], [X + 1, y + 1, '#ffe07a'], [X, y, '#ffe07a'], [X + 1, y, '#ffd23e'], [X + (k === 1 ? 1 : 0), y - 1, '#ffb437'], ...(k ? [[X + (k === 2 ? 1 : 0), y - 2, '#ff7a2f']] : [])]; }
  const [cx, cy] = at[i % at.length], k = (s + t * .11) % 1; return Math.sin(t * 2 + i) > -.3 ? [[cx + Math.sin(t * .6 + i * 2) * 9 + (x - .5) * 10, cy - 3 - k * 24, k < .6 ? '#ffd27a' : '#c98a4b']] : [];
} };

/* ---------- the page ---------- */
Object.assign(V, { bstate: '', bgenre: '', bsort: 'genre', bookQ: '' });
const BSORT = [['genre', 'By genre'], ['state', 'By reading status'], ['author', 'By author, A to Z'], ['title', 'By title, A to Z'], ['rating', 'By my rating']];
const surname = a => (a || '~').trim().split(/\s+/).at(-1).toLowerCase(), plainTitle = t => t.toLowerCase().replace(/^(the|a|an)\s+/, '');
/* Books in the order they stand, as [label, books] groups. */
function bookGroups(list) {
  const byT = (a, b) => plainTitle(a.title).localeCompare(plainTitle(b.title)), order = { reading: 0, done: 1, next: 2 }, byS = (a, b) => order[a.state] - order[b.state] || byT(a, b);
  const split = (keys, of, name) => keys.map(k => [name(k), list.filter(b => of(b) === k).sort(byS)]).filter(g => g[1].length);
  if (V.bsort === 'state') return split(BSTATE.map(s => s[0]), b => b.state || 'next', k => BSTATE.find(s => s[0] === k)[1]);
  if (V.bsort === 'rating') return split([5, 4, 3, 2, 1, 0], b => +b.rating || 0, k => k ? plural(k, 'star') : 'Not rated');
  if (V.bsort === 'author') return [['Authors, A to Z', [...list].sort((a, b) => surname(a.author).localeCompare(surname(b.author)) || byT(a, b))]].filter(g => g[1].length);
  if (V.bsort === 'title') return [['Titles, A to Z', [...list].sort(byT)]].filter(g => g[1].length);
  return split([...allGenres(), ''], b => b.genre || '', k => k || 'No genre yet');
}
/* Lay the groups along the shelves. A group stays together when it fits, and runs on to the next shelf when it doesn't. */
function shelve(groups, inner) {
  const items = [], tags = [], free = []; let r = 0, x = 3;
  const wrap = () => { free.push([r, x]); r++; x = 3; };
  for (const [label, bs] of groups) {
    const need = Math.max(sum(bs.map(b => bookSize(b).w + 1)), Math.ceil(label.length * 2.7) + 10);
    if (x > 3 && x + need > inner) wrap();
    let from = x; const tag = more => tags.push({ label, r, x: from, w: Math.max(x - from, 0), more });
    let more = false;
    for (const b of bs) { const { w } = bookSize(b); if (x + w > inner - 2 && x > 3) { tag(more); wrap(); from = x; more = true; } items.push({ b, r, x, w }); x += w + 1; }
    tag(more); x = Math.max(x, from + (more ? 0 : need)) + 9;
  }
  const slot = 15; if (x + slot > inner - 2) wrap(); const add = { r, x }; x += slot + 7; free.push([r, x]);
  const rows = Math.max(inner < 160 ? 3 : 4, r + 1); while (r < rows - 1) { r++; free.push([r, inner < 160 ? 8 : 14 + r * 11 % 30]); }
  /* fill what is left with things worth looking at */
  const decor = []; let n = 0;
  for (const [row, x0] of free) { let X = x0 + 4; for (let i = 0; i < 9; i++) { let k = DECOR_ORDER[n % DECOR_ORDER.length]; if (k === 'cat' && decor.some(d => d[0] === 'cat')) k = DECOR_ORDER[++n % DECOR_ORDER.length]; const w = DECOR[k][0]; if (X + w > inner - 4) break; decor.push([k, X + CASE.side, row]); n++; X += w + 16 + sumStr(k + row + i) % 34; } }
  return { items, tags, add, rows, decor };
}
function vBooks() {
  const all = L('books').sort((a, b) => (a.order || 0) - (b.order || 0)), y = String(cfg().year), n = all.filter(b => b.state === 'done' && b.finished?.startsWith(y)).length, q = V.bookQ.trim().toLowerCase();
  const gs = allGenres().filter(g => all.some(b => b.genre === g)), none = all.filter(b => !b.genre).length;
  if (V.bgenre && V.bgenre !== '-' && !gs.includes(V.bgenre)) V.bgenre = ''; if (V.bgenre === '-' && !none) V.bgenre = '';
  const inG = b => !V.bgenre || (V.bgenre === '-' ? !b.genre : b.genre === V.bgenre), inS = b => !V.bstate || (b.state || 'next') === V.bstate, inQ = b => !q || [b.title, b.author, b.genre, b.note].some(t => t?.toLowerCase().includes(q));
  const list = all.filter(b => inG(b) && inS(b) && inQ(b)), pad = clamp(innerWidth * .024, 16, 32), W = Math.floor((Math.min(main.clientWidth || innerWidth, 1560) - pad * 2) / PX), inner = W - CASE.side * 2;
  const { items, tags, add, rows, decor } = shelve(bookGroups(list), inner), H = CASE.top + rows * CASE.row + CASE.base, px = v => v * PX + 'px', floor = r => CASE.top + r * CASE.row + CASE.row - CASE.board;
  const chip = (on, a, v, label, count) => `<button type="button" class="chip ${on ? 'on' : ''}" aria-pressed="${on}" data-a="${a}" data-v="${esc(v)}">${label} <b>${count}</b></button>`;
  return head('My library', `${n} of ${cfg().books} read in ${y}${all.length ? `, ${all.filter(b => b.state === 'reading').length} on the go, ${all.filter(b => (b.state || 'next') === 'next').length} waiting` : ''}`, btn('Add a book', 'newBook', 'light')) +
  `<section class="sheet lib"><div class="chips">${chip(!V.bstate, 'bstate', '', 'All books', all.filter(inG).length)}${BSTATE.map(([k, l]) => chip(V.bstate === k, 'bstate', k, markIcon(k) + l, all.filter(b => inG(b) && (b.state || 'next') === k).length)).join('')}</div>
   ${gs.length ? `<div class="chips">${chip(!V.bgenre, 'bgenre', '', 'All genres', all.filter(inS).length)}${gs.map(g => chip(V.bgenre === g, 'bgenre', g, `<i style="background:${genreArt(g)[0][1]}"></i>${esc(g)}`, all.filter(b => b.genre === g && inS(b)).length)).join('')}${none ? chip(V.bgenre === '-', 'bgenre', '-', 'No genre yet', all.filter(b => !b.genre && inS(b)).length) : ''}</div>` : ''}
   <div class="row"><label class="fl">Arrange the shelves<select id="bsort" data-in="bsort">${BSORT.map(([k, l]) => `<option value="${k}" ${V.bsort === k ? 'selected' : ''}>${l}</option>`).join('')}</select></label><label class="fl">Find a book<input id="bookq" type="search" data-live="bookQ" value="${esc(V.bookQ)}" placeholder="Title, author or note"></label>${btn('Organize genres', 'genres', 'ghost')}</div></section>
  <div class="case" style="width:${px(W)};height:${px(H)}">${Stage.html('bookcase', { rows, decor })}
   ${tags.map(t => `<span class="plaque" style="left:${px(CASE.side + t.x)};top:${px(floor(t.r) + 1)};max-width:${px(Math.max(t.w, inner - t.x - 2))}">${esc(t.label)}${t.more ? ', continued' : ''}</span>`).join('')}
   ${items.map(({ b, r, x, w }) => { const h = bookSize(b).h; return `<button type="button" class="book" id="bk-${b.id}" data-a="openBook" data-id="${b.id}" style="left:${px(CASE.side + x)};top:${px(floor(r) - h - 3)};width:${px(w)};height:${px(h + 3)}" title="${esc(b.title)}${b.author ? ', ' + esc(b.author) : ''}" aria-label="${esc([b.title, b.author, b.genre, BSTATE.find(s => s[0] === (b.state || 'next'))[1]].filter(Boolean).join(', '))}">${spine(b)}<span>${spineTitle(b)}</span></button>`; }).join('')}
   <button type="button" class="book slotb" data-a="newBook" style="left:${px(CASE.side + add.x)};top:${px(floor(add.r) - 56)};width:${px(15)};height:${px(56)}" aria-label="Add a book">${ic('plus')}<span>Add a book</span></button>
   ${!all.length ? `<p class="shelfnote sheet">Your shelves are ready. Add what you're reading, what you've finished, and what you want to get to this year.</p>` : !list.length ? '<p class="shelfnote sheet">No books match that. Try another genre or status.</p>' : ''}</div>`;
}
VIEWS.books = vBooks;

/* ---------- one book, opened ---------- */
function bookCard(id) {
  const b = S.books[id]; if (!b) return;
  const st = b.state || 'next', html = `<form method="dialog"><div class="bcard"><div class="bcv">${cover(b)}<b style="--n:${Math.max(...b.title.split(/\s+/).map(w => w.length), 7)}">${esc(b.title)}</b></div><div>
    <h2 id="dlg-t" tabindex="-1" autofocus>${esc(b.title)}</h2><p class="soft">${esc(b.author || 'No author yet')}</p>
    <label class="fl">Genre<select id="bc-genre" data-in="bookGenre" data-id="${id}"><option value="">No genre yet</option>${allGenres().map(g => `<option value="${esc(g)}" ${b.genre === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select></label>
    <div class="chips" role="radiogroup" aria-label="Reading status">${BSTATE.map(([k, l]) => `<button type="button" role="radio" aria-checked="${st === k}" class="chip ${st === k ? 'on' : ''}" data-a="bookState" data-id="${id}" data-v="${k}">${l}</button>`).join('')}</div></div></div>
   ${st === 'reading' ? `<div class="bprog">${b.pages ? bar((b.page || 0) / b.pages * 100) : ''}<div class="row"><label>On page <input id="bc-page" type="number" min="0" ${b.pages ? `max="${b.pages}"` : ''} data-in="bookPage" data-id="${id}" value="${b.page || 0}"></label><span>${b.pages ? `of ${b.pages}, ${Math.round((b.page || 0) / b.pages * 100)}%` : ''}</span>${btn('+10 pages', 'pages', 'ghost tiny', { id })}</div></div>` : ''}
   ${st === 'done' ? `<div class="row"><span class="stars" role="radiogroup" aria-label="My rating">${[1, 2, 3, 4, 5].map(n => `<button type="button" role="radio" aria-checked="${+b.rating === n}" class="${(b.rating || 0) >= n ? 'on' : ''}" data-a="bookRate" data-id="${id}" data-n="${n}" aria-label="${plural(n, 'star')}">${spriteImg('star' + ((b.rating || 0) >= n), 9, 9, p => p.sprite(['....a....', '....a....', '...aAa...', 'aaaAAAaaa', '.aAAAAAa.', '..aAAAa..', '..aAaAa..', '.aa...aa.', '.a.....a.'], (b.rating || 0) >= n ? { a: '#f0901f', A: '#ffd23e' } : { a: '#8fa0b0', A: '#dfe7ee' }, 0, 0))}</button>`).join('')}</span><label>Finished <input id="bc-fin" type="date" data-in="bookFin" data-id="${id}" value="${b.finished || ''}"></label></div>` : ''}
   <label class="wide">Notes<textarea id="bc-note" data-in="bookNote" data-id="${id}" rows="4" placeholder="${st === 'next' ? 'Why this one? Who recommended it?' : 'What stayed with you?'}">${esc(b.note)}</textarea></label>
   <div class="row foot"><button type="button" class="btn danger" data-a="delBook" data-id="${id}">Remove</button>${btn('Edit details', 'editBook', 'ghost', { id })}<button class="btn">Close</button></div></form>`;
  if (dlg.open && dlg.dataset.book === id) setHTML(dlg, html); else { dlg.innerHTML = html; dlg.dataset.book = id; if (!dlg.open) dlg.showModal(); }
}
function setBookState(b, v) {
  b.state = v;
  if (v === 'reading') b.started ||= today();
  if (v === 'done') { b.finished ||= today(); if (b.pages) b.page = b.pages; } else b.finished = '';
}
E.book = id => entity('books', id, id ? 'Edit book' : 'Add a book', v => [{ k: 'title', l: 'Title', v: v.title, req: 1 }, { k: 'author', l: 'Author', v: v.author }, { k: 'genre', l: 'Genre', t: 'select', half: 1, v: v.genre ?? (V.bgenre === '-' ? '' : V.bgenre), o: [['', 'No genre yet'], ...allGenres().map(g => [g, g])] }, { k: 'newg', l: 'Or a new genre', half: 1, ph: 'Poetry' }, { k: 'state', l: 'Where are you with it?', t: 'select', half: 1, v: v.state || V.bstate || 'reading', o: BSTATE }, { k: 'pages', l: 'Pages', t: 'number', v: v.pages || '', half: 1 }], x => {
  if (x.newg) x.genre = addGenre(x.newg); delete x.newg;
  const st = x.state; if (st !== S.books[id]?.state) setBookState(x, st); else if (st === 'done') x.finished ||= today();
  if (!id) { if ((V.bstate && V.bstate !== st) || V.bookQ) { V.bstate = ''; V.bookQ = ''; } if (V.bgenre && V.bgenre !== (x.genre || '-')) V.bgenre = ''; }
});
E.bookcard = bookCard;
/* Same name in another case is the same genre. */
function addGenre(name) {
  const t = name.trim().slice(0, 30), old = allGenres().find(g => g.toLowerCase() === t.toLowerCase()); if (old) return old;
  const std = Object.keys(GENRES).find(g => g.toLowerCase() === t.toLowerCase());
  if (std) setCfg({ noGenres: (cfg().noGenres || []).filter(g => g !== std) }); else setCfg({ genres: [...(cfg().genres || []), t] });
  return std || t;
}
function genreBox() {
  const gs = allGenres(), count = g => L('books').filter(b => b.genre === g).length;
  show(`<h2 id="dlg-t">Organize genres</h2><p>Rename a genre and every book in it moves along. Clear a name to remove the genre; its books stay on the shelf.</p><div class="glist">${gs.map((g, i) => `<label><i style="background:${genreArt(g)[0][1]}"></i><input id="gr-${i}" name="g${i}" value="${esc(g)}" maxlength="30" aria-label="Genre name" autocomplete="off"><span class="soft">${plural(count(g), 'book')}</span></label>`).join('')}<label><i></i><input id="gr-new" name="add" maxlength="30" placeholder="Add a genre, like Poetry" aria-label="Add a genre" autocomplete="off"><span></span></label></div><div class="row foot">${btn('Cancel', 'closeDlg', 'ghost')}<button class="btn">Save</button></div>`, f => {
    const before = structuredClone({ books: S.books, main: S.settings.main }); let changed = false;
    gs.forEach((g, i) => {
      const t = f['g' + i].trim(); if (t === g) return; changed = true;
      const mine = L('books').filter(b => b.genre === g).map(b => b.id);
      setCfg({ genres: (cfg().genres || []).filter(x => x !== g), noGenres: GENRES[g] ? [...new Set([...(cfg().noGenres || []), g])] : cfg().noGenres || [] });
      mine.forEach(id => Store.edit('books', id, b => { b.genre = ''; })); const to = t && addGenre(t); if (to) mine.forEach(id => Store.edit('books', id, b => { b.genre = to; }));
      if (V.bgenre === g) V.bgenre = to || '';
    });
    if (f.add.trim()) { addGenre(f.add); changed = true; }
    if (changed) toast('Genres saved.', () => { Store.put('settings', 'main', before.main); for (const [id, b] of Object.entries(before.books)) if (S.books[id]) Store.edit('books', id, x => { x.genre = b.genre || ''; }); });
  });
}
const cardEdit = (id, fn) => { Store.edit('books', id, fn); render(); bookCard(id); return 0; };
Object.assign(A, {
  openBook: e => { bookCard(e.id); return 0; }, genres: () => { genreBox(); return 0; },
  bstate: e => { V.bstate = e.v; }, bgenre: e => { V.bgenre = e.v; },
  bookState: e => cardEdit(e.id, b => setBookState(b, e.v)), bookRate: e => cardEdit(e.id, b => { b.rating = +b.rating === +e.n ? 0 : +e.n; }), pages: e => cardEdit(e.id, b => { b.page = b.pages ? Math.min(b.pages, (b.page || 0) + 10) : (b.page || 0) + 10; }),
  delBook: e => { const undo = Store.del('books', e.id); dlg.close(); toast('Book removed.', undo); },
});
Object.assign(IN, {
  bsort: (e, v) => { V.bsort = v; }, bookGenre: (e, v) => cardEdit(e.id, b => { b.genre = v; }), bookNote: (e, v) => Store.edit('books', e.id, b => { b.note = v; }), bookFin: (e, v) => Store.edit('books', e.id, b => { if (v) b.finished = v; }),
  bookPage: (e, v) => cardEdit(e.id, b => { b.page = clamp(Math.round(+v || 0), 0, b.pages || 99999); }),
});
/* Closing the book with Escape still keeps a note you were in the middle of. */
dlg.addEventListener('close', () => { for (const f of $$('[data-in]', dlg)) if ('defaultValue' in f && f.value !== f.defaultValue && f.checkValidity()) f.dispatchEvent(new Event('change', { bubbles: true })); delete dlg.dataset.book; });
