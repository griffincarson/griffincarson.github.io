/* Wiring: routing, rendering, forms, clicks, the timer and the vision board. */
const main = $('#main'), dlg = $('#dlg');

/* ---------- render ---------- */
const focusKey = el => !el || el === document.body ? null : el.id ? '#' + CSS.escape(el.id) : el.dataset?.a ? `[data-a="${el.dataset.a}"]` + Object.entries(el.dataset).filter(([k]) => k !== 'a').map(([k, v]) => `[data-${k}="${CSS.escape(v)}"]`).join('') : null;
function render(enter) {
  if (!S.settings.main && !Store.demo) {
    document.body.className = 'first'; $('#rail').innerHTML = ''; $('#fab').hidden = true;
    if (!$('.welcome')) { main.innerHTML = vWelcome(); Stage.paint(main); }
    return theme();
  }
  if (TABS.every(g => g[1].every(([k]) => k !== V.tab)) && V.tab !== 'preferences') V.tab = 'today';
  const act = document.activeElement, fk = main.contains(act) ? focusKey(act) : null, sel = act?.selectionStart, y = scrollY;
  const typed = enter ? [] : $$('input[id],textarea[id]', main).filter(e => e.type !== 'range' && !e.dataset.live && e.value !== e.defaultValue).map(e => [e.id, e.value]);
  const sx = enter ? 0 : $('.scroll', main)?.scrollLeft || 0;
  document.body.className = 'tab-' + V.tab;
  main.innerHTML = (Store.demo ? `<div class="demo">You are looking at example data. Nothing here is saved. ${btn('Start my own', 'endDemo', 'tiny')}</div>` : '') + VIEWS[V.tab]();
  Stage.paint(main);
  if (enter) { main.classList.remove('enter'); void main.offsetWidth; main.classList.add('enter'); }
  for (const [id, v] of typed) { const e = document.getElementById(id); if (e) e.value = v; }
  rail(); theme();
  scrollTo(0, enter ? 0 : y);
  if (sx) { const s = $('.scroll', main); if (s) s.scrollLeft = sx; }
  if (fk) { const e = $(fk, main); if (e) { e.focus({ preventScroll: true }); try { if (sel != null) e.setSelectionRange(sel, sel); } catch { /* not a text field */ } } }
  document.title = (V.tab === 'today' ? '' : (TABS.flatMap(g => g[1]).find(x => x[0] === V.tab)?.[1] || 'Settings') + ' · ') + 'Field journal';
}
function rail() {
  const hid = cfg().hidden, link = ([k, n]) => `<a href="#${k}" class="${V.tab === k ? 'on' : ''}" ${V.tab === k ? 'aria-current="page"' : ''}>${n}</a>`;
  const el = $('#rail'), sl = el.scrollLeft;
  el.innerHTML = `<div class="brand"><img src="icon.svg" alt="" width="30" height="30"><b>${cfg().year}</b></div><button type="button" class="railadd" data-a="capture" title="Add something (N)">${ic('plus', 20)} Add</button>` + TABS.map(([g, t]) => { const v = t.filter(([k]) => !hid.includes(k)); return v.length ? `<div class="grp"><small>${g}</small>${v.map(link).join('')}</div>` : ''; }).join('') + `<div class="grp end"><button type="button" data-a="search">Search</button>${link(['preferences', 'Settings'])}</div>`;
  el.scrollLeft = sl;
  const on = $('.on', el); if (on && el.scrollWidth > el.clientWidth) { const a = on.getBoundingClientRect(); if (a.left < 8 || a.right > innerWidth - 8) el.scrollLeft += a.left - innerWidth / 2 + a.width / 2; }
  $('#fab').hidden = false; $('#fab').innerHTML = `${ic('plus', 22)}<span>Add</span>`;
}
function theme() { const t = cfg().theme; document.documentElement.dataset.theme = t === 'auto' ? (matchMedia('(prefers-color-scheme: dark)').matches ? 'night' : 'paper') : t; }
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', theme);

/* A field saves when you leave it. If that was because you pressed a button, wait for the click before redrawing. */
let pressed = false, stale = false;
addEventListener('pointerdown', () => { pressed = true; }, true);
for (const e of ['pointerup', 'pointercancel']) addEventListener(e, () => setTimeout(() => { pressed = false; if (stale) { stale = false; render(); } }), true);
const softRender = () => { stale = true; setTimeout(() => { if (!pressed && stale) { stale = false; render(); } }); };

function toast(msg, undo) {
  const el = $('#toast'); clearTimeout(toast.t);
  el.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button">Undo</button>' : ''}`; el.classList.add('on');
  if (undo) $('button', el).onclick = () => { undo(); el.classList.remove('on'); render(); };
  toast.t = setTimeout(() => el.classList.remove('on'), undo ? 8000 : 4000);
}
Store.onError = m => toast(m);
Store.onChange = () => { if (!dlg.open) render(); };

const go = (tab, set) => { Object.assign(V, set); if (location.hash.slice(1) === tab) { V.tab = tab; render(true); } else location.hash = tab; };
addEventListener('hashchange', () => { const t = location.hash.slice(1); if (t === 'main') return; V.tab = VIEWS[t] ? t : 'today'; V.sel = null; render(true); });

