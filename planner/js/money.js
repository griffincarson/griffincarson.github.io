/* The Money page. It opens on the whole year, and adding an entry never hides the ones already there. */
Object.assign(V, { mspan: '', myear: 0, mmonth: '', mmore: false });
const monthsOf = y => Array.from({ length: 12 }, (_, i) => `${y}-${String(i + 1).padStart(2, '0')}`);
const MKIND = [['in', 'came in'], ['out', 'went out'], ['saved', 'saved']];
const totals = ms => { const t = { in: 0, out: 0, saved: 0 }; for (const m of ms) t[m.type] += +m.amount || 0; return { ...t, left: t.in - t.out - t.saved }; };
/* First visit: this year, or the latest year with entries if this one has none yet. */
function moneySpan() {
  const ys = L('money').map(m => m.date.slice(0, 4)).sort(), now = today().slice(0, 4);
  if (!V.mspan) { V.mspan = 'year'; V.myear = +(ys.includes(now) || !ys.length ? now : ys.at(-1)); }
  V.mmonth ||= V.myear === +now ? today().slice(0, 7) : `${V.myear}-12`;
  return V.mspan;
}
const inSpan = d => V.mspan === 'all' || (V.mspan === 'year' ? d.slice(0, 4) === String(V.myear) : d.slice(0, 7) === V.mmonth);
/* If a new entry falls outside what is on screen, widen the view until it and everything else fits. */
function widenFor(d) { if (!inSpan(d) && V.mspan === 'month' && d.slice(0, 4) === V.mmonth.slice(0, 4)) { V.mspan = 'year'; V.myear = +d.slice(0, 4); } if (!inSpan(d)) V.mspan = 'all'; }
const niceTop = v => { const p = 10 ** Math.floor(Math.log10(Math.max(v, 1))); return [1, 2, 4, 5, 10].map(k => k * p).find(k => k >= v); };
const compact = n => n >= 1000 ? '$' + +(n / 1000).toFixed(1) + 'K' : '$' + n;

