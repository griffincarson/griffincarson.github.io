/* What the data means: the day's plan, goal progress, streaks, patterns. */
const L = c => Object.entries(S[c]).map(([id, v]) => ({ id, ...v }));
const DEF = {
  name: '', year: new Date().getMonth() >= 10 ? new Date().getFullYear() + 1 : new Date().getFullYear(), motto: '', theme: 'auto',
  water: 8, sleep: 8, focus: 60, books: 12, hidden: [], pots: [],
  tags: ['Good sleep', 'Exercise', 'Friends', 'Family', 'Outdoors', 'Scrolling', 'Late night', 'Stress'],
};
const cfg = () => ({ ...DEF, ...S.settings.main });
const setCfg = o => Store.edit('settings', 'main', v => Object.assign(v, o));
const day = d => S.days[d] || {};
const editDay = (d, fn) => Store.edit('days', d, fn);
/* Mood is logged as weather, 1 to 5. */
const MOODS = ['Storm', 'Rain', 'Cloud', 'Fair', 'Clear'];
const PARTS = [['am', 'Morning'], ['pm', 'Afternoon'], ['eve', 'Evening']];
const partOf = (t, fallback) => !t ? fallback || 'am' : t < '12:00' ? 'am' : t < '17:00' ? 'pm' : 'eve';

/* ---------- the plan: one list built from every page ---------- */
const repeatsOn = (t, d) => d >= t.date && !t.skip?.[d] && (t.repeat === 'day' || (t.repeat === 'weekday' && dow(d) < 5) || (t.repeat === 'week' && dow(d) === dow(t.date)));
function dayItems(d) {
  const out = [];
  for (const t of L('tasks')) {
    if (t.repeat ? !repeatsOn(t, d) : t.date !== d) continue;
    const g = t.goal && S.goals[t.goal];
    out.push({ key: 'task:' + t.id, title: t.title, time: t.time, part: partOf(t.time, t.part), done: t.repeat ? !!t.on?.[d] : !!t.done, sub: [fmtT(t.time), g?.title, t.note, t.repeat && 'repeats'] });
  }
  for (const g of L('goals')) for (const s of g.steps || []) if (s.date === d) out.push({ key: `step:${g.id}:${s.id}`, title: s.title, part: 'am', done: !!s.done, goal: true, sub: ['Goal', g.title] });
  for (const t of L('trips')) for (const x of t.todo || []) if (x.date === d) out.push({ key: `trip:${t.id}:${x.id}`, title: x.title, part: 'pm', done: !!x.done, sub: ['Trip', t.title] });
  for (const j of L('jobs')) if (j.date === d && j.next && j.stage !== 'closed') out.push({ key: 'job:' + j.id, title: j.next, part: 'pm', done: !!j.nextDone, sub: ['Job', j.company] });
  for (const p of L('projects')) if (p.due === d) out.push({ key: 'project:' + p.id, title: p.title + ' is due', part: 'am', done: !!p.done, sub: ['Project'] });
  return out.map(i => ({ ...i, sub: i.sub.filter(Boolean).join(' · ') })).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
}
const datesOn = d => [...L('dates').filter(x => x.date === d || (x.yearly && x.date.slice(5) === d.slice(5))), ...L('trips').filter(t => t.from && t.stage !== 'idea' && d >= t.from && d <= (t.to || t.from)).map(t => ({ id: t.id, title: t.title, trip: true }))];