/* ---------- dialogs ---------- */
function show(html, onSubmit) {
  dlg.innerHTML = `<form method="dialog">${html}</form>`;
  $('form', dlg).onsubmit = e => { e.preventDefault(); const r = onSubmit?.(Object.fromEntries(new FormData(e.target)), e.target); if (r !== false) { dlg.close(); render(); } };
  if (!dlg.open) dlg.showModal();
}
dlg.addEventListener('mousedown', e => { if (e.target === dlg) dlg.dataset.out = 1; else delete dlg.dataset.out; });
dlg.addEventListener('click', e => { if (e.target === dlg && dlg.dataset.out) dlg.close(); });
const field = f => {
  const v = f.v ?? '', a = `id="f-${f.k}" name="${f.k}" ${f.req ? 'required' : ''} ${f.ph ? `placeholder="${esc(f.ph)}"` : ''}`;
  const inp = f.t === 'area' ? `<textarea ${a} rows="${f.rows || 3}">${esc(v)}</textarea>`
    : f.t === 'select' ? `<select ${a}>${f.o.map(([k, n]) => `<option value="${esc(k)}" ${String(v) === String(k) ? 'selected' : ''}>${esc(n)}</option>`).join('')}</select>`
    : `<input ${a} type="${f.t || 'text'}" value="${esc(v)}" ${f.t === 'number' ? `min="${f.min ?? 0}" step="any" inputmode="decimal"` : 'maxlength="300" autocomplete="off"'}>`;
  return `<label class="${f.half ? '' : 'wide'}">${f.l}${inp}</label>`;
};
/* One editor for everything: fields in, a saved object out. */
function editor({ title, fields, save, del, delLabel = 'Delete', okLabel = 'Save' }) {
  show(`<h2 id="dlg-t">${esc(title)}</h2><div class="mform">${fields.map(field).join('')}</div><div class="row foot">${btn('Cancel', 'closeDlg', 'ghost')}${del ? `<button type="button" class="btn danger" id="dlg-del">${delLabel}</button>` : ''}<button class="btn">${okLabel}</button></div>`, d => {
    for (const f of fields) if (f.t === 'number') d[f.k] = d[f.k] === '' ? (f.nul ? '' : 0) : +d[f.k]; else if (typeof d[f.k] === 'string') d[f.k] = d[f.k].trim();
    if (fields.some(f => f.req && d[f.k] === '')) return false;
    return save(d);
  });
  if (del) $('#dlg-del').onclick = () => { const undo = del(); dlg.close(); render(); if (undo) toast('Deleted.', undo); };
}
function confirmBox(title, text, label, yes) {
  show(`<h2 id="dlg-t">${esc(title)}</h2><p>${esc(text)}</p><div class="row foot">${btn('Cancel', 'closeDlg', 'ghost')}<button class="btn danger">${esc(label)}</button></div>`, () => { yes(); });
}
/* Add or edit one item in a collection, keeping fields the form doesn't show. */
const entity = (c, id, title, fields, fix) => {
  const v = id ? S[c][id] : {};
  editor({ title, fields: fields(v || {}), okLabel: id ? 'Save' : 'Add', save: d => { const nid = id || uid(); Store.edit(c, nid, x => { Object.assign(x, id ? {} : { order: Date.now() }, d); fix?.(x, nid); }); }, del: id && (() => Store.del(c, id)) });
};
const areaOpts = AREAS.map(a => [a, a]);
const E = {
  task(id, d) {
    const t = S.tasks[id] || {};
    entity('tasks', id, id ? 'Edit plan' : 'New plan', v => [{ k: 'title', l: 'What', v: v.title, req: 1 }, { k: 'date', l: 'Day', t: 'date', v: v.date ?? d, half: 1 }, { k: 'time', l: 'Time', t: 'time', v: v.time, half: 1 }, { k: 'repeat', l: 'Repeats', t: 'select', v: v.repeat, half: 1, o: [['', 'Never'], ['day', 'Every day'], ['weekday', 'Weekdays'], ['week', 'Every week']] }, { k: 'goal', l: 'Part of a goal', t: 'select', v: v.goal, half: 1, o: [['', 'None'], ...goalsSorted().map(g => [g.id, g.title])] }, { k: 'note', l: 'Note', v: v.note }], x => { if (x.repeat && !x.date) x.date = today(); if (t.repeat && !x.repeat) { x.done = !!x.on?.[d]; delete x.on; delete x.skip; } });
  },
  goal(id, pre = {}) {
    editor({ title: id ? 'Edit goal' : 'New goal', okLabel: id ? 'Save' : 'Add goal', fields: (v => [{ k: 'title', l: 'What will be true when it is done?', v: v.title, req: 1, ph: 'Run a half marathon' }, { k: 'area', l: 'Area', t: 'select', o: areaOpts, v: v.area || 'Career', half: 1 }, { k: 'due', l: 'By', t: 'date', v: v.due || `${cfg().year}-12-31`, half: 1, req: 1 }, { k: 'why', l: 'Why does it matter to you?', t: 'area', rows: 2, v: v.why }, { k: 'target', l: 'Counting something? Target number', t: 'number', v: v.target || '', half: 1, nul: 1, ph: '5000' }, { k: 'unit', l: 'Unit', v: v.unit, half: 1, ph: '$, miles, books' }, ...(id && v.target ? [{ k: 'now', l: 'Count so far', t: 'number', v: v.now || 0, half: 1 }] : [])])(id ? S.goals[id] : pre),
      save: d => { Store.edit('goals', id || uid(), g => { Object.assign(g, id ? {} : { start: today(), order: Date.now(), steps: [], now: 0 }, d); }); }, del: id && (() => Store.del('goals', id)) });
  },
  step(gid, sid) {
    const g = S.goals[gid], s = g.steps.find(x => x.id === sid);
    editor({ title: g.title, fields: [{ k: 'title', l: 'Step', v: s.title, req: 1 }, { k: 'date', l: 'Day', t: 'date', v: s.date }], save: d => { Store.edit('goals', gid, x => Object.assign(x.steps.find(y => y.id === sid), d)); }, del: () => { Store.edit('goals', gid, x => { x.steps = x.steps.filter(y => y.id !== sid); }); return () => Store.edit('goals', gid, x => { x.steps.push(s); }); } });
  },
  todo(tid, sid) {
    const t = S.trips[tid], s = t.todo.find(x => x.id === sid);
    editor({ title: t.title, fields: [{ k: 'title', l: 'To do', v: s.title, req: 1 }, { k: 'date', l: 'Day', t: 'date', v: s.date }], save: d => { Store.edit('trips', tid, x => Object.assign(x.todo.find(y => y.id === sid), d)); }, del: () => { Store.edit('trips', tid, x => { x.todo = x.todo.filter(y => y.id !== sid); }); return () => Store.edit('trips', tid, x => { x.todo.push(s); }); } });
  },
  habit(id) {
    editor({ title: id ? 'Edit habit' : 'New habit', okLabel: id ? 'Save' : 'Add habit', fields: [{ k: 'title', l: 'Habit', v: S.habits[id]?.title, req: 1, ph: 'Read 10 pages' }, { k: 'per', l: 'Days a week', t: 'select', v: S.habits[id]?.per || 7, o: [7, 6, 5, 4, 3, 2, 1].map(n => [n, n === 7 ? 'Every day' : plural(n, 'day')]) }], save: d => { Store.edit('habits', id || uid(), h => { Object.assign(h, id ? {} : { order: Date.now() }, d, { per: +d.per }); }); }, delLabel: 'Rest this habit', del: id && (() => { Store.edit('habits', id, h => { h.archived = true; }); toast('Resting. Its history is kept.'); }) });
  },
  project: id => entity('projects', id, id ? 'Edit project' : 'New project', v => [{ k: 'title', l: 'Project', v: v.title, req: 1 }, { k: 'due', l: 'Due', t: 'date', v: v.due, half: 1 }, { k: 'hours', l: 'Hours it needs', t: 'number', v: v.hours || '', half: 1 }, ...(id ? [{ k: 'hrs', l: 'Hours done', t: 'number', v: +((v.min || 0) / 60).toFixed(2), half: 1 }] : []), { k: 'note', l: 'Note', v: v.note }], x => { if ('hrs' in x) { x.min = Math.round(x.hrs * 60); delete x.hrs; } }),
  job: id => entity('jobs', id, id ? 'Edit job' : 'New job', v => [{ k: 'title', l: 'Role', v: v.title, req: 1, half: 1 }, { k: 'company', l: 'Company', v: v.company, req: 1, half: 1 }, { k: 'stage', l: 'Stage', t: 'select', o: STAGES, v: v.stage || 'saved', half: 1 }, { k: 'url', l: 'Link to the listing', t: 'url', v: v.url, half: 1, ph: 'https://' }, { k: 'next', l: 'What comes next', v: v.next, half: 1, ph: 'Follow up by email' }, { k: 'date', l: 'On', t: 'date', v: v.date, half: 1 }, { k: 'note', l: 'Notes', t: 'area', v: v.note }], x => { const o = S.jobs[id]; if (o && (o.next !== x.next || o.date !== x.date)) x.nextDone = false; if (x.stage !== 'saved' && !x.applied) x.applied = today(); }),
  trip: id => entity('trips', id, id ? 'Edit trip' : 'New trip', v => [{ k: 'title', l: 'Trip', v: v.title, req: 1, half: 1 }, { k: 'place', l: 'Where', v: v.place, half: 1 }, { k: 'stage', l: 'Stage', t: 'select', o: TSTAGE, v: v.stage || 'planning', half: 1 }, { k: 'from', l: 'From', t: 'date', v: v.from, half: 1 }, { k: 'to', l: 'To', t: 'date', v: v.to, half: 1 }, { k: 'budget', l: 'Budget', t: 'number', v: v.budget || '', half: 1 }, { k: 'spent', l: 'Spent so far', t: 'number', v: v.spent || '', half: 1 }, { k: 'note', l: 'Notes', t: 'area', v: v.note }], x => { if (x.from && x.to && x.to < x.from) [x.from, x.to] = [x.to, x.from]; }),
  hobby: id => entity('hobbies', id, id ? 'Edit hobby' : 'New hobby', v => [{ k: 'title', l: 'Hobby', v: v.title, req: 1 }, { k: 'per', l: 'Times a month you would like', t: 'number', v: v.per || '', half: 1 }, { k: 'next', l: 'Next thing to try', v: v.next, half: 1 }]),
  book: id => entity('books', id, id ? 'Edit book' : 'New book', v => [{ k: 'title', l: 'Title', v: v.title, req: 1 }, { k: 'author', l: 'Author', v: v.author, half: 1 }, { k: 'state', l: 'Where is it?', t: 'select', v: v.state || 'reading', o: [['reading', 'Reading now'], ['next', 'Next up'], ['done', 'Finished']], half: 1 }, { k: 'pages', l: 'Pages', t: 'number', v: v.pages || '', half: 1 }, { k: 'page', l: 'On page', t: 'number', v: v.page || '', half: 1 }], x => { if (x.state === 'done') x.finished ||= today(); else x.finished = ''; }),
};
function openItem(k, d) { const [t, id, sid] = k.split(':'); t === 'step' ? E.step(id, sid) : t === 'trip' ? E.todo(id, sid) : E[t](id, d); }

