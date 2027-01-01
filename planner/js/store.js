/* Data layer.
   Everything lives in S, as collection -> id -> plain object, saved only in this browser:
   words and numbers in localStorage, vision board photos in IndexedDB. Nothing is sent anywhere. */
const COLS = ['settings', 'tasks', 'days', 'weeks', 'months', 'years', 'goals', 'habits', 'projects', 'jobs', 'money', 'books', 'letters', 'dates', 'board', 'trips', 'hobbies'];
const LS = 'fieldjournal.v1';
const blank = () => Object.fromEntries(COLS.map(c => [c, {}]));
let S = blank();

const Store = {
  demo: false, onChange() {}, onError() {},
  _saved: null,

  async start() {
    this._readLocal();
    /* Another tab saved, or this page was asleep: catch up. */
    const sync = () => { let raw = null; try { raw = localStorage.getItem(LS); } catch { return; } if (!this.demo && !this._t && raw !== this._raw) { this._readLocal(); this.onChange(); } };
    addEventListener('storage', e => { if (e.key === LS) sync(); }); addEventListener('pageshow', sync); document.addEventListener('visibilitychange', () => { if (!document.hidden) sync(); });
    await Pics.load();
  },
  _readLocal() {
    let raw = null;
    try { raw = this._raw = localStorage.getItem(LS); } catch { this.onError('This browser is blocking storage, so nothing will be saved.'); }
    try { S = { ...blank(), ...JSON.parse(raw || '{}') }; }
    catch { /* keep a damaged save aside rather than writing over it */
      localStorage.setItem(LS + '.damaged', raw); S = blank(); this.onError('Your saved journal could not be read. A copy was kept; restore from a backup in Settings.');
    }
  },
  put(c, id, v) { S[c][id] = v; this._persist(c, id); return v; },
  del(c, id) { const old = S[c][id]; delete S[c][id]; this._persist(c, id); return () => this.put(c, id, old); },
  /* Clone, change, save. */
  edit(c, id, fn, def = {}) { const v = structuredClone(S[c][id] ?? def); fn(v); return this.put(c, id, v); },

  /* Only what changed here is written over what is stored, so two open tabs can't erase each other's entries. */
  _touched: [], _raw: null,
  _persist(c, id) {
    if (this.demo) return;
    this._touched.push(c ? [c, id] : null);
    if (this._t) return;
    this._t = true;
    queueMicrotask(() => {
      this._t = false; const mine = this._touched; this._touched = [];
      if (this.demo) return;
      try {
        const now = localStorage.getItem(LS); let merged = false;
        if (now && now !== this._raw && !mine.includes(null)) { const theirs = { ...blank(), ...JSON.parse(now) }; for (const [k, i] of mine) if (S[k][i] === undefined) delete theirs[k][i]; else theirs[k][i] = S[k][i]; S = theirs; merged = true; }
        localStorage.setItem(LS, this._raw = JSON.stringify(S));
        if (merged) this.onChange();
      } catch { this.onError('Could not save. This browser is out of space or blocking storage.'); }
    });
  },

  /* Example data is shown from memory only and never saved. */
  enterDemo(data) { this._saved = S; this.demo = true; S = { ...blank(), ...data }; },
  leaveDemo() { S = this._saved || blank(); this._saved = null; this.demo = false; },

  replaceAll(data) {
    const next = blank();
    for (const c of COLS) if (data[c] && typeof data[c] === 'object') next[c] = data[c];
    S = next; this._persist();
  },
};

/* Photos for the vision board. */
const Pics = {
  urls: {},
  _db: null,
  async _open() {
    return this._db ||= new Promise((ok, no) => {
      const r = indexedDB.open('fieldjournal', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('pics');
      r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error);
    });
  },
  async _tx(mode, fn) {
    const db = await this._open();
    return new Promise((ok, no) => { const t = db.transaction('pics', mode), q = fn(t.objectStore('pics')); t.oncomplete = () => ok(q.result); t.onerror = () => no(t.error); });
  },
  async load() {
    try {
      const keys = await this._tx('readonly', s => s.getAllKeys()), vals = await this._tx('readonly', s => s.getAll());
      keys.forEach((k, i) => this.urls[k] = URL.createObjectURL(vals[i]));
    } catch { /* no IndexedDB: the board still works for words */ }
  },
  url(ref) { return this.urls[ref] || ''; },
  async shrink(file, max = 1400) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight));
      const c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k;
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      return await new Promise(ok => c.toBlob(ok, 'image/jpeg', .84));
    } finally { URL.revokeObjectURL(url); }
  },
  async add(blob) {
    if (Store.demo) { const id = 'demo' + uid(); this.urls[id] = URL.createObjectURL(blob); return id; }
    const id = 'p' + uid();
    await this._tx('readwrite', s => s.put(blob, id));
    this.urls[id] = URL.createObjectURL(blob);
    return id;
  },
  drop(ref) { if (!ref || Store.demo) return; delete this.urls[ref]; this._tx('readwrite', s => s.delete(ref)).catch(() => {}); },
  async dataUrl(ref) {
    const b = await (await fetch(this.url(ref))).blob();
    return new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b); });
  },
};
const dataToBlob = u => { const [h, b] = u.split(','), s = atob(b), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return new Blob([a], { type: h.match(/:(.*?);/)[1] }); };