function toggleItem(key, d) {
  const [k, id, sid] = key.split(':');
  if (k === 'task') Store.edit('tasks', id, t => {
    if (t.repeat) { t.on = t.on || {}; t.on[d] ? delete t.on[d] : t.on[d] = 1; }
    else { t.done = !t.done; t.doneOn = t.done ? today() : ''; }
  });
  if (k === 'step') Store.edit('goals', id, g => { const s = g.steps.find(x => x.id === sid); s.done = !s.done; s.doneOn = s.done ? today() : ''; });
  if (k === 'trip') Store.edit('trips', id, t => { const x = t.todo.find(y => y.id === sid); x.done = !x.done; });
  if (k === 'job') Store.edit('jobs', id, j => { j.nextDone = !j.nextDone; });
  if (k === 'project') Store.edit('projects', id, p => { p.done = !p.done; p.doneOn = p.done ? today() : ''; });
}
/* to = a date, '' for "no date", or null to let it go */
function moveItem(key, from, to) {
  const [k, id, sid] = key.split(':');
  if (k === 'task') {
    const t = S.tasks[id];
    if (t.repeat) {
      Store.edit('tasks', id, x => { (x.skip = x.skip || {})[from] = 1; });
      if (to !== null) Store.put('tasks', uid(), { title: t.title, time: t.time || '', part: t.part || '', note: t.note || '', goal: t.goal || '', date: to });
    } else if (to === null) Store.del('tasks', id);
    else Store.edit('tasks', id, x => { x.date = to; });
  }
  if (k === 'step') Store.edit('goals', id, g => { g.steps.find(x => x.id === sid).date = to || ''; });
  if (k === 'trip') Store.edit('trips', id, t => { t.todo.find(x => x.id === sid).date = to || ''; });
  if (k === 'job') Store.edit('jobs', id, j => { j.date = to || ''; });
  if (k === 'project' && to) Store.edit('projects', id, p => { p.due = to; });
}
function carriedOver() {
  const now = today(), out = [];
  for (const x of L('tasks')) if (!x.repeat && x.date && x.date < now && !x.done) out.push({ key: 'task:' + x.id, title: x.title, from: x.date });
  for (const g of L('goals')) for (const s of g.steps || []) if (s.date && s.date < now && !s.done) out.push({ key: `step:${g.id}:${s.id}`, title: s.title, from: s.date, goal: g.title });
  for (const t of L('trips')) for (const x of t.todo || []) if (x.date && x.date < now && !x.done) out.push({ key: `trip:${t.id}:${x.id}`, title: x.title, from: x.date, goal: t.title });
  for (const j of L('jobs')) if (j.next && j.date && j.date < now && !j.nextDone && j.stage !== 'closed') out.push({ key: 'job:' + j.id, title: `${j.next}, ${j.company}`, from: j.date });
  return out.sort((a, b) => b.from.localeCompare(a.from));
}

/* ---------- goals ---------- */
const AREAS = ['Career', 'Health', 'Travel', 'Hobbies', 'School', 'Money', 'Growth', 'People'];
function goalMath(g) {
  const st = g.steps || [], done = st.filter(s => s.done).length;
  const p = g.target ? clamp(((+g.now || 0) / g.target) * 100, 0, 100) : st.length ? done / st.length * 100 : 0;
  const start = g.start || today(), due = g.due || `${cfg().year}-12-31`, span = Math.max(1, diffDays(start, due));
  const pace = clamp(diffDays(start, today()) / span * 100, 0, 100);
  const next = st.filter(s => !s.done).sort((a, b) => (a.date || '9').localeCompare(b.date || '9'))[0];
  const status = p >= 100 ? 'Done' : due < today() ? 'Past its date' : pace > 4 && p < pace - 12 ? 'Behind an even pace' : pace > 4 && p > pace + 8 ? 'Ahead' : 'On pace';
  return { p: Math.round(p), pace, due, next, status, done, total: st.length };
}
const goalsSorted = () => L('goals').sort((a, b) => (a.order || 0) - (b.order || 0));
const openGoals = () => goalsSorted().filter(g => goalMath(g).p < 100);
const goalSuggestions = () => openGoals().map(g => ({ g, s: goalMath(g).next })).filter(x => x.s).sort((a, b) => (a.s.date || '9').localeCompare(b.s.date || '9'));

/* ---------- habits ---------- */
const habits = () => L('habits').filter(h => !h.archived).sort((a, b) => (a.order || 0) - (b.order || 0));
const ticked = (h, d) => !!day(d).h?.[h.id];
const weekDays = m => Array.from({ length: 7 }, (_, i) => addDays(m, i));
function habitStats(h, mon) {
  const wk = weekDays(mon).filter(d => ticked(h, d)).length, ym = mon.slice(0, 7);
  let run = 0, d = today(); if (!ticked(h, d)) d = addDays(d, -1);
  while (ticked(h, d) && run < 999) { run++; d = addDays(d, -1); }
  const month = Object.keys(S.days).filter(x => x.startsWith(ym) && ticked(h, x)).length;
  return { wk, run, month };
}