function capture() {
  show(`<h2 id="dlg-t">Add something</h2><label class="wide">What, and when<input id="cap" name="t" placeholder="Call the climbing gym tomorrow at 4pm" autocomplete="off" maxlength="200" required></label><p id="capv" class="soft">Try a day or time in the sentence.</p><div class="mform"><label>Day<input type="date" id="capd" name="d"></label><label>Keep it as<select id="capk" name="k"><option value="task">A plan</option><option value="thanks">Something I'm grateful for</option>${openGoals().map(g => `<option value="${g.id}">A step toward: ${esc(g.title)}</option>`).join('')}</select></label></div><div class="row foot">${btn('Cancel', 'closeDlg', 'ghost')}<button class="btn">Add</button></div>`, f => {
    const p = parseEntry(f.t, today(), true), date = f.d || p.date;
    if (!p.title) return false;
    if (f.k === 'task') { Store.put('tasks', uid(), { title: p.title, time: p.time, date }); toast(`Added for ${rel(date)}.`); }
    else if (f.k === 'thanks') addThanks(today(), f.t.trim());
    else { Store.edit('goals', f.k, g => { (g.steps ||= []).push({ id: uid(), title: p.title, date, done: false }); }); toast('Step added.'); }
  });
  const up = () => { const p = parseEntry($('#cap').value, today(), true), d = $('#capd').value || p.date; $('#capv').textContent = $('#cap').value.trim() ? ($('#capk').value === 'thanks' ? 'Goes in today’s gratitude, word for word.' : `“${p.title}” on ${dLong(d)}${p.time ? ' at ' + fmtT(p.time) : ''}`) : 'Try a day or time in the sentence.'; };
  $('#cap').oninput = $('#capd').oninput = $('#capk').onchange = up; $('#cap').focus();
}
function searchBox() {
  show(`<h2 id="dlg-t">Search</h2><label class="wide">Plans, goals, trips, jobs, gratitude<input id="sq" type="search" autocomplete="off"></label><ul class="plain found" id="sr"></ul>`, () => { $('#sr button')?.click(); return false; });
  $('#sq').oninput = () => {
    const q = $('#sq').value.trim().toLowerCase(), hit = s => s && s.toLowerCase().includes(q), out = [];
    if (q.length > 1) {
      for (const t of L('tasks')) if (hit(t.title) || hit(t.note)) out.push([t.title, 'Plan' + (t.date ? ', ' + dShort(t.date) : ''), 'task:' + t.id, t.date]);
      for (const g of L('goals')) { if (hit(g.title) || hit(g.why)) out.push([g.title, 'Goal', 'goal:' + g.id]); for (const s of g.steps || []) if (hit(s.title)) out.push([s.title, g.title, `step:${g.id}:${s.id}`]); }
      for (const [c, k, n] of [['projects', 'project', 'Project'], ['trips', 'trip1', 'Trip'], ['books', 'book', 'Book'], ['hobbies', 'hobby', 'Hobby']]) for (const x of L(c)) if (hit(x.title) || hit(x.note) || hit(x.author) || hit(x.place)) out.push([x.title, n, k + ':' + x.id]);
      for (const j of L('jobs')) if (hit(j.title) || hit(j.company)) out.push([j.title, j.company, 'job:' + j.id]);
      for (const x of allThanks()) if (hit(x.t)) out.push([x.t, 'Gratitude, ' + dShort(x.d), 'day:' + x.d]);
    }
    $('#sr').innerHTML = out.slice(0, 30).map(([t, s, k, d]) => `<li><button type="button" class="tt" data-a="found" data-k="${esc(k)}" data-d="${d || ''}">${esc(t)}<small>${esc(s)}</small></button></li>`).join('') || (q.length > 1 ? '<li class="soft">Nothing found.</li>' : '');
  };
  $('#sq').focus();
}
function addThanks(d, t) {
  const old = seenBefore(t, d);
  editDay(d, x => { (x.thanks ||= []).push(t); });
  toast(old ? `Kept. You also wrote this on ${dShort(old.d)}. Is there something new, too?` : 'Kept.');
}
function closeDay() {
  const d = today(), tm = addDays(d, 1), list = [...dayItems(d).filter(i => !i.done).map(i => ({ key: i.key, title: i.title, from: d })), ...carriedOver()].filter(i => !i.key.startsWith('project:')), nm = addDays(monday(d), 7);
  show(`<h2 id="dlg-t">Make camp</h2>${list.length ? `<p>Give each unfinished plan a place to go.</p><div class="sort">${list.map((i, n) => `<label><span>${esc(i.title)}</span><select name="m${n}"><option value="${tm}">Tomorrow</option>${nm !== tm ? `<option value="${nm}">Next Monday</option>` : ''}<option value="">No day yet</option><option value="x">Let it go</option><option value="keep">Leave it</option></select></label>`).join('')}</div>` : '<p>Everything on today’s plan is done.</p>'}<div class="mform"><label class="wide">Tomorrow's first thing<input name="one" id="cl-one" value="${esc(day(tm).one || goalSuggestions()[0]?.s.title)}" maxlength="160"></label>${day(d).thanks?.length ? '' : `<label class="wide">One thing you're grateful for today<input name="thx" id="cl-thx" placeholder="${esc(promptFor(d))}" maxlength="240"></label>`}</div><div class="row foot">${btn('Not yet', 'closeDlg', 'ghost')}<button class="btn">Done for today</button></div>`, f => {
    list.forEach((i, n) => { const v = f['m' + n]; if (v !== 'keep') moveItem(i.key, i.from, v === 'x' ? (i.key.startsWith('task') ? null : '') : v); });
    if (f.one.trim()) editDay(tm, x => { if (x.one !== f.one.trim()) { x.one = f.one.trim(); x.oneDone = false; } });
    if (f.thx?.trim()) addThanks(d, f.thx.trim());
    editDay(d, x => { x.closed = true; });
  });
}
function review(m) {
  const r = S.weeks[m] || {}, nx = addDays(m, 7), nt = S.weeks[nx]?.top || [], top = r.top?.filter(x => x.t) || [];
  show(`<h2 id="dlg-t">${dShort(m)} to ${dShort(addDays(m, 6))}</h2><div class="letterbody">${weekLetter(m).map(p => `<p>${p}</p>`).join('')}${top.length ? `<p>Your three that mattered: ${top.map(x => `${esc(x.t)} (${x.done ? 'done' : 'not done'})`).join(', ')}.</p>` : ''}</div><div class="mform"><label class="wide">What worked?<textarea id="rv-a" name="worked" rows="2">${esc(r.worked)}</textarea></label><label class="wide">What got in the way?<textarea id="rv-b" name="blocked" rows="2">${esc(r.blocked)}</textarea></label><label class="wide">One thing to do differently<textarea id="rv-c" name="next" rows="2">${esc(r.next)}</textarea></label>${[0, 1, 2].map(i => `<label class="wide">${i ? '' : 'Three that matter for the week after'}<input id="rv-t${i}" name="t${i}" value="${esc(nt[i]?.t)}" aria-label="Priority ${i + 1}" placeholder="${esc(goalSuggestions()[i]?.s.title || '')}" maxlength="120"></label>`).join('')}</div><div class="row foot">${btn('Cancel', 'closeDlg', 'ghost')}<button class="btn">Save the week</button></div>`, f => {
    Store.edit('weeks', m, w => Object.assign(w, { review: today(), worked: f.worked.trim(), blocked: f.blocked.trim(), next: f.next.trim() }));
    Store.edit('weeks', nx, w => { w.top = [0, 1, 2].map(i => ({ t: f['t' + i].trim(), done: !!(nt[i]?.done && nt[i].t === f['t' + i].trim()) })); });
    toast('Saved in Look back.');
  });
}