function moneyChart(all) {
  let keys, name, title;
  if (V.mspan === 'all' && all.length) {
    const ds = all.map(m => m.date).sort(), list = []; for (let k = ds[0].slice(0, 7); k <= ds.at(-1).slice(0, 7) && list.length < 19; k = addMonths(k, 1)) list.push(k);
    if (list.length < 19) { while (list.length < 6) list.push(addMonths(list.at(-1), 1)); keys = list; name = k => `${MN[+k.slice(5) - 1].slice(0, 3)}${k.endsWith('-01') || k === list[0] ? ` ’${k.slice(2, 4)}` : ''}`; title = 'Month by month'; }
    else { keys = [...new Set(ds.map(d => d.slice(0, 4)))]; name = k => k; title = 'Year by year'; }
  } else { const y = V.mspan === 'month' ? V.mmonth.slice(0, 4) : V.myear; keys = monthsOf(y); name = k => MN[+k.slice(5) - 1].slice(0, 3); title = `${y}, month by month`; }
  const full = k => k.length > 4 ? `${MN[+k.slice(5) - 1]} ${k.slice(0, 4)}` : k, rows = keys.map(k => [k, totals(all.filter(m => m.date.startsWith(k)))]), top = niceTop(Math.max(...rows.flatMap(([, t]) => [t.in, t.out, t.saved]), 100));
  return sheet(title, `<span class="lg">${MKIND.map(([k, l]) => `<i class="k-${k}"></i>${l}`).join('')}</span>`, `<div class="scroll"><div class="mchart" style="--n:${keys.length}"><div class="my">${[top, top / 2, 0].map(v => `<span>${compact(v)}</span>`).join('')}</div>${rows.map(([k, t], i) => `<button type="button" class="mc ${V.mspan === 'month' && k === V.mmonth ? 'on' : ''} ${i > keys.length * .6 ? 'tipl' : ''}" data-a="moneyMonth" data-m="${k}" aria-label="${full(k)}: ${money(t.in)} came in, ${money(t.out)} went out, ${money(t.saved)} saved"><span class="mbars">${MKIND.map(([x]) => `<i class="k-${x}" style="height:${t[x] ? Math.max(t[x] / top * 100, 2) : 0}%"></i>`).join('')}</span><small>${name(k)}</small><span class="tip"><b>${full(k)}</b>${MKIND.map(([x, l]) => `<span><i class="k-${x}"></i><b>${money(t[x])}</b> ${l}</span>`).join('')}<span><i></i><b>${money(t.left)}</b> left over</span></span></button>`).join('')}</div></div>
    <details class="mtable"><summary>See it as a table</summary><div class="scroll"><table><thead><tr><th>${keys[0].length > 4 ? 'Month' : 'Year'}</th><th>Came in</th><th>Went out</th><th>Saved</th><th>Left over</th></tr></thead><tbody>${rows.filter(([, t]) => t.in || t.out || t.saved).map(([k, t]) => `<tr><th>${full(k)}</th><td>${money(t.in)}</td><td>${money(t.out)}</td><td>${money(t.saved)}</td><td>${money(t.left)}</td></tr>`).join('') || '<tr><td colspan="5">Nothing logged yet.</td></tr>'}</tbody></table></div></details>`, 'full');
}
function saveGoal(all) {
  const y = V.mspan === 'month' ? V.mmonth.slice(0, 4) : V.mspan === 'year' ? String(V.myear) : today().slice(0, 4), goal = +S.years[y]?.save || 0, got = totals(all.filter(m => m.date.startsWith(y))).saved, now = today(), live = now.slice(0, 4) === y;
  const pace = live ? (diffDays(y + '-01-01', now) + 1) / 365 * 100 : now > y ? 100 : 0, left = goal - got, mo = live ? 13 - +now.slice(5, 7) : 12;
  const line = !goal ? 'Set an amount and this bar tracks it all year.' : left <= 0 ? 'You made it. Anything more is a bonus.' : now.slice(0, 4) > y ? `${money(left)} short of the goal.` : `${money(Math.ceil(left / mo))} a month gets you there by December.${live && got ? ' The upright line marks an even pace.' : ''}`;
  return sheet(`Saved in ${y}`, goal ? `${Math.round(got / goal * 100)}%` : '', `<p class="bigm"><b>${money(got)}</b>${goal ? ` of ${money(goal)}` : ''}</p>${goal ? bar(got / goal * 100, live && left > 0 ? pace : null) : ''}<p class="soft">${line}</p><label class="fl">My savings goal for ${y}<input id="save-${y}" type="number" min="0" step="any" inputmode="decimal" data-in="yearSave" data-y="${y}" value="${goal || ''}" placeholder="5000"></label>`);
}
function vMoney() {
  const span = moneySpan(), all = L('money').sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id)), ms = all.filter(m => inSpan(m.date)), t = totals(ms), pots = cfg().pots || [], hid = all.length - ms.length;
  const label = span === 'all' ? 'All time' : span === 'year' ? String(V.myear) : `${MN[+V.mmonth.slice(5) - 1]} ${V.mmonth.slice(0, 4)}`, when = span === 'all' ? 'yet' : span === 'year' ? `in ${V.myear}` : 'this month';
  const by = k => Object.entries(ms.filter(m => m.type === k).reduce((a, m) => (a[m.cat || 'Other'] = (a[m.cat || 'Other'] || 0) + m.amount, a), {})).sort((a, b) => b[1] - a[1]);
  const bars = k => { const b = by(k), mx = Math.max(...b.map(x => x[1]), 1); return b.length ? `<div class="hbars k-${k}">${b.map(([n, v]) => `<span>${esc(n)}</span>${bar(v / mx * 100)}<b>${money(v)}</b>`).join('')}</div>` : `<p class="soft">Nothing logged ${when}.</p>`; };
  const cats = [...new Set([...all.map(m => m.cat), 'Rent', 'Food', 'Transport', 'School', 'Travel', 'Gear', 'Fun', 'Health', 'Job', 'Family'].filter(Boolean))], max = V.mmore ? 1e6 : 20, groups = {};
  for (const m of ms.slice(0, max)) (groups[m.date.slice(0, 7)] ||= []).push(m);
  const seg = (k, l) => `<button type="button" class="chip ${span === k ? 'on' : ''}" aria-pressed="${span === k}" data-a="moneySpan" data-v="${k}">${l}</button>`;
  return head('Money', `${label}. ${all.length ? `${plural(all.length, 'entry', 'entries')} saved in all.` : 'Every entry you add is kept and counted toward your year.'}`, span === 'all' ? '' : nav('goMoney', label, span)) +
  `<div class="cols mspan"><div class="row"><span class="chips">${seg('year', 'Year')}${seg('month', 'Month')}${seg('all', 'All time')}</span>${hid ? `<button type="button" class="link" data-a="moneySpan" data-v="all">${plural(hid, 'more entry', 'more entries')} outside ${esc(label)}. Show everything</button>` : ''}</div></div>
  <div class="stats">${stat(money(t.in), 'came in', 'k-in')}${stat(money(t.out), 'went out', 'k-out')}${stat(money(t.saved), 'saved', 'k-saved')}${stat(money(t.left), 'left over', 'hi')}</div>
  ${moneyChart(all)}
  <div class="cols two mcols"><div class="col">${sheet('Entries', ms.length ? plural(ms.length, 'entry', 'entries') : '', ms.length ? Object.entries(groups).map(([k, g]) => { const s = totals(ms.filter(m => m.date.startsWith(k))); return `<h3 class="mhead">${MN[+k.slice(5) - 1]} ${k.slice(0, 4)}<span>${[s.in && '+' + money(s.in), s.out && '-' + money(s.out), s.saved && money(s.saved) + ' saved'].filter(Boolean).join(', ')}</span></h3><ul class="plain ledger">${g.map(m => `<li><span>${F(m.date, { month: 'short', day: 'numeric' })}</span><button type="button" class="tt" data-a="editMoney" data-id="${m.id}"><b>${esc(m.cat || 'Other')}</b>${m.note ? `<small>${esc(m.note)}</small>` : ''}</button><em class="${m.type}">${m.type === 'in' ? '+' : m.type === 'out' ? '-' : ''}${money(m.amount)}${m.type === 'saved' ? '<small>saved</small>' : ''}</em>${icb('x', 'Delete entry', 'delMoney', { id: m.id }, 'faint')}</li>`).join('')}</ul>`; }).join('') + (ms.length > max ? `<p>${btn(`Show all ${ms.length} entries`, 'moneyMore', 'ghost')}</p>` : '') : `<p class="soft">Nothing logged ${when}.</p>`)}
  ${sheet('Where it went', label, bars('out'))}${sheet('Where it came from', label, bars('in'))}</div>
  <div class="col">${sheet('Add money', '', `<form data-f="addMoney" class="mform"><label>What happened<select id="mo-type" name="type"><option value="out">I spent</option><option value="in">I got paid</option><option value="saved">I saved</option></select></label><label>Amount<input id="mo-amt" name="amount" type="number" min="0.01" step="0.01" inputmode="decimal" required placeholder="0"></label><label>For<input id="mo-cat" name="cat" list="cats" placeholder="Food" maxlength="40" autocomplete="off"></label><label>Day<input id="mo-day" name="date" type="date" value="${today()}" required></label>${pots.length ? `<label class="wide">If saved, put it in<select id="mo-pot" name="pot">${pots.map(p => `<option value="${esc(p.id)}">${esc(p.name)}</option>`).join('')}</select></label>` : ''}<label class="wide">Note<input id="mo-note" name="note" placeholder="Optional" maxlength="120"></label><button class="btn wide">Add</button><datalist id="cats">${cats.map(x => `<option value="${esc(x)}">`).join('')}</datalist></form>`)}
  ${saveGoal(all)}
  ${sheet('Saving for', '', `${pots.map(p => { const v = sum(all.filter(m => m.type === 'saved' && m.pot === p.id).map(m => m.amount)); return `<div class="pot"><button type="button" class="link" data-a="editPot" data-id="${esc(p.id)}">${esc(p.name)}</button><span>${money(v)}${p.target ? ` of ${money(p.target)}` : ''}</span>${p.target ? bar(v / p.target * 100) : ''}</div>`; }).join('')}${btn(pots.length ? 'Add another' : 'Start a savings pot', 'newPot', 'ghost')}`)}</div></div>`;
}
VIEWS.money = vMoney;
Object.assign(A, {
  moneySpan: e => { if (e.v === 'month' && V.mspan === 'year') V.mmonth = `${V.myear}-${V.mmonth.slice(5)}`; if (e.v === 'year' && V.mspan === 'month') V.myear = +V.mmonth.slice(0, 4); V.mspan = e.v; },
  goMoney: e => { const n = +e.n; if (V.mspan === 'month') V.mmonth = n ? addMonths(V.mmonth, n) : today().slice(0, 7); else if (V.mspan === 'year') V.myear = n ? V.myear + n : +today().slice(0, 4); },
  moneyMonth: e => { if (e.m.length < 5) { V.mspan = 'year'; V.myear = +e.m; } else if (V.mspan === 'month' && V.mmonth === e.m) { V.mspan = 'year'; V.myear = +e.m.slice(0, 4); } else { V.mspan = 'month'; V.mmonth = e.m; } },
  moneyMore: () => { V.mmore = true; },
  editMoney(e) {
    const m = S.money[e.id], pots = cfg().pots || [];
    editor({ title: 'Edit entry', fields: [{ k: 'type', l: 'What happened', t: 'select', half: 1, v: m.type, o: [['out', 'I spent'], ['in', 'I got paid'], ['saved', 'I saved']] }, { k: 'amount', l: 'Amount', t: 'number', half: 1, v: m.amount, req: 1 }, { k: 'cat', l: 'For', half: 1, v: m.cat }, { k: 'date', l: 'Day', t: 'date', half: 1, v: m.date, req: 1 }, ...(pots.length ? [{ k: 'pot', l: 'Savings pot', t: 'select', v: m.pot, o: [['', 'None'], ...pots.map(p => [p.id, p.name])] }] : []), { k: 'note', l: 'Note', v: m.note }],
      save: d => { Store.edit('money', e.id, x => { Object.assign(x, d); if (x.type !== 'saved') x.pot = ''; x.cat ||= 'Other'; }); widenFor(d.date); }, del: () => Store.del('money', e.id) }); return 0;
  },
});
IN.yearSave = (e, v, el) => { if (el.checkValidity()) Store.edit('years', e.y, y => { y.save = +v || 0; }); };
FM.addMoney = (e, f) => {
  const pots = cfg().pots || [], pot = f.type === 'saved' ? f.pot || '' : '';
  Store.put('money', uid(), { type: f.type, amount: +f.amount, cat: f.cat || (pot && pots.find(p => p.id === pot)?.name) || 'Other', date: f.date, note: f.note, pot });
  widenFor(f.date); toast(`Added to ${MN[+f.date.slice(5, 7) - 1]} ${f.date.slice(0, 4)}.`);
};