/* ---------- gratitude ---------- */
const allThanks = () => Object.keys(S.days).filter(d => day(d).thanks?.length).sort().reverse().flatMap(d => day(d).thanks.map((t, i) => ({ d, t, i })));
function thanksRun() { let n = 0, d = today(); if (!day(d).thanks?.length) d = addDays(d, -1); while (day(d).thanks?.length) { n++; d = addDays(d, -1); } return n; }
const norm = s => s.toLowerCase().replace(/[^\p{L}\p{N} ]/gu, '').replace(/^(my|the|a|an)\s+/, '').trim();
const seenBefore = (t, d) => allThanks().find(x => x.d !== d && norm(x.t) === norm(t));

/* Every ten habit ticks in a year grow one tree in the valley. */
const PER_TREE = 10;
const yearTicks = y => sum(Object.keys(S.days).filter(d => d.startsWith(y)).map(d => Object.keys(day(d).h || {}).length));

/* ---------- summaries ---------- */
function rings(d) {
  const it = dayItems(d), hs = habits(), c = cfg(), D = day(d);
  const r = [['Tasks', it.filter(i => i.done).length, it.length], ['Habits', hs.filter(h => ticked(h, d)).length, hs.length], ['Focus', Math.round(D.focus || 0), c.focus]];
  const live = r.filter(x => x[2] > 0);
  return { r, pct: live.length ? Math.round(avg(live.map(x => Math.min(1, x[1] / x[2]))) * 100) : 0 };
}
function rangeStats(a, b) {
  const ds = Object.keys(S.days).filter(d => d >= a && d <= b), inR = d => d && d >= a && d <= b;
  let plans = 0, open = 0;
  for (const t of L('tasks')) {
    if (t.repeat) plans += Object.keys(t.on || {}).filter(inR).length;
    else if (inR(t.date)) t.done ? plans++ : open++;
  }
  const steps = L('goals').flatMap(g => (g.steps || []).filter(s => s.done && inR(s.doneOn)).map(s => ({ ...s, goal: g.title })));
  const en = ds.filter(d => day(d).energy);
  return {
    plans: plans + steps.length, open, steps,
    ticks: sum(ds.map(d => Object.keys(day(d).h || {}).length)), focus: sum(ds.map(d => day(d).focus)), water: sum(ds.map(d => day(d).water)),
    logged: ds.filter(d => day(d).mood).length, energy: avg(en.map(d => day(d).energy)), en,
    sleep: avg(ds.filter(d => day(d).sleep).map(d => day(d).sleep)),
    good: ds.sort().flatMap(d => (day(d).thanks || []).map(x => [d, x])),
    saved: sum(L('money').filter(m => m.type === 'saved' && inR(m.date)).map(m => m.amount)),
    books: L('books').filter(x => x.state === 'done' && inR(x.finished)).length,
  };
}