/* ---------- focus timer: survives reloads, counts whole minutes ---------- */
const Timer = {
  K: 'fieldjournal.timer', mem: null,
  get() { if (!this.mem) { try { this.mem = JSON.parse(localStorage.getItem(this.K)); } catch { /* fresh timer */ } this.mem ||= { len: 25, ref: '', run: false, at: 0, spent: 0 }; } return this.mem; },
  set(o) { this.mem = { ...this.get(), ...o }; try { localStorage.setItem(this.K, JSON.stringify(this.mem)); } catch { /* memory only */ } },
  used() { const t = this.get(); return t.spent + (t.run ? Date.now() - t.at : 0); },
  left() { return Math.max(0, this.get().len * 6e4 - this.used()); },
  fmt(ms) { const s = Math.ceil(ms / 1000); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; },
  frac() { return 1 - this.left() / (this.get().len * 6e4); },
  finish(full) {
    const t = this.get(), min = full ? t.len : Math.floor(this.used() / 6e4), [k, id] = (t.ref || '').split(':');
    this.set({ run: false, spent: 0, at: 0 });
    if (min < 1) return;
    editDay(today(), d => { d.focus = (d.focus || 0) + min; });
    if (k === 'goal' && S.goals[id]) Store.edit('goals', id, g => { g.min = (g.min || 0) + min; });
    if (k === 'project' && S.projects[id]) Store.edit('projects', id, p => { p.min = (p.min || 0) + min; });
    toast(`${plural(min, 'minute')} of focus logged.`);
  },
  chime() { try { const c = this.ac; [523, 659, 784].forEach((f, i) => { const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + i * .22; o.frequency.value = f; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.16, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + .9); o.connect(g).connect(c.destination); o.start(t); o.stop(t + 1); }); } catch { /* sound is a bonus */ } },
  tick() {
    const t = this.get(); if (!t.run) return;
    if (this.left() <= 0) { this.finish(true); this.chime(); if (!dlg.open) render(); return; }
    const b = $('#tt'); if (b) { b.textContent = this.fmt(this.left()); const src = dialURL(this.frac()), im = $('#tv'); if (im.src !== src) im.src = src; }
    if (V.tab !== 'today' || document.hidden) document.title = this.fmt(this.left()) + ' · Field journal';
  },
};
setInterval(() => Timer.tick(), 1000);

/* ---------- clicks ---------- */
const flip = (o, k) => { o[k] ? delete o[k] : o[k] = 1; };
const A = {
  closeDlg: () => { dlg.close(); return 0; }, search: () => { searchBox(); return 0; }, capture: () => { capture(); return 0; },
  found(e) { const [k, id] = e.k.split(':'); dlg.close(); if (k === 'day') go('today', { day: id }); else if (k === 'trip1') E.trip(id); else openItem(e.k, e.d); return 0; },
  tab: e => { go(e.t); return 0; }, open: e => { openItem(e.k, e.d); return 0; },
  tog: e => toggleItem(e.k, e.d || today()), pull: e => moveItem(e.k, e.d, today()), allOver: () => { V.allOver = true; },
  goDay: e => { V.day = +e.n ? addDays(V.day, +e.n) : today(); }, pickDay: e => { V.day = e.d; }, openDay: e => { go('today', { day: e.d }); return 0; },
  goWeek: e => { V.week = +e.n ? addDays(V.week, 7 * e.n) : monday(today()); }, goMonth: e => { V.month = +e.n ? addMonths(V.month, +e.n) : today().slice(0, 7); }, goYear: e => { V.year = +e.n ? (V.year || cfg().year) + +e.n : cfg().year; },
  oneDone: e => editDay(e.d, d => { d.oneDone = !d.oneDone; }), oneClear: e => { editDay(e.d, d => { V.oneWas = d.one; d.one = ''; d.oneDone = false; }); render(); const i = $('#q-one'); i.value = V.oneWas; i.focus(); i.select(); return 0; }, oneUse: e => editDay(e.d, d => { d.one = e.t; d.oneDone = false; }),
  mood: e => editDay(e.d, d => { d.mood = d.mood === +e.n ? 0 : +e.n; }), energy: e => editDay(e.d, d => { d.energy = d.energy === +e.n ? 0 : +e.n; }),
  tag: e => editDay(e.d, d => { d.tags ||= []; d.tags = d.tags.includes(e.t) ? d.tags.filter(x => x !== e.t) : [...d.tags, e.t]; }),
  water: e => editDay(e.d, d => { d.water = clamp((d.water || 0) + +e.n, 0, 30); }), habit: e => editDay(e.d, d => { flip(d.h ||= {}, e.id); }),
  nextNote: () => { V.swap++; }, closeDay: () => { closeDay(); return 0; }, review: e => { review(e.m); return 0; },
  timer() { const t = Timer.get(); Timer.ac ||= new (window.AudioContext || window.webkitAudioContext)(); t.run ? Timer.set({ run: false, spent: Timer.used(), at: 0 }) : Timer.set({ run: true, at: Date.now() }); },
  timerStop: () => Timer.finish(false), timerLen: e => { const n = +e.n; if (Timer.used() >= n * 6e4) Timer.finish(false); Timer.set({ len: n }); },
  top3: e => Store.edit('weeks', e.m, w => { w.top ||= []; for (let i = 0; i < 3; i++) w.top[i] ||= { t: '' }; w.top[e.i].done = !w.top[e.i].done; }),
  mlist: e => Store.edit('months', e.m, m => { const x = m.list.find(y => y.id === e.id); x.done = !x.done; }),
  mlistDel: e => { const old = structuredClone(S.months[e.m]); Store.edit('months', e.m, m => { m.list = m.list.filter(y => y.id !== e.id); }); toast('Removed.', () => Store.put('months', e.m, old)); },
  newDate(e) { entity('dates', null, 'A date to remember', () => [{ k: 'title', l: 'What', req: 1, ph: 'Mom’s birthday' }, { k: 'date', l: 'Day', t: 'date', req: 1, half: 1, v: e.m === today().slice(0, 7) ? today() : e.m + '-01' }, { k: 'yearly', l: 'Repeats', t: 'select', half: 1, o: [['', 'Just once'], ['1', 'Every year']] }], x => { x.yearly = !!x.yearly; }); return 0; },
  delDate: e => { toast('Removed.', Store.del('dates', e.id)); },
  motto() { editor({ title: 'Name your year', fields: [{ k: 'motto', l: `${cfg().year}, …`, v: cfg().motto, ph: 'the year of saying yes' }], save: d => { setCfg(d); } }); return 0; },
  newGoal: e => { E.goal(null, { area: e.area, title: e.t }); return 0; }, editGoal: e => { E.goal(e.id); return 0; },
  spread(e) {
    const g = S.goals[e.id], a = g.start || today(), days = diffDays(a, g.due), n = clamp(Math.min(Math.round(days / 60), +g.target), 2, 6), f = x => g.unit === '$' ? money(x) : `${x.toLocaleString('en-US')} ${g.unit || ''}`.trim();
    const rd = g.target >= 1000 ? 50 : 1;
    Store.edit('goals', e.id, x => { x.steps = Array.from({ length: n }, (_, i) => ({ id: uid(), title: `Reach ${f(i === n - 1 ? +g.target : Math.round(g.target * (i + 1) / n / rd) * rd)}`, date: addDays(a, Math.round(days * (i + 1) / n)), done: false })); });
  },
  newHabit: () => { E.habit(); return 0; }, editHabit: e => { E.habit(e.id); return 0; }, addHabit: e => Store.put('habits', uid(), { title: e.t, per: 7, order: Date.now() }), wakeHabit: e => Store.edit('habits', e.id, h => { h.archived = false; }),
  oldThanks: () => { const a = allThanks().filter(x => x.d !== today()); V.pick = a[Math.floor(Math.random() * a.length)]; },
  delThanks: e => { const old = day(e.d).thanks; editDay(e.d, d => { d.thanks.splice(+e.i, 1); }); toast('Removed.', () => editDay(e.d, d => { d.thanks = old; })); },
  editThanks(e) { editor({ title: dLong(e.d), fields: [{ k: 't', l: 'Grateful for', v: day(e.d).thanks[e.i], req: 1 }], save: f => { editDay(e.d, d => { d.thanks[e.i] = f.t; }); }, del: () => { const old = day(e.d).thanks; editDay(e.d, d => { d.thanks.splice(+e.i, 1); }); return () => editDay(e.d, d => { d.thanks = old; }); } }); return 0; },
  moreThanks: () => { V.moreThanks = (V.moreThanks || 60) + 120; },
  newProject: () => { E.project(); return 0; }, editProject: e => { E.project(e.id); return 0; }, projHour: e => Store.edit('projects', e.id, p => { p.min = (p.min || 0) + 60; }), projDone: e => toggleItem('project:' + e.id),
  newJob: () => { E.job(); return 0; }, editJob: e => { E.job(e.id); return 0; }, jobMove: e => Store.edit('jobs', e.id, j => { j.stage = STAGES[clamp(STAGES.findIndex(s => s[0] === j.stage) + +e.n, 0, 4)][0]; if (j.stage !== 'saved') j.applied ||= today(); }),
  delMoney: e => { toast('Entry deleted.', Store.del('money', e.id)); },
  newPot: () => { A.editPot({}); return 0; },
  editPot(e) { const ps = cfg().pots || [], p = ps.find(x => x.id === e.id) || {}; editor({ title: p.id ? 'Edit savings pot' : 'New savings pot', fields: [{ k: 'name', l: 'Saving for', v: p.name, req: 1, ph: 'Trip fund' }, { k: 'target', l: 'Target amount', t: 'number', v: p.target || '' }], save: d => { setCfg({ pots: p.id ? ps.map(x => x.id === p.id ? { ...x, ...d } : x) : [...ps, { id: uid(), ...d }] }); }, del: p.id && (() => { setCfg({ pots: ps.filter(x => x.id !== p.id) }); return () => setCfg({ pots: ps }); }) }); return 0; },
  newTrip: () => { E.trip(); return 0; }, editTrip: e => { E.trip(e.id); return 0; }, newHobby: () => { E.hobby(); return 0; }, editHobby: e => { E.hobby(e.id); return 0; }, hobbyLog: e => Store.edit('hobbies', e.id, h => { flip(h.log ||= {}, today()); }),
  newBook: () => { E.book(); return 0; }, editBook: e => { E.book(e.id); return 0; }, pages: e => Store.edit('books', e.id, b => { b.page = Math.min(b.pages, (b.page || 0) + 10); }), bookDone: e => Store.edit('books', e.id, b => { b.state = 'done'; b.finished = today(); b.page = b.pages || 0; }), bookStart: e => Store.edit('books', e.id, b => { b.state = 'reading'; }),
  newLetter() { editor({ title: 'A letter to future me', okLabel: 'Seal it', fields: [{ k: 'text', l: 'Dear me', t: 'area', rows: 8, req: 1, ph: 'What do you hope is true? What should you not forget?' }, { k: 'opens', l: 'Opens on', t: 'date', req: 1, v: `${cfg().year}-12-31` }], save: d => { Store.put('letters', uid(), { ...d, written: today() }); toast(`Sealed until ${dShort(d.opens)}.`); } }); return 0; },
  readLetter(e) { const l = S.letters[e.id]; show(`<h2 id="dlg-t">Written ${dLong(l.written)}, ${l.written.slice(0, 4)}</h2><p class="hand big pre">${esc(l.text)}</p><div class="row foot"><button class="btn">Close</button></div>`); return 0; },
  delLetter: e => { toast('Letter thrown away.', Store.del('letters', e.id)); },
  hide: e => { const h = cfg().hidden; setCfg({ hidden: h.includes(e.k) ? h.filter(x => x !== e.k) : [...h, e.k] }); },
  demo: () => { Store.enterDemo(exampleData()); go('today', { day: today() }); return 0; },
  endDemo: () => { Store.leaveDemo(); main.innerHTML = ''; V.tab = 'today'; V.pick = null; render(true); if (S.settings.main) return; $('#w-name').focus(); return 0; },
  addPics: e => { const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', multiple: !e.slot }); i.onchange = () => addPics([...i.files], e.slot); i.click(); return 0; },
  addWords: () => { wordsBox(); return 0; },
  backup: async () => { await backup(); }, wipe() { confirmBox('Erase everything?', 'This deletes every plan, goal, entry and photo from this browser. Without a backup it cannot be undone.', 'Erase it all', () => { for (const b of L('board')) Pics.drop(b.img); if (Store.demo) Store.leaveDemo(); Store.replaceAll({}); main.innerHTML = ''; }); return 0; },
  restore() { const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' }); i.onchange = () => i.files[0] && restore(i.files[0]); i.click(); return 0; },
};
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-a]'); if (!el || el.disabled) return;
  const r = await A[el.dataset.a]?.({ ...el.dataset });
  if (r !== 0) { stale = false; render(); }
});