/* Patterns only appear once there are enough days on both sides to compare. */
function insights() {
  const out = [], cut = addDays(today(), -84), ds = Object.keys(S.days).filter(d => d >= cut && day(d).energy);
  const e = a => avg(a.map(d => day(d).energy)), f = n => n.toFixed(1), add = (icon, text, tab) => out.push({ icon, text, tab });
  for (const g of openGoals()) {
    const m = goalMath(g);
    if (!m.total) add('flag', `<b>${esc(g.title)}</b> has no steps yet. Give it one small step with a date.`, 'goals');
    else if (m.status === 'Behind an even pace') add('down', `<b>${esc(g.title)}</b> is ${m.p}% there. An even pace would be ${Math.round(m.pace)}% by now.`, 'goals');
    else if (m.next && !m.next.date) add('flag', `The next step for <b>${esc(g.title)}</b> has no day, so it won't show up in your plan.`, 'goals');
  }
  const sl = ds.filter(d => day(d).sleep), hi = sl.filter(d => day(d).sleep >= 7), lo = sl.filter(d => day(d).sleep < 7);
  if (hi.length > 2 && lo.length > 2 && Math.abs(e(hi) - e(lo)) >= .3) add('moon', `After 7 hours of sleep or more your energy averages <b>${f(e(hi))} of 5</b>. With less, ${f(e(lo))}.`, 'reflect');
  const wd = WD.map((n, i) => [n, ds.filter(d => dow(d) === i)]).filter(x => x[1].length > 1).map(([n, a]) => [n, e(a)]).sort((a, b) => b[1] - a[1]);
  if (wd.length > 4 && wd[0][1] - wd.at(-1)[1] >= .4) add('sun', `<b>${wd[0][0]}s</b> are your strongest days. Put hard work there and keep ${wd.at(-1)[0]}s light.`, 'reflect');
  const tg = cfg().tags.map(t => { const a = ds.filter(d => day(d).tags?.includes(t)), b = ds.filter(d => !day(d).tags?.includes(t)); return a.length > 2 && b.length > 2 ? [t, e(a), e(b)] : null; }).filter(Boolean).sort((a, b) => (b[1] - b[2]) - (a[1] - a[2]));
  if (tg.length && tg[0][1] - tg[0][2] >= .3) add('up', `<b>${esc(tg[0][0])}</b> goes with better days: energy ${f(tg[0][1])}, against ${f(tg[0][2])} without it.`, 'reflect');
  const w = tg.at(-1); if (w && w[2] - w[1] >= .3) add('down', `<b>${esc(w[0])}</b> goes with harder days: energy ${f(w[1])}, against ${f(w[2])} without it.`, 'reflect');
  for (const h of habits()) {
    const a = ds.filter(d => ticked(h, d)), b = ds.filter(d => !ticked(h, d));
    if (a.length > 4 && b.length > 4 && e(a) - e(b) >= .5) { add('repeat', `On days you do <b>${esc(h.title)}</b>, energy is ${f(e(a))}. On other days, ${f(e(b))}.`, 'habits'); break; }
  }
  return out;
}

/* Has last week been looked back on? The review is offered from Saturday to Tuesday. */
function reviewDue() {
  const k = dow(today()), m = k >= 5 ? monday(today()) : k <= 1 ? addDays(monday(today()), -7) : null;
  if (!m || S.weeks[m]?.review) return null;
  return Object.keys(S.days).some(d => d >= m && d <= addDays(m, 6)) || L('tasks').some(t => t.date >= m && t.date <= addDays(m, 6)) ? m : null;
}
function weekLetter(m) {
  const s = rangeStats(m, addDays(m, 6)), p = [];
  p.push(s.plans || s.open ? `You finished ${plural(s.plans, 'plan')}${s.open ? ` and left ${s.open} open` : ', and nothing was left open'}.` : 'There were no plans written down this week.');
  if (s.steps.length) p.push(`You moved a goal forward: ${s.steps.map(x => `<b>${esc(x.title)}</b> (${esc(x.goal)})`).join(', ')}.`);
  else if (openGoals().length) p.push('No goal steps were ticked this week. One small step next week is enough to keep a goal moving.');
  const bits = [s.focus && `${fmtMin(s.focus)} of focused work`, s.ticks && plural(s.ticks, 'habit tick'), s.sleep && `${s.sleep.toFixed(1)} hours of sleep a night`].filter(Boolean);
  if (bits.length) p.push(`You also logged ${bits.length > 1 ? bits.slice(0, -1).join(', ') + ' and ' + bits.at(-1) : bits[0]}.`);
  if (s.en.length > 1) { const b = s.en.reduce((a, d) => day(d).energy > day(a).energy ? d : a); p.push(`Your energy averaged ${s.energy.toFixed(1)} of 5, and ${F(b, { weekday: 'long' })} was the high point.`); }
  if (s.good.length) p.push(`You were grateful for ${s.good.slice(0, 3).map(x => `<i>${esc(x[1].replace(/[.!]$/, ''))}</i>`).join('; ')}.`);
  return p;
}