/* ---------- fields and quick-add forms ---------- */
const IN = {
  sleep: (e, v) => editDay(e.d, d => { d.sleep = +v; }), timerRef: (e, v) => Timer.set({ ref: v }),
  top3: (e, v) => Store.edit('weeks', e.m, w => { w.top ||= []; for (let i = 0; i < 3; i++) w.top[i] ||= { t: '' }; w.top[e.i].t = v; if (!v) w.top[e.i].done = false; }),
  monthFocus: (e, v) => Store.edit('months', e.m, m => { m.focus = v; }), quarter: (e, v) => Store.edit('years', e.y, y => { y.q ||= ['', '', '', '']; y.q[e.i] = v; }),
  goalMonth: (e, v) => Store.edit('goals', e.id, g => { (g.months ||= {})[e.m] = v; }),
  cfg: (e, v) => setCfg({ [e.k]: v }), cfgNum: (e, v, el) => { if (el.checkValidity() && v) setCfg({ [e.k]: +v }); }, cfgTags: (e, v) => setCfg({ tags: [...new Set(v.split(',').map(x => x.trim()).filter(Boolean))] }),
};
document.addEventListener('change', e => { const k = e.target.dataset.in; if (!k) return; IN[k]({ ...e.target.dataset }, e.target.type === 'number' ? e.target.value : e.target.value.trim(), e.target); softRender(); });
document.addEventListener('input', e => { const k = e.target.dataset.live; if (k) { V[k] = e.target.value; render(); } });
const FM = {
  addTask(e, f) { const p = parseEntry(f.t, e.d); Store.put('tasks', uid(), { title: p.title, time: p.time, part: e.part || '', date: e.d }); },
  setOne: (e, f) => editDay(e.d, d => { d.one = f.t; d.oneDone = false; }), addThanks: (e, f) => addThanks(e.d, f.t),
  addMonth: (e, f) => Store.edit('months', e.m, m => { (m.list ||= []).push({ id: uid(), t: f.t }); }),
  addStep: (e, f) => Store.edit('goals', e.id, g => { (g.steps ||= []).push({ id: uid(), title: f.t, date: f.d, done: false }); }), addTodo: (e, f) => Store.edit('trips', e.id, t => { (t.todo ||= []).push({ id: uid(), title: f.t, date: f.d, done: false }); }),
  goalNow: (e, f) => { const old = S.goals[e.id].now; Store.edit('goals', e.id, g => { g.now = +((+g.now || 0) + +f.t).toFixed(2); }); toast('Progress added.', () => Store.edit('goals', e.id, g => { g.now = old; })); },
  addMoney(e, f) { const pots = cfg().pots || [], pot = f.type === 'saved' ? f.pot || '' : ''; Store.put('money', uid(), { type: f.type, amount: +f.amount, cat: f.cat || (pot && pots.find(p => p.id === pot)?.name) || 'Other', date: f.date, note: f.note, pot }); V.month = f.date.slice(0, 7); toast('Added.'); },
  start(e, f, el) {
    setCfg({ name: f.name, motto: f.motto, year: DEF.year });
    [0, 1, 2].forEach(i => { if (f['g' + i]) Store.put('goals', uid(), { title: f['g' + i], area: $(`#w-g${i}`, el).dataset.area, due: `${DEF.year}-12-31`, start: today(), order: Date.now() + i, steps: [], now: 0 }); });
    navigator.storage?.persist?.();
    go(L('goals').length ? 'goals' : 'today');
  },
};
document.addEventListener('submit', e => {
  const k = e.target.dataset.f; if (!k) return; e.preventDefault();
  const f = Object.fromEntries([...new FormData(e.target)].map(([a, b]) => [a, b.trim()])), first = $('input', e.target);
  if ('t' in f && !f.t) return first.focus();
  FM[k]({ ...e.target.dataset }, f, e.target);
  e.target.reset(); if (first && !dlg.open) first.focus({ preventScroll: true });
  if (k !== 'start') render();
});

/* ---------- vision board ---------- */
async function addPics(files, slot) {
  let n = L('board').filter(b => b.kind === 'photo').length;
  const used = L('board').map(b => b.slot);
  for (const f of files.filter(x => x.type.startsWith('image/'))) {
    try {
      const img = await Pics.add(await Pics.shrink(f)), k = slot != null ? +slot : FRAMES.findIndex((_, i) => !used.includes(i)), [x, y, w, r] = FRAMES[k] || [12 + n * 9 % 60, 12 + n * 13 % 50, 22, n % 2 ? 3 : -3];
      Store.put('board', uid(), { kind: 'photo', img, text: '', x, y, w, r, z: Date.now(), ...(k >= 0 ? { slot: k } : {}) }); used.push(k); n++; slot = null;
    } catch { toast('That photo could not be saved.'); }
  }
  render();
}
function wordsBox(id) {
  const b = S.board[id] || {};
  editor({ title: b.kind === 'photo' ? 'Photo' : id ? 'Words' : 'Add words', okLabel: id ? 'Save' : 'Add', fields: [{ k: 'text', l: b.kind === 'photo' ? 'Caption' : 'Words', v: b.text, req: b.kind !== 'photo' }, ...(b.kind === 'photo' ? [] : [{ k: 'kind', l: 'On', t: 'select', v: b.kind || 'note', o: [['note', 'A page from the journal'], ['label', 'A small label']], half: 1 }]), { k: 'r', l: 'Tilt', t: 'select', v: b.r || 0, half: 1, o: [[-6, 'Left a lot'], [-3, 'Left'], [-2, 'Left a little'], [-1, 'Almost straight'], [0, 'Straight'], [2, 'Right a little'], [3, 'Right'], [6, 'Right a lot']] }],
    save: d => { Store.edit('board', id || uid(), x => Object.assign(x, id ? {} : { x: 37, y: 42, w: d.kind === 'label' ? 16 : 26, z: Date.now() }, d, { r: +d.r })); }, del: id && (() => Store.del('board', id)) });
}
let drag = null;
main.addEventListener('pointerdown', e => {
  const p = e.target.closest('.pin'); if (!p || e.button) return;
  const b = $('#vboard').getBoundingClientRect(), v = S.board[p.dataset.pin];
  drag = { p, b, v: { ...v }, sx: e.clientX, sy: e.clientY, size: e.target.classList.contains('grip'), moved: false }; p.setPointerCapture(e.pointerId); p.style.zIndex = 50;
});
main.addEventListener('pointermove', e => {
  if (!drag) return; const { p, b, v } = drag, dx = (e.clientX - drag.sx) / b.width * 100, dy = (e.clientY - drag.sy) / b.height * 100;
  if (Math.abs(e.clientX - drag.sx) + Math.abs(e.clientY - drag.sy) > 4) drag.moved = true;
  if (!drag.moved) return;
  if (drag.size) p.style.width = (drag.w = clamp(v.w + dx, 8, 70)) + '%'; else { p.style.left = (drag.x = clamp(v.x + dx, -4, 96)) + '%'; p.style.top = (drag.y = clamp(v.y + dy, -4, 94)) + '%'; }
});
main.addEventListener('pointerup', () => {
  if (!drag) return; const g = drag, id = g.p.dataset.pin; drag = null;
  if (!g.moved) return wordsBox(id);
  Store.edit('board', id, x => { if (g.size) x.w = g.w; else { x.x = g.x; x.y = g.y; } x.z = Date.now(); }); render();
});
main.addEventListener('pointercancel', () => { if (drag) { drag = null; render(); } });