/* ---------- example data, only ever held in memory ---------- */
function exampleData() {
  const t = today(), Y = DEF.year, D = blank(), m = monday(t);
  let r = 7; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  D.settings.main = { ...cfg(), name: 'Sam', motto: 'the year of going outside', hidden: [], pots: [{ id: 'a', name: 'Emergency fund', target: 5000 }] };
  const on = md => `${Y}-${md}`, st = (title, date, done) => ({ id: uid(), title, date, done, doneOn: done ? addDays(t, -2) : '' });
  const start = addDays(t, -20);
  D.goals = {
    g1: { title: 'Land a full-time engineering role', area: 'Career', order: 1, start, due: on('06-30'), months: { [t.slice(0, 7)]: 'Send three tailored applications a week' }, steps: [st('Refresh résumé and portfolio', addDays(t, -3), true), st('List 25 companies I would love to join', t), st('Ask two people for a referral', addDays(t, 4)), st('Practice five technical interviews', on('02-28')), st('Sign an offer', on('06-15'))] },
    g2: { title: 'Run a half marathon', area: 'Health', order: 2, start, due: on('10-17'), steps: [st('Get fitted for running shoes', addDays(t, -6), true), st('Run 5 km without stopping', addDays(t, 6)), st('Run 10 km', on('04-15')), st('Sign up for a race', on('05-01')), st('Race day', on('10-17'))] },
    g3: { title: 'Hike in Patagonia', area: 'Travel', order: 3, start, due: on('11-20'), target: 3200, now: 700, unit: '$', steps: [st('Pick a route and season', addDays(t, 9)), st('Book flights', on('06-01')), st('Break in new boots', on('09-15'))] },
    g4: { title: 'Learn to shoot film', area: 'Hobbies', order: 4, start, due: on('08-31'), target: 10, now: 1, unit: 'rolls', steps: [] },
  };
  const hs = [['Drink water', 7], ['Walk or run', 5], ['Read 10 pages', 5], ['Stretch', 4], ['Phone out of the bedroom', 7], ['Language practice', 5]];
  hs.forEach(([title, per], i) => D.habits['h' + i] = { title, per, order: i });
  const tags = DEF.tags;
  for (let i = 0; i < 120; i++) {
    const d = addDays(t, -i), wk = dow(d); if (rnd() < .1 && i) continue;
    const sleep = Math.round((5.5 + rnd() * 3) * 2) / 2, ex = rnd() < .45;
    const energy = clamp(Math.round(1.4 + (sleep - 5.5) * .7 + (ex ? .8 : 0) + (wk === 1 ? .7 : wk === 4 ? -.5 : 0) + rnd() * 1.2), 1, 5);
    const h = {}; hs.forEach((_, k) => { if (rnd() < .82 - k * .07) h['h' + k] = 1; });
    D.days[d] = { sleep, energy, mood: clamp(energy + (rnd() < .3 ? -1 : 0), 1, 5), water: 4 + Math.floor(rnd() * 5), focus: Math.floor(rnd() * 5) * 25, tags: [...(sleep >= 7 ? [tags[0]] : [tags[6]]), ...(ex ? [tags[1]] : []), ...(rnd() < .25 ? [tags[5]] : [])], h, thanks: i < 9 ? [['Fog lifting off the arboretum.', 'Dinner with old friends.', 'The prototype finally fit.', 'A long call with home.', 'Cold air on the morning run.', 'Laughing in lab.', 'An hour with no phone.', 'Good coffee, good book.', 'Finished early for once.'][i]] : [] };
  }
  Object.assign(D.days[t], { one: 'Send the first application', focus: 25, water: 5 });
  const T = (title, date, o = {}) => D.tasks[uid()] = { title, date, ...o };
  T('Plan the week', addDays(m, -21), { repeat: 'week', time: '08:30', on: { [m]: 1, [addDays(m, -7)]: 1 } });
  T('Easy 3 km run', t, { goal: 'g2', time: '07:30', done: true, doneOn: t }); T('Email professor about lab hours', t, { part: 'am' }); T('Review tolerance stack-up', t, { time: '14:00' }); T('Dinner with roommates', t, { time: '18:30' });
  [['Order bearings and shafts', 0, 1], ['Laundry', 1, 1], ['Team meeting', 2, 1], ['Draft cover letter', 3, 0], ['Call grandma', 5, 0], ['Meal prep', 6, 0]].forEach(([x, n, d]) => { const dd = addDays(m, n); if (dd !== t) T(x, dd, { done: !!d && dd < t, doneOn: dd }); });
  T('Print bracket revision B', addDays(t, 2), { time: '10:00' }); T('Look into summer housing', ''); T('Renew passport', '');
  D.weeks[m] = { top: [{ t: 'Send three applications', done: false }, { t: 'Finish the bracket drawing', done: true }, { t: 'Two early nights', done: false }] };
  D.months[t.slice(0, 7)] = { focus: 'Close out the old year gently and set up the first applications.', list: [{ id: 'a', t: 'Back up laptop', done: true }, { id: 'b', t: 'Pick spring electives' }] };
  D.years[Y] = { q: ['Applications out, base miles in', 'Graduate and sign an offer', 'Long runs, more film, gear list', 'Race, Patagonia, look back'] };
  D.dates = { a: { title: 'Mom’s birthday', date: addDays(t, 11), yearly: true }, b: { title: 'Spring quarter starts', date: on('03-29') } };
  D.projects = { a: { title: 'Senior design prototype', note: 'Team of four', due: on('02-20'), hours: 60, min: 1260 }, b: { title: 'Portfolio refresh', note: 'Two new case studies', due: addDays(t, 12), hours: 12, min: 420 }, c: { title: 'Bike repair stand', note: 'Weekend build', due: '', hours: 8, min: 90 } };
  [['Design Engineer', 'Northwind Robotics', 'interview', 'Prepare a project walkthrough', 3], ['Mechanical Engineer I', 'Harbor Pumps', 'applied', 'Follow up by email', 5], ['Test Engineer', 'Fieldlight', 'applied', '', 0], ['Product Engineer', 'Tern Mobility', 'saved', 'Tailor résumé and apply', 1], ['Systems Engineer', 'Alder Water', 'saved', '', 0], ['R&D Intern', 'Quarry Labs', 'closed', '', 0]].forEach(([title, company, stage, next, n], i) => D.jobs['j' + i] = { title, company, stage, next, date: next ? addDays(t, n) : '', added: addDays(t, -10 + i) });
  const ym = t.slice(0, 8), M = (type, amount, cat, n, pot) => D.money[uid()] = { type, amount, cat, date: ym + String(Math.min(n, +t.slice(8))).padStart(2, '0'), pot: pot || '' };
  M('in', 1240, 'Campus job', 5); M('in', 600, 'Family', 1); M('out', 780, 'Rent', 1); M('out', 212, 'Food', 9); M('out', 64, 'Transport', 12); M('out', 48, 'Fun', 15); M('saved', 250, 'Emergency fund', 6, 'a');
  for (let i = 1; i < 7; i++) { const k = addMonths(t.slice(0, 7), -i), q = (type, amount, cat, d, pot) => D.money[uid()] = { type, amount, cat, date: `${k}-${d}`, pot: pot || '' }; q('in', 1100 + i % 3 * 130, 'Campus job', '05'); if (i % 2) q('in', 600, 'Family', '01'); q('out', 780, 'Rent', '01'); q('out', 180 + i * 17, 'Food', '12'); if (i % 3 === 0) q('out', 240, 'Gear', '18'); q('saved', 60 + i % 4 * 45, 'Emergency fund', '06', 'a'); }
  for (const y of new Set([Y, +t.slice(0, 4)])) D.years[y] = { ...D.years[y], save: 2400 };
  D.money.old = { type: 'saved', amount: 400, cat: 'Emergency fund', date: addDays(t, -45), pot: 'a' };
  [['Freakonomics', 'Steven D. Levitt', 336, 'done', 'Economics', 4], ['Poor Economics', 'Abhijit Banerjee', 320, 'reading', 'Economics', 0, 142], ['The Undercover Economist', 'Tim Harford', 288, 'next', 'Economics'], ['Atomic Habits', 'James Clear', 320, 'done', 'Self help', 5], ['Deep Work', 'Cal Newport', 304, 'next', 'Self help'], ['Essentialism', 'Greg McKeown', 272, 'next', 'Self help'], ['Four Thousand Weeks', 'Oliver Burkeman', 288, 'done', 'Self help', 5],
    ['The Hobbit', 'J. R. R. Tolkien', 310, 'done', 'Fantasy', 5], ['A Wizard of Earthsea', 'Ursula K. Le Guin', 183, 'next', 'Fantasy'], ['The Name of the Wind', 'Patrick Rothfuss', 662, 'next', 'Fantasy'], ['Mistborn', 'Brandon Sanderson', 541, 'next', 'Fantasy'], ['Project Hail Mary', 'Andy Weir', 476, 'reading', 'Science fiction', 0, 90], ['Dune', 'Frank Herbert', 412, 'done', 'Science fiction', 4], ['Children of Time', 'Adrian Tchaikovsky', 600, 'next', 'Science fiction'], ['The Left Hand of Darkness', 'Ursula K. Le Guin', 304, 'next', 'Science fiction'],
    ['Braiding Sweetgrass', 'Robin Wall Kimmerer', 408, 'done', 'Science', 5], ['Structures', 'J. E. Gordon', 424, 'next', 'Science'], ['Sapiens', 'Yuval Noah Harari', 464, 'done', 'History', 4], ['Shoe Dog', 'Phil Knight', 400, 'next', 'Biography'], ['The Overstory', 'Richard Powers', 512, 'next', 'Fiction']].forEach(([title, author, pages, state, genre, rating, page], i) => D.books['b' + i] = { title, author, pages, state, genre, rating: rating || 0, page: page || 0, finished: state === 'done' ? addDays(t, -6 * i) : '', order: i, note: i === 3 ? 'Make it obvious, attractive, easy, satisfying. The two-minute rule actually worked for running.' : '' });
  const td = (title, date, done) => ({ id: uid(), title, date: date || '', done: !!done });
  D.trips = {
    a: { title: 'Lassen snowshoe weekend', place: 'Lassen Volcanic, California', stage: 'booked', from: addDays(t, 23), to: addDays(t, 25), budget: 320, spent: 140, note: 'Two of us, one car.', todo: [td('Rent snowshoes', addDays(t, 10)), td('Check road conditions', addDays(t, 21)), td('Book cabin', '', true)] },
    b: { title: 'Patagonia, the W trek', place: 'Torres del Paine, Chile', stage: 'planning', from: on('11-08'), to: on('11-20'), budget: 3200, spent: 0, note: '', todo: [td('Compare refugio bookings', addDays(t, 14)), td('Check passport expiry')] },
    c: { title: 'Night train through Norway', place: 'Oslo to Bergen', stage: 'idea', from: '', to: '', budget: 0, spent: 0, note: 'Someday, in winter.', todo: [] },
  };
  const lg = (...n) => Object.fromEntries(n.map(x => [addDays(t, -x), 1]));
  D.hobbies = { a: { title: 'Film photography', per: 4, next: 'Shoot a roll at golden hour', log: lg(2, 6, 13, 20, 34) }, b: { title: 'Bouldering', per: 6, next: 'Finish the blue V3', log: lg(1, 4, 8, 11, 15, 18, 25) }, c: { title: 'Guitar', per: 8, next: 'Learn one song all the way through', log: lg(3, 5, 9, 19) } };
  D.letters.a = { text: 'Dear me, I hope you kept building.', written: addDays(t, -30), opens: on('12-31') };
  D.board = { a: { kind: 'note', text: `${Y}: get outside, get hired, get lost once.`, x: 36, y: 40, w: 28, r: -2, z: 5 }, b: { kind: 'label', text: 'slow mornings', x: 43, y: 84, w: 16, r: 3, z: 6 } };
  return D;
}