/* ---------- backup ---------- */
async function backup() {
  const pics = {}; for (const b of L('board')) if (b.img) try { pics[b.img] = await Pics.dataUrl(b.img); } catch { /* photo missing: keep the rest */ }
  const url = URL.createObjectURL(new Blob([JSON.stringify({ app: 'fieldjournal', version: 1, saved: today(), data: S, pics })], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: `field-journal-${today()}.json` }).click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
  if (!Store.demo) localStorage.setItem('fieldjournal.backup', today());
}
async function restore(file) {
  let j; try { j = JSON.parse(await file.text()); } catch { /* handled below */ }
  if (j?.app !== 'fieldjournal' || !j.data) return toast('That file is not a field journal backup.');
  const run = async () => {
    if (Store.demo) Store.leaveDemo();
    const map = {}; for (const [k, u] of Object.entries(j.pics || {})) try { map[k] = await Pics.add(dataToBlob(u)); } catch { /* skip a bad photo */ }
    for (const b of Object.values(j.data.board || {})) if (b.img) b.img = map[b.img] || '';
    Store.replaceAll(j.data); V.tab = 'today'; render(true); toast(`Restored from ${dShort(j.saved)}.`);
  };
  if (Object.keys(S.settings).length && !Store.demo) confirmBox('Replace what is here?', `Everything in this browser is swapped for the backup from ${dShort(j.saved)}.`, 'Replace it', run); else run();
}

/* ---------- keyboard, day change, start ---------- */
addEventListener('keydown', e => {
  const t = e.target;
  if (t.classList?.contains('pin')) {
    const m = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (m) { e.preventDefault(); const id = t.dataset.pin; Store.edit('board', id, x => { x.x = clamp(x.x + m[0], -4, 96); x.y = clamp(x.y + m[1] * 1.5, -4, 94); }); t.style.left = S.board[id].x + '%'; t.style.top = S.board[id].y + '%'; }
    if (e.key === 'Enter') { e.preventDefault(); wordsBox(t.dataset.pin); }
    return;
  }
  if (dlg.open || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(t.tagName) || document.body.classList.contains('first')) return;
  const k = e.key.toLowerCase(), step = { today: 'goDay', week: 'goWeek', habits: 'goWeek', month: 'goMonth', money: 'goMonth', year: 'goYear' }[V.tab];
  if (k === 'n') { e.preventDefault(); capture(); } else if (k === '/') { e.preventDefault(); searchBox(); }
  else if (k === 't') go('today', { day: today() }); else if (k === 'w') go('week'); else if (k === 'g') go('goals');
  else if ((k === '[' || k === ']') && step) { A[step]({ n: k === '[' ? -1 : 1 }); render(); }
});
let paintT; addEventListener('resize', () => { clearTimeout(paintT); paintT = setTimeout(() => Stage.paint(main), 150); const p = innerWidth < 760; if (p !== phoneW) { phoneW = p; if (document.body.classList.contains('first')) main.innerHTML = ''; render(); } });
let lastDay = today();
setInterval(() => { if (today() !== lastDay) { if (V.day === lastDay) V.day = today(); lastDay = today(); if (!dlg.open && !/INPUT|TEXTAREA/.test(document.activeElement?.tagName)) render(); } }, 30000);

(async () => {
  await Store.start();
  const t = location.hash.slice(1); if (VIEWS[t]) V.tab = t;
  render(true);
  if ('serviceWorker' in navigator && isSecureContext) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
