'use strict';
/* The screens. Everything that must survive (log, settings, a running workout) goes through commit(),
   which writes to the phone's database first and only then changes what is on screen.
   window.Native is provided by MainActivity.java (Bridge). */
const P = window.Plan;
const N = window.Native;

/* ---------- helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const todayKey = () => P.dayKey(new Date());
const num = n => Number(n).toLocaleString('en-GB', { maximumFractionDigits: 2 });
const compact = n => (n < 10000 ? num(n) : Number(n).toLocaleString('en-GB', { notation: 'compact', maximumFractionDigits: 1 }));
const count = (n, one, many) => `${num(n)} ${n === 1 ? one : many || one + 's'}`;
const two = n => String(Math.floor(n)).padStart(2, '0');
const clock = s => (s < 3600 ? `${Math.floor(s / 60)}:${two(s % 60)}` : `${Math.floor(s / 3600)}:${two(s / 60 % 60)}:${two(s % 60)}`);
const dateText = (d, o) => d.toLocaleDateString('en-GB', o);
const dayName = d => dateText(d, { weekday: 'long' });
const shortDay = d => dateText(d, { weekday: 'short' });
const timeText = d => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', hour12: status.h24 === false });
const sum = a => a.reduce((x, y) => x + y, 0);
const hours = m => (m < 60 ? `${m} min` : `${Math.floor(m / 60)} h${m % 60 ? ` ${m % 60} min` : ''}`);
const mins = s => hours(Math.max(1, Math.round(s.secs / 60)));
const limit = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
const clean = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

const ICON = {
  bell: '<path d="M8.6 10.4 7.3 5.6A2 2 0 0 1 9.2 3h5.6a2 2 0 0 1 1.9 2.6l-1.3 4.8"/><circle cx="12" cy="15" r="6"/>',
  tally: '<path d="M5 5v14M9.5 5v14M14 5v14M18.5 5v14M2.5 16.5 21.5 7.5"/>',
  chart: '<path d="M5 20v-6M12 20V5M19 20v-9"/>',
  alarm: '<circle cx="12" cy="13" r="7"/><path d="M12 9.5V13l2.5 2M4.5 3.5 2.5 6M19.5 3.5l2 2.5"/>',
  bar: '<path d="M2 5h20M5 5v15M19 5v15M9.5 5v4M14.5 5v4"/>',
  dip: '<path d="M2 8h8M14 8h8M4 8v12M20 8v12M8 8v12M16 8v12"/>',
  body: '<circle cx="12" cy="4.800" r="2.300"/><path d="M4 9.500h16M12 9.500V15M12 15l-3.500 6M12 15l3.500 6"/>',
  barbell: '<path d="M1.500 12h21M6.500 6v12M17.500 6v12M3.800 8.500v7M20.200 8.500v7"/>',
  rack: '<path d="M6.500 21V3.500M17.500 21V3.500M2.500 7h19M6.500 14.500h11"/>',
  door: '<path d="M3.500 21h17M6 21V3.500h12V21M14.500 12v1"/>',
  pack: '<path d="M6 20.500V11a6 6 0 0 1 12 0v9.500zM9.500 5V4A1.500 1.500 0 0 1 11 2.500h2A1.500 1.500 0 0 1 14.500 4v1M9 20.500v-6h6v6M10 10h4"/>',
  outside: '<path d="m2 19.500 7-12 4.500 7.500 2.500-4 6 8.500z"/><circle cx="17.500" cy="5.500" r="1.800"/>',
  play: '<path d="M8 5v14l11-7z" fill="currentColor"/>',
  pause: '<path d="M8.5 5.5v13M15.5 5.5v13" stroke-width="4"/>',
  next: '<path d="M6 5.5v13l9-6.5z" fill="currentColor"/><path d="M18.5 5.5v13"/>',
  prev: '<path d="M18 5.5v13L9 12z" fill="currentColor"/><path d="M5.5 5.5v13"/>',
  check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  swap: '<path d="M4 8.5h14l-3.5-3.5M20 15.5H6L9.5 19"/>',
  strength: '<path d="M3.500 17.500C5 9 6.500 5 8 3.500l4 .5v3.500l-2.500 1 .5 4c1-2 3-3 5-3 3 0 5.500 2 5.500 5s-3 6-8.500 6c-3.500 0-6.500-1-8.500-3zM10 12.500c.8 1 2 1.600 3.500 1.700"/>',
  endurance: '<path d="M2.5 12.5h4L9.5 5l5 14 3-6.5h4"/>',
  stretch: '<circle cx="12.5" cy="6.5" r="2.3"/><path d="M4 19h16.5v-3M4 19 9 10.5l9.5 4"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  go: '<path d="m9 5 7 7-7 7"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  minus: '<path d="M5 12h14"/>',
  voice: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6M18 6.500a7.700 7.700 0 0 1 0 11"/>',
  beep: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM15.500 9a4 4 0 0 1 0 6"/>',
  off: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.500 9.500zM16 9.500l5 5M21 9.500l-5 5"/>',
};
const icon = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[n]}</svg>`;
// Every type has its own icon and colour (class t-strength, t-endurance, t-stretch). Equipment sets use the icons bell, body and barbell.
const TYPES = Object.keys(P.TYPES);
const typeIcon = t => `<span class="ti t-${t}">${icon(t)}</span>`;
const typeOf = s => P.typeOf(s.w) || 'strength';

// Competition kettlebells are colour coded by weight. The little bell in the app follows that code.
const BELL = { 8: '#e58fb1', 12: '#4a8fd6', 16: '#f0c419', 20: '#9a6cc9', 24: '#4caf50', 28: '#f08a24', 32: '#e04a3f' };
const bellIcon = kg => `<svg viewBox="0 0 24 24" aria-hidden="true" style="stroke:${BELL[kg] || '#8d9a96'}">${ICON.bell.replace('r="6"', `r="6" fill="${BELL[kg] || '#8d9a96'}"`)}</svg>`;
const KGS = [4, 6, 8, 10, 12, 14, 16, 18, 20, 22, 24, 26, 28, 32, 36, 40];
const STEPS = { reps: [1, 5, 10, 20], sec: [10, 20, 30, 60], min: [1, 5, 10, 20], km: [0.5, 1, 2, 5], kg: [1, 5, 10, 20] };
const ALARM_DEFAULT = '18:00';

/* ---------- data ---------- */
const db = { exercise: [], entry: [], session: [], kv: {} };
let status = {};

function loadAll() {
  const raw = JSON.parse(N.load());
  for (const t of ['exercise', 'entry', 'session']) db[t] = raw[t] || [];
  db.kv = Object.fromEntries((raw.kv || []).map(r => [r.id, r.v]));
}
const put = (t, doc) => ({ t, id: doc.id, doc });
const del = (t, id) => ({ t, id, del: 1 });
const kv = (k, v) => (v === undefined ? del('kv', k) : { t: 'kv', id: k, doc: { id: k, v } });

// All changes of one call are saved together or not at all.
function commit(ops) {
  const err = N.write(JSON.stringify(ops));
  if (err) { toast(`Not saved: ${err}`); return false; }
  for (const o of ops) {
    if (o.t === 'kv') { if (o.del) delete db.kv[o.id]; else db.kv[o.id] = o.doc.v; continue; }
    const at = db[o.t].findIndex(r => r.id === o.id);
    if (o.del) { if (at >= 0) db[o.t].splice(at, 1); } else if (at >= 0) db[o.t][at] = o.doc; else db[o.t].push(o.doc);
  }
  return true;
}
const refreshStatus = () => { status = JSON.parse(N.status()); };

const level = () => db.kv.level ?? 1;
const bell = () => db.kv.kg ?? 16;
const sound = () => db.kv.sound || 'voice';
const alarms = () => db.kv.alarms || { on: false, days: [0, 1, 2, 3, 4, 5, 6].map(d => ({ on: d < 5, t: ALARM_DEFAULT })) };
// The equipment set that was chosen last, and the weights and times that go with it.
const gear = () => (P.SETS[db.kv.gear] ? db.kv.gear : 'bell');
const barKg = load => (db.kv.bar || {})[load] ?? P.LOADS[load].kg;
const trip = w => ({ mins: w.mins, kg: w.kg, ...(db.kv.trips || {})[w.id] });
const planOn = d => P.planFor(d, db.kv.swaps, gear());
const sessionsOn = key => db.session.filter(s => s.day === key);
const exercise = id => db.exercise.find(e => e.id === id);
const entriesOf = id => db.entry.filter(e => e.ex === id);

// The user's exercise that belongs to a library exercise. Creates it (or brings it back) when needed.
function exerciseFor(x) {
  const lib = P.EXERCISES[x];
  const own = db.exercise.find(e => e.lib === x) || db.exercise.find(e => !e.lib && e.unit === lib.unit && clean(e.name) === clean(lib.name));
  if (own && own.lib === x && !own.hidden) return { ex: own };
  const ex = own ? { ...own, lib: x, hidden: 0 } : { id: uid(), name: lib.name, unit: lib.unit, lib: x, at: Date.now() };
  return { ex, op: put('exercise', ex) };
}
// The weight to suggest when something is logged by hand: for barbell and backpack the one from last time.
// That also works for barbell exercises that are no longer part of a workout.
function kgFor(ex) {
  const lib = P.EXERCISES[ex.lib] || {}, old = entriesOf(ex.id).filter(e => e.kg).sort((a, b) => b.ts - a.ts)[0];
  if (lib.kb) return bell();
  if (old) return old.kg;
  return lib.pack ? trip(P.WALKS.find(w => w.walk === ex.lib)).kg : lib.bb ? barKg(lib.load) : 0;
}
function addEntry(ex, n, kg) {
  const e = { id: uid(), ex: ex.id, n, ts: Date.now(), day: todayKey() };
  if (kg) e.kg = kg;
  if (!commit([put('entry', e)])) return;
  render();
  toast(`${num(n)} ${ex.unit} added to ${ex.name}`, 'Undo', () => { commit([del('entry', e.id)]); render(); });
}
function dayTotals(id) {
  const m = {};
  for (const e of entriesOf(id)) m[e.day] = (m[e.day] || 0) + e.n;
  return m;
}
const between = (m, from, to) => sum(Object.keys(m).filter(k => k >= from && k <= to).map(k => m[k]));

// Days with an alarm are training days. The others are optional and cannot be missed. No day chosen means Monday to Friday.
const trains = d => { const a = alarms().days, n = P.weekday(d); return a.some(x => x.on) ? a[n].on : n < 5; };
const missed = d => { const k = P.dayKey(d), start = Math.min(Date.now(), ...db.exercise.map(e => e.at)); return trains(d) && k < todayKey() && k >= P.dayKey(new Date(start)); };
const weekDays = d => { const mon = P.monday(d); return [0, 1, 2, 3, 4, 5, 6].map(n => P.addDays(mon, n)); };

// Workouts in a row without missing a training day. An optional day or an open today does not break it.
function streak() {
  const days = new Set(db.session.map(s => s.day));
  let n = 0, d = new Date();
  for (let k = 0; k < 5000; k++, d = P.addDays(d, -1)) {
    if (days.has(P.dayKey(d))) n++;
    else if (trains(d) && k > 0) break;
  }
  return n;
}

// The alarm shows the name of the day's workout, so Android gets the next weeks in advance.
function sharePlan() {
  const out = {};
  for (let n = 0; n < 60; n++) {
    const d = P.addDays(new Date(), n), w = planOn(d);
    out[P.dayKey(d)] = { name: w.name, focus: P.TYPES[w.type].long, mins: w.walk ? trip(w).mins : 20 };
  }
  N.setPlan(JSON.stringify(out));
}

/* ---------- screen state ---------- */
const ui = { tab: 'today', sheet: null, range: 'day', days: 14 };
const TABS = [['today', 'Today', 'bell'], ['log', 'Log', 'tally'], ['progress', 'Progress', 'chart'], ['alarm', 'Alarm', 'alarm']];
const VIEWS = { today: viewToday, log: viewLog, progress: viewProgress, alarm: viewAlarm };

function render() {
  const v = $('#view'), top = v.scrollTop;
  v.innerHTML = VIEWS[ui.tab]();
  v.scrollTop = top;
  $('#nav').innerHTML = TABS.map(([id, name, ic]) =>
    `<button data-do="tab" data-tab="${id}" ${ui.tab === id ? 'aria-current="page"' : ''}><span>${icon(ic)}</span>${name}</button>`).join('');
  renderSheet();
}
function renderSheet() {
  const box = $('#sheet'), was = $('.panel', box), top = was ? was.scrollTop : 0;
  if (!ui.sheet) { box.hidden = true; box.innerHTML = ''; return backState(); }
  const [title, body] = SHEETS[ui.sheet.name](ui.sheet);
  box.innerHTML = `<div class="panel" role="dialog" aria-modal="true" aria-label="${esc(title)}" tabindex="-1">
    <div class="head"><h2>${esc(title)}</h2><button class="x" data-do="close" aria-label="Close">${icon('close')}</button></div>${body}</div>`;
  box.hidden = false;
  if (was && box.dataset.name === ui.sheet.name) $('.panel', box).scrollTop = top; else $('.panel', box).focus();
  box.dataset.name = ui.sheet.name;
  backState();
}
function openSheet(name, args) { ui.sheet = { name, ...args }; renderSheet(); }
function closeSheet() { ui.sheet = null; renderSheet(); }
const backState = () => N.canGoBack(!!(ui.sheet || run || fin || ui.tab !== 'today'));

let toastTimer;
function toast(msg, label, fn) {
  const t = $('#toast');
  t.innerHTML = `<span>${esc(msg)}</span>${label ? `<button>${esc(label)}</button>` : ''}`;
  if (label) $('button', t).onclick = () => { t.hidden = true; fn(); };
  t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, label ? 6000 : 3000);
}

/* ---------- pieces ---------- */
const packText = w => { const { kg } = trip(w); return kg ? `${num(kg)} kg backpack` : 'No backpack'; };
function chips(w) {
  const xs = w.walk ? [] : P.needs(w), out = w.walk ? [icon('pack') + packText(w)] : [], has = g => xs.some(x => x.gear === g);
  if (xs.some(x => x.kb)) out.push(`${bellIcon(bell())}${bell()} kg`);
  if (w.loads && w.loads.length > 1) out.push(`${icon('barbell')}Barbell`, `${icon('rack')}Bench and rack`);
  else if (w.loads && w.loads.length) out.push(`${icon('barbell')}${num(barKg(w.loads[0]))} kg barbell`);
  else if (has('barbell')) out.push(`${icon('barbell')}Barbell`);
  if (has('bar')) out.push(`${icon('bar')}Pull-up bar`);
  if (has('dip')) out.push(`${icon('dip')}Dip bars`);
  if (has('door')) out.push(`${icon('door')}Door frame or post`);
  if (!out.length) out.push(`${icon('body')}No equipment`);
  return `<ul class="chips" aria-label="You need">${out.map(c => `<li>${c}</li>`).join('')}</ul>`;
}
// What to train with. On an endurance day a walk is the fourth choice.
function gearSwitch(w) {
  const b = (id, name, on) => `<button data-do="gear" data-g="${id}" aria-pressed="${on}">${icon(id)}<span>${name}</span></button>`;
  return `<div class="seg gear" role="group" aria-label="Train with">${Object.keys(P.SETS).map(g => b(g, P.SETS[g].name, !(w && w.walk) && g === gear())).join('')}${w && w.type === 'endurance' ? b('outside', 'Walk or hike', !!w.walk) : ''}</div>`;
}
// A number with a minus and a plus button. All three end up in the action `then`.
const stepper = (then, v, by, label, data) => `<div class="stepper"><button data-do="step" data-n="-${by}" aria-label="Less: ${label}">${icon('minus')}</button><input type="number" inputmode="decimal" min="0" step="any" data-chg="${then}" ${data} value="${v}" aria-label="${label}"><button data-do="step" data-n="${by}" aria-label="More: ${label}">${icon('plus')}</button></div>`;
const setting = (name, unit, small, control) => `<div class="setting"><p>${name}${unit ? ` <small>${unit}</small>` : ''}</p>${control}${small ? `<small>${small}</small>` : ''}</div>`;
const barSetting = (load, name, unit, small) => setting(name, unit, small, stepper('bar', barKg(load), 2.5, `${P.LOADS[load].name}: weight in kg`, `data-load="${load}"`));

function walkBody(w, day) {
  const s = trip(w), set = k => `data-w="${w.id}" data-k="${k}"`;
  return `${day ? `<div class="seg" role="group" aria-label="Kind of walk">${P.WALKS.map(o => `<button data-do="kind" data-w="${o.id}" data-day="${day}" aria-pressed="${o === w}">${o.short}</button>`).join('')}</div>` : ''}
    ${setting('Time', 'in minutes', `Half time after ${hours(Math.round(s.mins / 2))}. You get a signal to turn around.`, stepper('trip', s.mins, 15, 'Time in minutes', set('mins')))}
    ${setting('Backpack', 'in kg', s.kg ? 'With water and food in it.' : 'Without a backpack.', stepper('trip', s.kg, 1, 'Backpack in kg', set('kg')))}
    <p class="note">${P.noteFor(w)}</p><ul class="tips">${w.tips.map(t => `<li>${t}</li>`).join('')}</ul>`;
}
function workoutBody(w, day) {
  if (w.walk) return walkBody(w, day);
  const lvl = level(), stretching = w.type === 'stretch', six = w.loads.length > 1;
  const at = it => ({ ...it, n: it.n[lvl] });
  const row = (kind, id, amount, name, small) => `<li><button data-do="how" data-${kind}="${id}"><b>${amount}</b><span>${name}${small ? `<small>${small}</small>` : ''}</span>${icon('go')}</button></li>`;
  // A stretch is only a key, an exercise is an item with numbers.
  const line = h => (h.x ? row('x', h.x, P.amount(at(h)), P.EXERCISES[h.x].name, h.note) : row('m', h, '1 min', P.MOVES[h].name, P.MOVES[h].side ? 'each side' : ''));
  const blocks = w.main.map((b, n) => {
    if (b.type === 'rest') return b.load ? `<p class="phase plates"><span>Change the plates</span><span>${b.secs} s</span></p>` : '';
    const text = P.blockText(b);
    const list = b.labels
      ? `<ul class="rounds">${b.stations.map((st, n) => `<li><b>${b.labels} ${n + 1}</b><span>${st.map(it => target(at(it))).join(', ')}</span></li>`).join('')}</ul>`
      : `<ul class="moves">${P.partsOf(b).map(line).join('')}</ul>`;
    if (!b.name) return `<div class="block"><h3>${text.title}</h3><p>${text.how}</p>${list}</div>`;
    // Parts of a workout all work the same way, so only the first one explains it.
    return `<div class="block"><h3>${b.name}</h3><p>${text.title}${n ? '' : `. ${text.how}`}</p>${b.load ? barSetting(b.load, 'Bar and plates', 'in kg', P.LOADS[b.load].hint) : ''}${list}</div>`;
  });
  return `<p class="note">${P.noteFor(w)}</p>${six ? `<p class="sub">${P.TYPES[w.type].without}</p>` : ''}
    ${w.loads.length && !six ? barSetting(w.loads[0], 'Bar and plates', 'in kg', 'Take a light weight that you could press overhead 15 times. It stays on for the whole workout.') : ''}
    ${stretching ? '' : `<div class="seg" role="group" aria-label="Level">${P.LEVELS.map((l, n) => `<button data-do="level" data-n="${n}" aria-pressed="${n === lvl}">${l}</button>`).join('')}</div>`}
    <p class="phase"><span>First: warm-up</span><span>3 min</span></p>
    ${blocks.join('')}
    <p class="phase"><span>Last: ${w.cool.map(m => P.MOVES[m].name.toLowerCase()).join(', then ')}</span><span>2 min</span></p>`;
}
function problems() {
  const out = [];
  if (status.notif === false) out.push(['notif', 'Notifications are off, so the alarm cannot show up.', 'Allow']);
  if (status.fsi === false) out.push(['fsi', 'The alarm cannot open on a locked phone.', 'Allow']);
  if (status.volume === 0) out.push(['volume', "Your phone's alarm volume is at zero.", 'Turn up']);
  if (status.battery === false) out.push(['battery', 'Your phone may put the app to sleep when you have not opened it for a while. Allow background use so the alarm always rings.', 'Allow']);
  return out;
}
function warnCard() {
  const p = problems()[0];
  return alarms().on && p ? `<section class="card warn"><p>${p[1]}</p><button class="btn" data-do="fix" data-kind="${p[0]}">${p[2]}</button></section>` : '';
}
function nextAlarm() {
  if (!alarms().on || !status.next) return '';
  const d = new Date(status.next), key = P.dayKey(d);
  const day = key === todayKey() ? 'Today' : key === P.dayKey(P.addDays(new Date(), 1)) ? 'Tomorrow' : dayName(d);
  return `${day} at ${timeText(d)}`;
}
function bars(rows, label) {
  const max = Math.max(1, ...rows.map(r => r[1]));
  return `<div class="bars" role="img" aria-label="${esc(label)}">${rows.map(([l, v]) =>
    `<div class="${v ? '' : 'nil'}"><em>${v ? compact(v) : ''}</em><i style="height:${v ? Math.max(3, v / max * 78) : 0}%"></i><span>${l}</span></div>`).join('')}</div>`;
}
// Workouts per week, split by type. Tapping a week shows its numbers below.
function balance() {
  const wk = weeksBack(8), at = ui.week ?? 7, day = d => dateText(d, { day: 'numeric', month: 'long' });
  const rows = wk.map(w => { const list = db.session.filter(s => s.day >= w.from && s.day <= w.to); return TYPES.map(t => list.filter(s => typeOf(s) === t).length); });
  const max = Math.max(1, ...rows.map(sum));
  return `<div class="bars weeks">${rows.map((r, k) => `<button data-do="week" data-n="${k}" aria-pressed="${k === at}" aria-label="Week of ${day(wk[k].d)}: ${TYPES.map((t, n) => `${r[n]} ${P.TYPES[t].name.toLowerCase()}`).join(', ')}">
      <em>${sum(r) || ''}</em><span class="pile" style="height:${sum(r) / max * 78}%">${TYPES.map((t, n) => (r[n] ? `<i class="t-${t}" style="flex-grow:${r[n]}"></i>` : '')).join('')}</span><span>${dateText(wk[k].d, { day: 'numeric', month: 'numeric' })}</span></button>`).join('')}</div>
    <div><p class="sub">${at === 7 ? 'This week' : `Week of ${day(wk[at].d)}`}</p>
    <ul class="key">${TYPES.map((t, n) => `<li class="t-${t}"><i></i><span>${P.TYPES[t].name}</span><b>${rows[at][n]}</b></li>`).join('')}</ul></div>`;
}

/* ---------- Today ---------- */
function viewToday() {
  const now = new Date(), done = sessionsOn(todayKey()), days = weekDays(now);
  const got = days.filter(d => sessionsOn(P.dayKey(d)).length).length, goal = days.filter(trains).length;
  const pip = d => { const s = sessionsOn(P.dayKey(d))[0]; return `<i class="${s ? `on t-${typeOf(s)}` : trains(d) ? '' : 'free'}"></i>`; };
  return `<header class="top"><div><h1>${dayName(now)}</h1><p class="sub">${dateText(now, { day: 'numeric', month: 'long' })}</p></div>
      <div><p class="sub">${got > goal ? got : `${got} of ${goal}`} this week</p><div class="pips" aria-hidden="true">${days.map(pip).join('')}</div></div></header>
    ${db.kv.walk || done.length ? '' : gearSwitch(planOn(now))}
    <div class="cols"><div class="stack">${db.kv.walk ? walkingCard() : (db.kv.active ? resumeCard() : '') + (done.length ? doneCard(done) : workoutCard(planOn(now), now))}</div>
    <div class="stack">${alarmCard()}${warnCard()}${weekCard(now)}</div></div>`;
}
function resumeCard() {
  const a = db.kv.active, w = P.byId[a.wid];
  return `<section class="card"><h2>${esc(w.name)} is not finished</h2>
    <p>${a.pos >= 1200 ? 'You reached the end but have not saved it yet.' : `${clock(1200 - Math.max(0, a.pos))} left.`}</p>
    <div class="row">${a.pos >= 1200 ? '' : '<button class="btn primary grow" data-do="resume">Continue</button>'}<button class="btn grow" data-do="wrap-up">Save what I did</button></div></section>`;
}
const howLong = w => hours(w.walk ? trip(w).mins : 20);
function workoutCard(w, day) {
  const key = P.dayKey(day);
  return `<section class="hero t-${w.type}"><p class="meta"><span>${icon(w.type)}${P.TYPES[w.type].long}</span><span>${trains(day) ? '' : 'Optional, '}${howLong(w)}</span></p>
      <h2>${esc(w.name)}</h2>${chips(w)}
      <div class="row"><button class="btn primary" data-do="start" data-w="${w.id}">${icon('play')}Start ${w.walk ? 'walking' : 'workout'}</button><button class="btn" data-do="library" data-day="${key}">${icon('swap')}Swap</button></div></section>
    <section class="card">${workoutBody(w, key)}</section>`;
}
function doneCard(done) {
  const s = done[done.length - 1], next = P.addDays(new Date(), 1), w = planOn(next);
  return `<section class="hero calm"><p class="done">${icon('check')}Done for today</p><h2>${esc(s.name)}</h2>
      <p>${sessionLine(s)}</p>
      <p class="ahead">${typeIcon(w.type)}<span>Tomorrow: ${P.TYPES[w.type].name.toLowerCase()}, ${esc(w.name)}${trains(next) ? '' : ' (optional)'}</span></p>
      <div class="row"><button class="btn grow" data-do="library">Do another workout</button></div></section>`;
}
function alarmCard() {
  if (alarms().on) {
    return `<section class="card split"><div><h3>Next alarm</h3><p>${nextAlarm() || 'No day is switched on'}</p></div><button class="btn" data-do="tab" data-tab="alarm">Change</button></section>`;
  }
  return `<section class="card"><h2>Workout alarm</h2><p>Rings Monday to Friday, also when the phone is on silent. You can add the weekend in the Alarm tab.</p>
    <form class="row" data-submit="alarm-start"><input class="grow" type="time" id="firstTime" value="${alarms().days[0].t}" aria-label="Alarm time" required><button class="btn primary grow">Turn on</button></form></section>`;
}
function weekCard(now) {
  return `<section class="card"><h2>This week</h2><ul class="week">${weekDays(now).map(d => {
    const key = P.dayKey(d), s = sessionsOn(key)[0], w = planOn(d), type = s ? typeOf(s) : w.type, isNow = key === todayKey(), past = key < todayKey();
    const tag = s ? `<span class="tag ok">${icon('check')}Done</span>` : isNow ? '<span class="tag ok">Today</span>'
      : missed(d) ? '<span class="tag">Missed</span>' : past ? '' : trains(d) ? icon('go') : '<span class="tag">Optional</span>';
    return `<li class="${isNow ? 'now' : ''}"><button data-do="peek" data-day="${key}"><span class="day">${shortDay(d)}</span>${typeIcon(type)}<span><strong>${esc(s ? s.name : w.name)}</strong><small>${P.TYPES[type].name}${!s && w.walk ? `, ${howLong(w)}` : ''}</small></span>${tag}</button></li>`;
  }).join('')}</ul>${weekDays(now).every(trains) ? '' : '<p class="sub">Days without an alarm are optional. Switch them on in the Alarm tab to train the full week.</p>'}</section>`;
}
const entryText = e => { const ex = exercise(e.ex); return `<span class="nb">${num(e.n)}${ex && ex.unit !== 'reps' ? ' ' + ex.unit : ''}${e.kg ? ` · ${num(e.kg)} kg` : ''}</span>`; };
// "4 pull-ups", "8 kettlebell rows each side", "30 s plank"
const target = it => { const x = P.EXERCISES[it.x]; return `${it.n}${x.unit === 'sec' ? ' s' : ''} ${x.name.toLowerCase()}${x.side ? ' each side' : ''}`; };
const nameOf = e => (exercise(e.ex) || { name: 'Exercise' }).name;
const sessionText = s => db.entry.filter(e => e.ses === s.id).map(e => { const ex = exercise(e.ex); return `${num(e.n)}${ex && ex.unit !== 'reps' ? ' ' + ex.unit : ''} ${nameOf(e).toLowerCase()}`; }).map(esc).join(', ');
function sessionLine(s) {
  if (P.byId[s.w] && P.byId[s.w].walk) {
    const es = db.entry.filter(e => e.ses === s.id), km = es.find(e => (exercise(e.ex) || {}).unit === 'km'), pack = es.find(e => e.kg);
    return [mins(s), km && `${num(km.n)} km`, pack && `${num(pack.kg)} kg backpack`].filter(Boolean).join(', ');
  }
  const what = sessionText(s); return `${mins(s)}${what ? `: ${what}` : ''}`;
}

/* ---------- Log ---------- */
function viewLog() {
  const key = todayKey(), last = {};
  for (const e of db.entry) last[e.ex] = Math.max(last[e.ex] || 0, e.ts);
  const list = db.exercise.filter(x => !x.hidden).sort((a, b) => (last[b.id] || 0) - (last[a.id] || 0) || a.at - b.at);
  return `<header class="top"><h1>Log</h1><button class="btn" data-do="add">${icon('plus')}Exercise</button></header>
    ${list.length ? '' : '<p class="sub">No exercises yet. Add your first one.</p>'}
    <div class="grid">${list.map(x => `<section class="card"><div class="split"><button class="ex-name" data-do="open" data-id="${x.id}">${esc(x.name)}${icon('go')}</button>
      <div class="count"><b>${num(dayTotals(x.id)[key] || 0)}</b><small>${esc(x.unit)} today</small></div></div>
      <div class="quick">${(STEPS[x.unit] || STEPS.reps).map(n => `<button data-do="quick" data-id="${x.id}" data-n="${n}">+${n}</button>`).join('')}<button data-do="amount" data-id="${x.id}">Other</button></div></section>`).join('')}</div>`;
}

/* ---------- Progress ---------- */
function weeksBack(n) {
  const mon = P.monday(new Date());
  return Array.from({ length: n }, (_, k) => { const d = P.addDays(mon, -7 * (n - 1 - k)); return { d, from: P.dayKey(d), to: P.dayKey(P.addDays(d, 6)) }; });
}
function viewProgress() {
  const wk = weeksBack(8), secs = sum(db.session.map(s => s.secs));
  const rows = db.exercise.map(x => { const m = dayTotals(x.id); return { x, v: wk.map(w => between(m, w.from, w.to)) }; })
    .filter(r => sum(r.v) || !r.x.hidden).sort((a, b) => sum(b.v.slice(-4)) - sum(a.v.slice(-4)));
  return `<header class="top"><h1>Progress</h1></header><div class="cols"><div class="stack">
    <section class="card"><div class="tiles"><div><b>${db.session.filter(s => s.day >= wk[7].from).length}</b><small>this week</small></div><div><b>${streak()}</b><small>in a row</small></div><div><b>${db.session.length}</b><small>in total</small></div></div>
      <h3>Workouts per week</h3>${balance()}
      ${secs ? `<p class="sub">${num(Math.round(secs / 360) / 10)} hours of training so far.</p>` : ''}</section>
    <section class="card"><div class="line"><h2>Exercises</h2><small>8 weeks</small><small class="amt">this week</small></div><ul class="list">${rows.map(({ x, v }) => {
      const max = Math.max(1, ...v);
      return `<li><button class="line" data-do="open" data-id="${x.id}"><strong>${esc(x.name)}</strong><span class="spark" aria-hidden="true">${v.map(n => `<i class="${n ? 'has' : ''}" style="height:${n / max * 100}%"></i>`).join('')}</span><span class="amt">${compact(v[7])}${x.unit === 'reps' ? '' : `<small>${esc(x.unit)}</small>`}</span></button></li>`;
    }).join('')}</ul></section></div>
    <div class="stack">${historyCard()}</div></div>`;
}
function historyCard() {
  const by = {};
  for (const e of db.entry) (by[e.day] = by[e.day] || { e: [], s: [] }).e.push(e);
  for (const s of db.session) (by[s.day] = by[s.day] || { e: [], s: [] }).s.push(s);
  const keys = Object.keys(by).sort().reverse();
  const x = (kind, id, what) => `<button class="x" data-do="remove" data-t="${kind}" data-id="${id}" aria-label="Delete ${esc(what)}">${icon('close')}</button>`;
  return `<section class="card"><h2>History</h2>${keys.length ? '' : '<p class="sub">Your workouts and sets will be listed here.</p>'}
    ${keys.slice(0, ui.days).map(k => {
      const d = P.fromKey(k), far = d.getFullYear() !== new Date().getFullYear();
      const ses = by[k].s.sort((a, b) => b.ts - a.ts).map(s => `<li class="wk"><span>${typeIcon(typeOf(s))}${esc(s.name)}, ${mins(s)}</span>${x('session', s.id, s.name)}</li>`
        + by[k].e.filter(e => e.ses === s.id).map(e => `<li class="part"><span>${esc(nameOf(e))}</span><span>${entryText(e)}</span></li>`).join(''));
      const own = by[k].e.filter(e => !e.ses || !by[k].s.some(s => s.id === e.ses)).sort((a, b) => b.ts - a.ts)
        .map(e => `<li><span>${esc(nameOf(e))} <small>${timeText(new Date(e.ts))}</small></span><span class="row">${entryText(e)}${x('entry', e.id, nameOf(e))}</span></li>`);
      return `<div class="day-log"><h3>${k === todayKey() ? 'Today' : dateText(d, { weekday: 'short', day: 'numeric', month: 'short', ...(far ? { year: 'numeric' } : {}) })}</h3><ul>${ses.concat(own).join('')}</ul></div>`;
    }).join('')}
    ${keys.length > ui.days ? '<button class="btn" data-do="older">Show older days</button>' : ''}</section>`;
}

/* ---------- Alarm and settings ---------- */
function viewAlarm() {
  const a = alarms(), names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const mix = weekDays(new Date()).filter(trains).map(d => P.typeAt(P.weekday(d)));
  const first = db.entry.concat(db.session).reduce((m, e) => (m && m < e.day ? m : e.day), '');
  return `<header class="top"><h1>Alarm and settings</h1></header><div class="cols"><div class="stack">
    <section class="card"><div class="split"><div><h2>Workout alarm</h2><p class="sub">${a.on ? (nextAlarm() ? `Next: ${nextAlarm()}` : 'No day is switched on') : 'Off'}</p></div>
        <input type="checkbox" class="switch" id="alarmOn" data-chg="alarm-on" ${a.on ? 'checked' : ''} aria-label="Workout alarm"></div>
      <ul class="days">${a.days.map((d, n) => `<li class="${d.on && a.on ? '' : 'off'}"><span class="day">${names[n].slice(0, 3)}<small>${P.TYPES[P.typeAt(n)].name}</small></span><input type="time" id="t${n}" data-chg="alarm-time" data-n="${n}" value="${d.t}" aria-label="${names[n]} time" required><input type="checkbox" class="switch" id="d${n}" data-chg="alarm-day" data-n="${n}" ${d.on ? 'checked' : ''} aria-label="${names[n]}"></li>`).join('')}</ul>
      <p class="sub">Your training days: ${TYPES.map(t => `${mix.filter(m => m === t).length} ${P.TYPES[t].name.toLowerCase()}`).join(', ')}. Days that are switched off are optional.</p>
      <p class="sub">The alarm stays quiet on days when you have already trained.</p>
      <button class="btn" data-do="test">Test the alarm</button></section>
    ${a.on ? problems().map(p => `<section class="card warn"><p>${p[1]}</p><button class="btn" data-do="fix" data-kind="${p[0]}">${p[2]}</button></section>`).join('') : ''}</div>
    <div class="stack"><section class="card"><h2>Training</h2>
      <label class="field">Kettlebell weight<select id="kg" data-chg="kg">${KGS.map(k => `<option value="${k}" ${k === bell() ? 'selected' : ''}>${k} kg</option>`).join('')}</select></label>
      <label class="field">Level<select id="lvl" data-chg="lvl">${P.LEVELS.map((l, n) => `<option value="${n}" ${n === level() ? 'selected' : ''}>${l}</option>`).join('')}</select></label>
      <label class="field">Sound during the workout<select id="snd" data-chg="snd">${[['voice', 'Voice and beeps'], ['beep', 'Beeps only'], ['off', 'Silent']].map(([v, l]) => `<option value="${v}" ${v === sound() ? 'selected' : ''}>${l}</option>`).join('')}</select></label></section>
    <section class="card"><h2>Your log</h2><p>${first ? `${count(db.session.length, 'workout')} and ${count(db.entry.length, 'entry', 'entries')} since ${dateText(P.fromKey(first), { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'Nothing logged yet.'} Every entry is saved on this phone right away. You do not need to back anything up.</p>
      <button class="btn" data-do="import">Bring over my old web log</button></section></div></div>`;
}
// Android skips today's alarm when today is already done, so this also runs after a workout is saved or deleted.
function syncAlarms() { N.setAlarms(JSON.stringify(alarms())); refreshStatus(); }
function saveAlarms(a) {
  if (!commit([kv('alarms', a)])) return;
  syncAlarms();
  if (a.on && status.notif === false) N.fix('notif');
  render();
}

/* ---------- sheets ---------- */
const SHEETS = {
  how({ x, m }) {
    const e = x ? P.EXERCISES[x] : P.move(m, gear()), twice = m && e.side;
    return [e.name, `<p>${P.sided(e.cue)}${twice ? ' Then the other side.' : ''}</p>${e.easy ? `<p><strong>Too hard?</strong> ${P.sided(e.easy)}</p>` : ''}${ui.sheet.from ? '<button class="btn" data-do="how-back">Back</button>' : ''}`];
  },
  peek({ day, w: id }) {
    const d = day && P.fromKey(day), s = day && sessionsOn(day)[0], w = P.byId[id] || planOn(d);
    const title = day ? `${dayName(d)}: ${s ? s.name : w.name}` : w.name;
    if (s) return [title, `<p>${sessionLine(s)}</p>`];
    return [title, `<p class="ahead">${typeIcon(w.type)}<span>${P.TYPES[w.type].long}, ${howLong(w)}</span></p>${chips(w)}
      <div class="row"><button class="btn primary grow" data-do="start" data-w="${w.id}">${icon('play')}Start now</button>${day && day >= todayKey() ? `<button class="btn grow" data-do="library" data-day="${day}">${icon('swap')}Swap</button>` : ''}</div>${workoutBody(w, day >= todayKey() ? day : '')}`];
  },
  library({ day }) {
    const cur = day && planOn(P.fromKey(day)), where = {};
    if (day) {
      for (const d of weekDays(P.fromKey(day))) {
        const key = P.dayKey(d), s = sessionsOn(key)[0];
        if (s) where[(P.byId[s.w] || {}).base] = `Done on ${dayName(d)}`;
        else if (key >= todayKey()) where[planOn(d).base] = `Planned for ${dayName(d)}`;
        else if (missed(d)) where[planOn(d).base] = `Missed on ${dayName(d)}`;
      }
    }
    const order = cur ? [cur.type, ...TYPES.filter(t => t !== cur.type)] : TYPES;
    return [day ? `Swap ${dayName(P.fromKey(day))}` : 'Pick a workout', `${day ? '<p class="sub">If you pick a workout that is planned for another day this week, the two days trade places.</p>' : ''}${gearSwitch()}
      ${order.map(t => `<div><h3 class="ahead">${typeIcon(t)}${P.TYPES[t].long}</h3><ul class="pick">${P.listFor(gear()).filter(w => w.type === t && !(cur && w.id === cur.id)).map(w =>
        `<li><button data-do="${day ? 'swap' : 'peek'}" data-w="${w.id}" ${day ? `data-day="${day}"` : ''}><strong>${esc(w.name)}</strong><small>${w.walk ? `${howLong(w)}, ${packText(w).toLowerCase()}` : w.about || P.contents(w).map(x => x.name).join(', ')}${where[w.base] ? `. <b>${where[w.base]}</b>` : ''}</small></button></li>`).join('')}</ul></div>`).join('')}`];
  },
  exercise({ id }) {
    const x = exercise(id), m = dayTotals(id), list = entriesOf(id).sort((a, b) => b.ts - a.ts), r = ui.range, now = new Date();
    let rows;
    if (r === 'day') rows = Array.from({ length: 14 }, (_, k) => { const d = P.addDays(now, k - 13); return [d.getDate(), m[P.dayKey(d)] || 0]; });
    else if (r === 'week') rows = weeksBack(10).map(w => [dateText(w.d, { day: 'numeric', month: 'numeric' }), between(m, w.from, w.to)]);
    else rows = Array.from({ length: 12 }, (_, k) => { const d = new Date(now.getFullYear(), now.getMonth() - 11 + k, 1, 12), q = P.dayKey(d).slice(0, 7); return [dateText(d, { month: 'narrow' }), between(m, q + '-01', q + '-31')]; });
    const u = x.unit === 'reps' ? '' : ` ${esc(x.unit)}`;
    const wk = weeksBack(1)[0];
    return [x.name, `<div class="tiles four"><div><b>${num(m[todayKey()] || 0)}${u}</b><small>today</small></div><div><b>${num(between(m, wk.from, wk.to))}${u}</b><small>this week</small></div>
        <div><b>${num(Math.max(0, ...Object.values(m)))}${u}</b><small>best day</small></div><div><b>${compact(sum(Object.values(m)))}${u}</b><small>all time</small></div></div>
      <div class="seg" role="group" aria-label="Chart">${[['day', '14 days'], ['week', '10 weeks'], ['month', '12 months']].map(([v, l]) => `<button data-do="range" data-r="${v}" aria-pressed="${v === r}">${l}</button>`).join('')}</div>
      ${bars(rows, `${x.name}, totals per ${r}: ${rows.map(q => q[1]).join(', ')}`)}
      <div class="day-log"><h3>Latest entries</h3>${list.length ? `<ul>${list.slice(0, 20).map(e => `<li><span>${dateText(P.fromKey(e.day), { weekday: 'short', day: 'numeric', month: 'short' })}${e.ses ? ' <small>workout</small>' : ` <small>${timeText(new Date(e.ts))}</small>`}</span><span class="row">${entryText(e)}<button class="x" data-do="remove" data-t="entry" data-id="${e.id}" aria-label="Delete entry">${icon('close')}</button></span></li>`).join('')}</ul>` : '<p class="sub">Nothing logged yet.</p>'}</div>
      <form class="row" data-submit="rename" data-id="${id}"><input class="grow" id="newName" value="${esc(x.name)}" maxlength="40" aria-label="Name" required><button class="btn">Rename</button></form>
      <button class="btn ${x.hidden ? '' : 'danger'}" data-do="hide" data-id="${id}">${x.hidden ? 'Show in my list again' : 'Remove from my list'}</button>
      ${x.hidden ? '' : '<p class="sub">Removing keeps everything you have logged.</p>'}`];
  },
  amount({ id }) {
    const x = exercise(id), lib = P.EXERCISES[x.lib] || {}, kg = kgFor(x);
    return [`Log ${x.name}`, `<form class="stack" data-submit="amount" data-id="${id}"><label class="field">Amount in ${esc(x.unit)}<input type="number" id="amt" inputmode="decimal" min="0.01" max="100000" step="any" required></label>
      ${lib.kb ? `<label class="field">Kettlebell weight<select id="amtKg">${KGS.map(k => `<option value="${k}" ${k === kg ? 'selected' : ''}>${k} kg</option>`).join('')}</select></label>`
    : kg || lib.bb || lib.pack ? `<label class="field">${lib.pack ? 'Backpack' : 'Bar and plates'} in kg<input type="number" id="amtKg" inputmode="decimal" min="0" max="500" step="any" value="${kg}"></label>` : ''}
      <button class="btn primary">Save</button></form>`];
  },
  add() {
    return ['New exercise', `<form class="stack" data-submit="add"><label class="field">Name<input id="exName" maxlength="40" placeholder="For example: Burpees" required></label>
      <label class="field">Count in<select id="exUnit">${[['reps', 'Reps'], ['sec', 'Seconds'], ['min', 'Minutes'], ['km', 'Kilometres'], ['kg', 'Kilograms']].map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      <button class="btn primary">Add</button></form>`];
  },
  import() {
    return ['Bring over my old web log', `<p>Open the old Rep Counter page in the browser you used it in, scroll down to Backup and tap <strong>Copy backup</strong>. Then paste it here. You only do this once.</p>
      <form class="stack" data-submit="import"><textarea id="old" aria-label="Copied backup" required></textarea><button class="btn primary">Add to my log</button></form>`];
  },
  // The end of a walk. What is typed stays in ui.sheet, because people look up the distance in another app.
  arrive(v) {
    const input = (id, name, more) => `<label class="field">${name}<input type="number" inputmode="decimal" id="${id}" data-chg="note" value="${esc(v[id] ?? '')}" min="0" step="any" ${more}></label>`;
    return [P.byId[db.kv.walk.w].name, `<form class="stack" data-submit="arrive">${input('wMins', 'Minutes', 'max="2880" required')}<p class="sub">Change the minutes if you forgot to stop the time.</p>
      ${input('wKm', 'Distance in km (optional)', 'max="200" placeholder="From your watch or a map"')}${input('wKg', 'Backpack in kg', 'max="100"')}
      <button class="btn primary">Save to my log</button></form><button class="btn" data-do="close">Keep walking</button><button class="btn plain danger" data-do="walk-drop">Delete this walk</button>`];
  },
  quit() {
    return ['Stop this workout?', `<div class="stack"><button class="btn primary" data-do="keep">Keep going</button><button class="btn" data-do="wrap-up">Stop and save what I did</button><button class="btn danger" data-do="drop">Stop without saving</button></div>`];
  },
};

/* ---------- actions ---------- */
const field = id => $('#' + id).value.trim();
const actions = {
  tab(d) { ui.tab = d.tab; ui.sheet = null; ui.days = 14; ui.week = 7; refreshStatus(); render(); $('#view').scrollTop = 0; },
  close: closeSheet,
  how(d) { openSheet('how', { x: d.x, m: d.m, from: ui.sheet }); },
  'how-back'() { ui.sheet = ui.sheet.from; renderSheet(); },
  peek(d) { openSheet('peek', { day: d.day, w: d.w }); },
  library(d) { openSheet('library', { day: d.day }); },
  swap(d) {
    const day = P.fromKey(d.day);
    if (!commit([kv('swaps', P.swapTo(day, d.w, db.kv.swaps, o => P.dayKey(o) < todayKey() || sessionsOn(P.dayKey(o)).length > 0))])) return;
    sharePlan(); ui.sheet = null; render(); $('#view').scrollTop = 0;
    toast(`${dayName(day)} is now ${P.byId[d.w].name}`);
  },
  level(d) { if (commit([kv('level', +d.n)])) render(); },
  gear(d) {
    const now = new Date(), w = planOn(now), out = d.g === 'outside', ops = out ? [] : [kv('gear', d.g)];
    // The card on Today switches between a walk and 20 minutes with the same buttons.
    if (!ui.sheet && !run && w.type === 'endurance' && out !== !!w.walk) ops.push(kv('swaps', P.putOn(now, out ? P.walkFor(now) : P.indoorFor(now, w.base), db.kv.swaps)));
    if (!commit(ops)) return;
    sharePlan(); render();
    if (run) startWorkout(P.idIn(run.w.base, d.g), true);
  },
  kind(d) { if (commit([kv('swaps', P.putOn(P.fromKey(d.day), d.w, db.kv.swaps))])) { sharePlan(); render(); } },
  // steppers: change the number, then do the same as if it had been typed
  step(d, el) { const box = $('input', el.parentElement); box.value = Math.max(0, Math.round((+box.value + +d.n) * 100) / 100); actions[box.dataset.chg](box.dataset, box); },
  bar(d, el) { if (+el.value > 0) commit([kv('bar', { ...db.kv.bar, [d.load]: limit(+el.value, 2.5, 500) })]); if (fin) renderFinish(); else render(); },
  trip(d, el) {
    const w = P.byId[d.w], v = d.k === 'mins' ? limit(Math.round(+el.value), 15, 1440) : limit(+el.value, 0, 100);
    if (commit([kv('trips', { ...db.kv.trips, [w.id]: { ...trip(w), [d.k]: v } })])) sharePlan();
    render();
  },
  note(d, el) { if (ui.sheet) ui.sheet[el.id] = el.value; },
  start(d) { startWorkout(d.w); },
  resume() { const a = db.kv.active; beginRun({ ...a, on: true }); },
  'wrap-up'() { ui.sheet = null; if (!run) loadRun({ ...db.kv.active, on: false }); finishRun(); },
  drop() { dropRun(); ui.sheet = null; render(); },
  keep() { closeSheet(); setRunning(true); },
  add() { openSheet('add'); $('#exName').focus(); },
  open(d) { openSheet('exercise', { id: d.id }); },
  amount(d) {
    if (d.submit) {
      const x = exercise(d.id), n = +field('amt'), kg = $('#amtKg') && +field('amtKg');
      if (n > 0) { ui.sheet = null; addEntry(x, n, kg); }
      return;
    }
    openSheet('amount', { id: d.id }); $('#amt').focus();
  },
  quick(d) { const x = exercise(d.id); addEntry(x, +d.n, kgFor(x)); },
  remove(d) {
    const doc = db[d.t].find(r => r.id === d.id);
    const parts = d.t === 'session' ? db.entry.filter(e => e.ses === d.id) : [];
    if (!commit([del(d.t, d.id), ...parts.map(e => del('entry', e.id))])) return;
    syncAlarms(); render();
    toast(d.t === 'session' ? `${doc.name} deleted` : 'Entry deleted', 'Undo', () => { commit([put(d.t, doc), ...parts.map(e => put('entry', e))]); syncAlarms(); render(); });
  },
  older() { ui.days += 30; render(); },
  range(d) { ui.range = d.r; renderSheet(); },
  week(d) { ui.week = +d.n; render(); },
  hide(d) { const x = exercise(d.id); if (!commit([put('exercise', { ...x, hidden: x.hidden ? 0 : 1 })])) return; ui.sheet = null; render(); toast(x.hidden ? `${x.name} is back in your list` : `${x.name} removed from your list`); },
  import() { openSheet('import'); },
  test() { N.testAlarm(); toast('Rings in 5 seconds. Lock your phone to see how it looks.'); },
  fix(d) { N.fix(d.kind); },
  'walk-pause'() {
    const a = db.kv.walk, now = Date.now();
    if (commit([kv('walk', a.since ? { ...a, held: a.held + now - a.since, since: 0 } : { ...a, since: now })])) { shareWalk(); render(); }
  },
  'walk-end'() { const a = db.kv.walk; openSheet('arrive', { wMins: Math.max(1, Math.round(walked(a) / 60)), wKg: a.kg || '' }); },
  'walk-drop'() {
    const a = db.kv.walk;
    if (!commit([kv('walk')])) return;
    ui.sheet = null; shareWalk(); render();
    toast('Walk deleted', 'Undo', () => { if (!db.kv.walk && commit([kv('walk', a)])) { shareWalk(); render(); } });
  },
  'p-play'() { setRunning(!run.on); },
  'p-next'() { jump(1); },
  'p-prev'() { jump(-1); },
  'p-exit': askQuit,
  'p-round'() { run.rounds[run.idx] = (run.rounds[run.idx] || 0) + 1; N.buzz(60); saveRun(); renderPlayer(); },
  'p-sound'() { const next = { voice: 'beep', beep: 'off', off: 'voice' }[sound()]; if (next !== 'voice') N.hush(); commit([kv('sound', next)]); renderPlayer(); toast({ voice: 'Voice and beeps', beep: 'Beeps only', off: 'Silent' }[next]); },
  'f-step'(d) { const box = $(`#f-${d.x}`); box.value = Math.max(0, (+box.value || 0) + (+d.n)); actions['f-set']({ x: d.x }, box); },
  'f-set'(d, el) { fin.sums[d.x] = Math.max(0, +el.value || 0); },
  'f-round'(d) { fin.rounds[d.i] = Math.max(0, (fin.rounds[d.i] || 0) + (+d.n)); fin.sums = P.totals(fin.list, fin.isDone, fin.rounds); renderFinish(); },
  'f-save': saveFinish,
  'f-drop'() { dropRun(); render(); },
  // changes of switches, times and lists
  'alarm-on'(d, el) { saveAlarms({ ...alarms(), on: el.checked }); },
  'alarm-day'(d, el) { const a = alarms(); saveAlarms({ on: a.on || el.checked, days: a.days.map((x, n) => (n === +d.n ? { ...x, on: el.checked } : x)) }); },
  'alarm-time'(d, el) {
    const t = el.value, a = alarms();
    if (!t) { render(); return; }
    saveAlarms({ ...a, days: a.days.map((x, n) => (n === +d.n ? { ...x, t } : x)) });
    if (a.days.some((x, n) => n !== +d.n && x.t !== t)) toast(`Use ${t} on all days?`, 'Yes', () => saveAlarms({ ...alarms(), days: alarms().days.map(x => ({ ...x, t })) }));
  },
  kg(d, el) { if (commit([kv('kg', +el.value)])) render(); },
  lvl(d, el) { if (commit([kv('level', +el.value)])) render(); },
  snd(d, el) { commit([kv('sound', el.value)]); },
};
const submits = {
  'alarm-start'() { const t = field('firstTime'); if (t) saveAlarms({ on: true, days: alarms().days.map(x => ({ ...x, t })) }); },
  add() {
    const name = field('exName'), unit = field('exUnit');
    if (!name) return;
    const lib = Object.keys(P.EXERCISES).find(x => clean(P.EXERCISES[x].name) === clean(name) && P.EXERCISES[x].unit === unit);
    const same = db.exercise.find(x => clean(x.name) === clean(name) && x.unit === unit);
    if (same && !same.hidden) { toast(`${same.name} is already in your list`); return; }
    if (!commit([put('exercise', same ? { ...same, hidden: 0 } : { id: uid(), name, unit, lib, at: Date.now() })])) return;
    ui.sheet = null; render(); toast(`${name} added`);
  },
  amount(d) { actions.amount(d); },
  arrive() {
    const a = db.kv.walk, w = P.byId[a.w], n = +field('wMins'), km = +field('wKm'), kg = +field('wKg');
    if (!(n > 0)) return;
    const ts = Date.now(), ses = `${a.day}:${uid()}`, ops = [put('session', { id: ses, w: w.id, name: w.name, day: a.day, ts, secs: Math.round(n * 60) })];
    const add = (x, e) => { const { ex, op } = exerciseFor(x); if (op) ops.push(op); ops.push(put('entry', { id: uid(), ex: ex.id, ts, day: a.day, ses, ...e })); };
    add(w.walk, kg > 0 ? { n, kg } : { n });
    if (km > 0) add('dist', { n: km });
    if (!commit([...ops, kv('walk')])) return;
    ui.sheet = null; ui.tab = 'today'; shareWalk(); syncAlarms(); render(); $('#view').scrollTop = 0;
    praise();
  },
  rename(d) { const name = field('newName'); if (name && commit([put('exercise', { ...exercise(d.id), name })])) { render(); toast('Renamed'); } },
  import() { importOld(field('old')); },
};
document.addEventListener('click', e => {
  if (e.target.id === 'sheet') return ui.sheet.name === 'quit' ? actions.keep() : closeSheet();
  const el = e.target.closest('[data-do]');
  if (el) actions[el.dataset.do](el.dataset, el);
});
document.addEventListener('submit', e => { e.preventDefault(); submits[e.target.dataset.submit](e.target.dataset); });
document.addEventListener('change', e => { if (e.target.dataset.chg) actions[e.target.dataset.chg](e.target.dataset, e.target); });

// Backup text of the first, web based version: {exercises:[{id,name,unit}], logs:[{id,exId,count,ts}]}
function importOld(text) {
  let old;
  try { old = JSON.parse(text); } catch (e) { old = null; }
  if (!old || !Array.isArray(old.exercises) || !Array.isArray(old.logs)) { toast('That is not a Rep Counter backup. Copy the whole text and try again.'); return; }
  const ops = [], map = {}, have = new Set(db.entry.map(e => e.id));
  for (const o of old.exercises) {
    if (!o || !o.name) continue;
    const unit = STEPS[o.unit] ? o.unit : 'reps';
    const own = db.exercise.find(x => x.unit === unit && clean(x.name) === clean(o.name));
    if (own) { map[o.id] = own.id; continue; }
    const lib = Object.keys(P.EXERCISES).find(x => clean(P.EXERCISES[x].name) === clean(o.name) && P.EXERCISES[x].unit === unit);
    const doc = { id: 'web-' + o.id, name: String(o.name).slice(0, 40), unit, lib, at: Date.now() };
    map[o.id] = doc.id;
    ops.push(put('exercise', doc));
  }
  let n = 0;
  for (const l of old.logs) {
    const id = 'web-' + l.id;
    if (!map[l.exId] || !(l.count > 0) || !(l.ts > 0) || have.has(id)) continue;
    ops.push(put('entry', { id, ex: map[l.exId], n: +l.count, ts: +l.ts, day: P.dayKey(new Date(+l.ts)) }));
    n++;
  }
  if (!n) { toast('Nothing new in there. Those entries are already in your log.'); return; }
  if (!commit(ops)) return;
  ui.sheet = null; ui.tab = 'progress'; render();
  toast(`${count(n, 'entry', 'entries')} added to your log`);
}

/* ---------- a walk ----------
   Only the start time and the pauses are stored, so the time is right even if Android closes the app on the way.
   The signals to turn around and at the end come from the Android side. */
const walked = a => Math.max(0, (a.since || Date.now()) - a.from - a.held) / 1000; // seconds without pauses
const walkEnds = (a, part) => Date.now() + (a.mins * 60 * part - walked(a)) * 1000;
function shareWalk() {
  const a = db.kv.walk, at = part => (a.since ? 0 : Math.round(walkEnds(a, part)));
  N.setWalk(a ? JSON.stringify({ day: a.day, half: at(0.5), end: at(1), length: hours(a.mins) }) : '');
}
function startWalk(w) {
  const s = trip(w);
  // A workout that was opened but never really started makes way, like for any other workout.
  if (!commit([kv('walk', { w: w.id, day: todayKey(), mins: s.mins, kg: s.kg, from: Date.now(), held: 0, since: 0 }), ...(db.kv.active ? [kv('active')] : [])])) return;
  ui.sheet = null; ui.tab = 'today'; shareWalk(); render(); $('#view').scrollTop = 0;
  // Ask once for the permission to send the signals. After that the card only mentions it.
  if (status.notif === false && !db.kv.asked) { commit([kv('asked', 1)]); N.fix('notif'); }
}
function walkText(a) {
  const s = walked(a), at = part => timeText(new Date(walkEnds(a, part)));
  if (a.since) return 'Paused. The time stands still until you continue.';
  if (s < a.mins * 30) return `Turn around at ${at(0.5)} if you go back the same way. Your ${hours(a.mins)} are over at ${at(1)}.`;
  return s < a.mins * 60 ? `More than half is done. Your ${hours(a.mins)} are over at ${at(1)}.` : `You did your ${hours(a.mins)}. Everything from here on is extra.`;
}
function walkingCard() {
  const a = db.kv.walk, w = P.byId[a.w];
  return `<section class="hero t-endurance"><p class="meta"><span>${icon('outside')}${w.name}</span>${a.kg ? `<span>${icon('pack')}${num(a.kg)} kg</span>` : ''}</p>
      <p class="w-time" id="wTime" role="timer">${clock(walked(a))}</p><div class="p-bar"><i id="wBar" style="width:${limit(walked(a) / a.mins / 0.6, 0, 100)}%"></i></div><p id="wText">${walkText(a)}</p>
      <div class="row"><button class="btn primary" data-do="walk-end">${icon('check')}Finish</button><button class="btn" data-do="walk-pause">${icon(a.since ? 'play' : 'pause')}${a.since ? 'Continue' : 'Pause'}</button></div></section>
    ${status.notif === false ? '<section class="card warn"><p>Notifications are off, so you get no signal to turn around.</p><button class="btn" data-do="fix" data-kind="notif">Allow</button></section>' : ''}
    <section class="card"><p>Lock your phone and enjoy the walk. The time keeps running, and you get a signal at half time and at the end.</p><ul class="tips">${w.tips.slice(1).map(t => `<li>${t}</li>`).join('')}</ul></section>`;
}
function paintWalk() {
  const a = db.kv.walk, box = $('#wTime');
  if (!box) return;
  const put = (el, text) => { if (el.textContent !== text) el.textContent = text; };
  put(box, clock(walked(a))); put($('#wText'), walkText(a));
  $('#wBar').style.width = `${limit(walked(a) / a.mins / 0.6, 0, 100)}%`;
}

/* ---------- the guided workout ---------- */
const READY = 10; // seconds to get in position before the 20 minutes start
let run = null;   // the workout on screen
let fin = null;   // the summary after it

// `pick`: came straight from the alarm, so the equipment can still be chosen while getting ready.
function startWorkout(wid, pick) {
  const w = P.byId[wid];
  // Never overwrite a workout that already has sets in it.
  if (db.kv.walk || (db.kv.active && db.kv.active.pos > 180)) { ui.sheet = null; ui.tab = 'today'; render(); $('#view').scrollTop = 0; toast(db.kv.walk ? 'Finish your walk first' : 'Continue or save your open workout first'); return; }
  if (w.walk) { startWalk(w); return; }
  // Loading a barbell takes longer than the countdown, so that one waits for the play button.
  beginRun({ wid, lvl: level(), day: todayKey(), pos: -READY, act: 0, rounds: {}, skipped: {}, on: !w.loads.length, pick });
}
function loadRun(s) {
  const w = P.byId[s.wid];
  run = { ...s, w, list: P.steps(w, s.lvl), last: Date.now(), beeped: 99, said: false };
  let t = 0;
  run.ends = run.list.map(st => (t += st.secs));
  run.total = t;
  run.idx = indexAt(run.pos);
}
function beginRun(s) {
  loadRun(s);
  ui.sheet = null;
  renderSheet();
  saveRun();
  renderPlayer();
  $('#player').hidden = false;
  N.darkBars(true);
  N.keepAwake(run.on);
  backState();
  if (run.on) announce();
}
const indexAt = pos => (pos < 0 ? -1 : run.ends.findIndex(e => pos < e));
const stepStart = i => (i < 0 ? -READY : i === 0 ? 0 : run.ends[i - 1]);
const left = () => (run.idx < 0 ? -run.pos : run.ends[run.idx] - run.pos);
const saveRun = () => commit([kv('active', { wid: run.wid, lvl: run.lvl, day: run.day, pos: run.pos, act: run.act, rounds: run.rounds, skipped: run.skipped, on: run.on, at: Date.now() })]);
function dropRun() {
  commit([kv('active')]);
  run = fin = null;
  $('#player').hidden = $('#finish').hidden = true;
  N.darkBars(false);
  N.keepAwake(false); N.hush();
}
function setRunning(on) {
  if (!run) return;
  run.on = on; run.last = Date.now();
  if (!on) N.hush();
  N.keepAwake(on);
  saveRun(); renderPlayer();
  if (on && run.idx < 0) announce();
}
function askQuit() { setRunning(false); openSheet('quit'); }

// Runs on the wall clock, so a slow or sleeping screen cannot stretch the workout.
function tick() {
  if (!run) { if (db.kv.walk) paintWalk(); return; }
  const now = Date.now(), d = Math.max(0, now - run.last) / 1000;
  run.last = now;
  if (!run.on) return;
  if (d > 120) { setRunning(false); toast('Paused while you were away'); return; }
  run.pos += d;
  if (run.pos > 0) run.act += Math.min(d, run.pos);
  if (run.pos >= run.total) { finishRun(); return; }
  const i = indexAt(run.pos);
  if (i !== run.idx) { run.idx = i; saveRun(); renderPlayer(); announce(); return; }
  cues();
  paint();
}
setInterval(tick, 200);

// Stretching is quiet: no countdown, and a softer tone.
const quiet = st => ['place', 'hold', 'cool'].includes(st.kind);
function cues() {
  const s = Math.ceil(left()), st = run.list[run.idx];
  if (!(st && quiet(st)) && s <= 3 && s >= 1 && s < run.beeped) { run.beeped = s; beep(660, 130); }
  // A 30 second hang in a one minute slot needs a signal: nobody can look at the phone while hanging.
  const it = st && st.items && st.items.length === 1 && st.items[0];
  if (it && !run.over && P.EXERCISES[it.x].unit === 'sec' && st.secs - it.n >= 10 && st.secs - left() >= it.n) {
    run.over = true;
    N.buzz(150); beep(520, 420); say(st.march ? 'March' : 'Rest');
  }
  // A carry changes hands and a side plank changes sides at half time.
  const half = it && P.EXERCISES[it.x].half;
  if (half && !run.mid && st.secs - left() >= it.n / 2) { run.mid = true; N.buzz(150); beep(780, 250); say(half); }
  // Say what comes next while there is still time to get ready for it.
  if (st && !run.said && ((st.selfRest && st.secs >= 60 && s <= 10) || (st.flow && s <= 6))) {
    run.said = true;
    const n = upNext(), then = run.list[run.idx + 1] || {};
    if (n) say(then.load ? 'Then change the plates' : then.kind === 'rest' ? 'Then rest' : `Next: ${n}`);
  }
}
// A stretch is explained once. The second side only needs its name.
function intro(st) {
  if (st.items) return st.items.map(P.spoken).join('. ') + (st.march && st.round === 1 ? '. Then march' : '');
  const { name, cue } = P.label(st);
  return st.secs >= 60 && st.side !== 'right' ? `${name}. ${cue}` : name;
}
function announce() {
  run.beeped = 99; run.said = run.over = run.mid = false;
  const st = run.list[run.idx];
  N.buzz(st && (st.kind === 'work' || st.kind === 'hold') ? 350 : 150);
  if (st) beep(st.kind === 'rest' || quiet(st) ? 520 : 1040, 420);
  if (!st) say(`Get ready. ${P.label(run.list[0]).name}.`);
  else if (st.kind === 'place') say(intro(run.list[run.idx + 1]));
  else if (st.kind === 'hold') say(st.items ? 'Go' : 'Hold');
  else if (st.kind === 'rest') { const n = upNext(); say((st.load ? `Change the bar to ${num(barKg(st.load))} kilos` : 'Rest') + (n ? `. Next: ${n}` : '')); }
  else if (st.amrap) say(`As many rounds as you can. ${intro(st)}`);
  else say(intro(st));
}
function upNext(shown) {
  const now = run.list[run.idx], from = run.idx + (now && now.kind === 'place' ? 2 : 1);
  const st = run.list.slice(from).find(s => s.kind !== 'rest' && s.kind !== 'place');
  if (!st) return '';
  if (st.move) return P.label(st).name;
  return shown ? st.items.map(target).join(', ') : st.items.map(P.spoken).join('. ');
}
function jump(dir) {
  const into = run.pos - stepStart(run.idx);
  if (dir > 0) {
    // Moving on early after doing the reps still counts; skipping straight away does not.
    if (run.idx >= 0) { if (into < 8) run.skipped[run.idx] = 1; else delete run.skipped[run.idx]; }
    run.pos = run.idx < 0 ? 0 : run.ends[run.idx];
  } else run.pos = stepStart(into > 3 ? run.idx : Math.max(-1, run.idx - 1));
  if (run.pos >= run.total) { finishRun(); return; }
  run.idx = indexAt(run.pos); run.last = Date.now();
  delete run.skipped[run.idx];
  saveRun(); renderPlayer();
  if (run.on) announce();
}

function renderPlayer() {
  const st = run.list[run.idx], el = $('#player');
  el.className = st ? st.kind : 'ready';
  // While getting into position the screen already shows the stretch that follows.
  const show = st && st.kind === 'place' ? run.list[run.idx + 1] : st;
  let phase = '', what, cue = '';
  const { loads } = run.w, kg = load => `${num(barKg(load))} kg`, waits = !st && !run.on && loads.length; // for the barbell to be loaded
  if (waits) {
    phase = 'Get ready'; what = [`Load the bar: ${kg(loads[0])}`];
    cue = `${loads.length > 1 ? `Keep the plates for ${loads.slice(1).map(kg).join(' and ')} close.` : 'The weight stays on for the whole workout.'} Tap play when you are ready.`;
  }
  else if (!st) { phase = 'Get ready'; what = [esc(P.label(run.list[0]).name)]; cue = 'The warm-up starts in a moment.'; }
  else if (st.load) { phase = 'Change the plates'; what = [`Load the bar: ${kg(st.load)}`]; }
  else if (st.kind === 'rest') what = ['Rest'];
  else {
    phase = { warm: 'Warm-up', cool: 'Cool-down', place: 'Get into position', hold: 'Hold' }[st.kind]
      || (st.amrap ? 'As many rounds as you can' : st.rounds > 1 ? `${st.part ? `${st.part}, round` : 'Round'} ${st.round} of ${st.rounds}` : 'Work');
    if (show.move) { const l = P.label(show); what = [esc(l.name)]; cue = l.cue; }
    else {
      const on = show.items.map(it => P.loadOf(run.w, it.x)).find(Boolean);
      what = show.items.map(it => esc(target(it)) + (it.note ? `<small>${it.note}</small>` : ''));
      cue = st.march ? 'Then march on the spot until the time is up.' : show.items.length === 1 ? P.EXERCISES[show.items[0].x].cue : st.amrap ? '' : `${on ? `${kg(on)} on the bar. ` : ''}Rest when you are done.`;
    }
  }
  const next = upNext(true), resting = st && st.kind === 'rest';
  el.innerHTML = `<div class="p-top"><button data-do="p-exit" aria-label="Stop workout">${icon('close')}</button><b id="pLeft"></b><button data-do="p-sound" aria-label="Sound: ${sound()}">${icon(sound())}</button></div>
    <div class="p-bar"><i id="pBar"></i></div>
    <div class="p-main ${what.length > 2 ? 'many' : ''}"><div class="p-side"><p class="p-phase">${run.on || waits ? phase : 'Paused'}</p><ul class="p-what ${what.length > 1 ? 'many' : ''}">${what.map(t => `<li>${t}</li>`).join('')}</ul></div>
      <div class="p-time" id="pTime" role="timer"></div>
      ${st && st.amrap ? `<button class="p-round" data-do="p-round">+1 round<small>${run.rounds[run.idx] || 0} done</small></button>` : resting ? `<p class="p-then"><small>Next</small>${esc(next)}</p>` : `<p class="p-cue">${esc(cue)}</p>`}</div>
    ${!st && run.pick ? gearSwitch() : `<p class="p-next">${next && !resting ? `<span>Next: <b>${esc(next)}</b></span>` : ''}</p>`}
    <div class="p-ctl"><button data-do="p-prev" aria-label="Back">${icon('prev')}</button><button data-do="p-play" aria-label="${run.on ? 'Pause' : 'Continue'}">${icon(run.on ? 'pause' : 'play')}</button><button data-do="p-next" aria-label="Next">${icon('next')}</button></div>`;
  paint();
}
function paint() {
  const s = Math.max(0, Math.ceil(left()));
  $('#pTime').textContent = s >= 100 ? clock(s) : s;
  $('#pTime').classList.toggle('long', s >= 100);
  $('#pLeft').textContent = `${clock(Math.max(0, Math.ceil(run.total - Math.max(0, run.pos))))} left`;
  $('#pBar').style.width = `${Math.max(0, run.pos) / run.total * 100}%`;
}

function finishRun() {
  const r = run, whole = r.pos >= r.total, upTo = whole ? r.list.length : r.idx;
  const isDone = i => i < upTo && !r.skipped[i];
  fin = { w: r.w, lvl: r.lvl, day: r.day, secs: Math.round(r.act), whole, list: r.list, isDone, rounds: { ...r.rounds }, sums: P.totals(r.list, isDone, r.rounds) };
  r.on = false;
  if (whole) r.pos = r.total;
  saveRun();
  run = null;
  $('#player').hidden = true;
  N.darkBars(false);
  N.keepAwake(false);
  if (whole) { beep(780, 200); setTimeout(() => beep(1040, 500), 220); N.buzz(600); say('Done. Well done.'); } else N.hush();
  renderFinish();
  $('#finish').hidden = false;
  $('#finish').scrollTop = 0;
  renderSheet();
}
function renderFinish() {
  const xs = P.exercisesIn(fin.w), am = fin.list.map((s, i) => (s.amrap ? i : -1)).filter(i => i >= 0);
  $('#finish').innerHTML = `<div class="fin"><div><h1>${fin.whole ? 'Workout done' : 'Stopped early'}</h1><p class="sub">${esc(fin.w.name)}, ${mins(fin)}</p></div>
    ${am.length ? `<section class="card"><h3>Rounds</h3><ul>${am.map((i, n) => `<li><span>${am.length > 1 ? (n ? 'Second part' : 'First part') : 'Rounds done'}</span><div class="stepper"><button data-do="f-round" data-i="${i}" data-n="-1" aria-label="One round less">${icon('minus')}</button><input value="${fin.rounds[i] || 0}" readonly aria-label="Rounds"><button data-do="f-round" data-i="${i}" data-n="1" aria-label="One round more">${icon('plus')}</button></div></li>`).join('')}</ul></section>` : ''}
    ${fin.w.loads.length ? `<section class="card"><h3>Bar and plates in kg</h3><p class="sub">Change it if you used another weight.</p>${fin.w.loads.map(k => barSetting(k, P.LOADS[k].name)).join('')}</section>` : ''}
    ${xs.length ? `<section class="card"><h3>What you did</h3><p class="sub">Change a number if you did more or less.</p><ul>${xs.map(x => {
      const e = P.EXERCISES[x], v = fin.sums[x] || 0, by = e.unit === 'sec' ? 5 : 1;
      return `<li><span>${e.name}${e.unit === 'sec' ? ' <small>seconds</small>' : e.side ? ' <small>both sides</small>' : ''}</span><div class="stepper"><button data-do="f-step" data-x="${x}" data-n="-${by}" aria-label="Less">${icon('minus')}</button><input type="number" inputmode="numeric" min="0" id="f-${x}" data-chg="f-set" data-x="${x}" value="${v}" aria-label="${e.name}"><button data-do="f-step" data-x="${x}" data-n="${by}" aria-label="More">${icon('plus')}</button></div></li>`;
    }).join('')}</ul></section>` : '<p>Nothing to count here. Save it to tick off the day.</p>'}
    <button class="btn primary" data-do="f-save">Save to my log</button><button class="btn plain" data-do="f-drop">Do not save</button></div>`;
}
function saveFinish() {
  const ts = Date.now(), sid = `${fin.day}:${uid()}`;
  const ops = [put('session', { id: sid, w: fin.w.id, name: fin.w.name, day: fin.day, ts, secs: fin.secs, lvl: fin.lvl })];
  for (const x of P.exercisesIn(fin.w)) {
    const n = fin.sums[x];
    if (!(n > 0)) continue;
    const { ex, op } = exerciseFor(x);
    if (op) ops.push(op);
    const e = { id: uid(), ex: ex.id, n, ts, day: fin.day, ses: sid };
    if (P.EXERCISES[x].kb) e.kg = bell();
    if (P.EXERCISES[x].bb) e.kg = barKg(P.loadOf(fin.w, x));
    ops.push(put('entry', e));
  }
  ops.push(kv('active'));
  if (!commit(ops)) return;
  fin = null;
  $('#finish').hidden = true;
  ui.tab = 'today'; syncAlarms(); render();
  $('#view').scrollTop = 0;
  praise();
}
function praise() {
  const s = streak();
  toast(s > 1 ? `Saved. That is ${s} in a row.` : 'Saved to your log');
}

let audio;
function beep(hz, ms) {
  if (sound() === 'off') return;
  audio = audio || new AudioContext();
  if (audio.state === 'suspended') audio.resume();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'triangle'; o.frequency.value = hz;
  g.gain.setValueAtTime(0.0001, t);
  g.gain.exponentialRampToValueAtTime(0.8, t + 0.015);
  g.gain.exponentialRampToValueAtTime(0.0001, t + ms / 1000);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + ms / 1000 + 0.05);
}
const say = text => { if (sound() === 'voice') N.speak(text); };

/* ---------- called by the Android side ---------- */
window.App = {
  insets(t, r, b, l) { const s = document.documentElement.style; s.setProperty('--it', t + 'px'); s.setProperty('--ir', r + 'px'); s.setProperty('--ib', b + 'px'); s.setProperty('--il', l + 'px'); },
  // The app came to the front, or a permission changed.
  resume() {
    refreshStatus();
    if (N.takeRoute() === 'start' && !run && !fin) { route(); return; }
    // Do not rebuild the screen under someone who is typing.
    if (!run && !fin && !(document.activeElement && /INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))) render();
  },
  back() {
    if (ui.sheet) { if (ui.sheet.name === 'quit') actions.keep(); else if (ui.sheet.from) actions['how-back'](); else closeSheet(); }
    else if (run) askQuit();
    else if (fin) toast('Save your workout, or tap "Do not save"');
    else if (ui.tab !== 'today') actions.tab({ tab: 'today' });
  },
};
// "Start workout" on the alarm.
function route() {
  const w = planOn(new Date());
  ui.tab = 'today'; ui.sheet = null; render();
  if (db.kv.active || db.kv.walk) return;
  if (sessionsOn(todayKey()).length) openSheet('library', {});
  else if (!w.walk) startWorkout(w.id, true); // before a walk there are shoes and a backpack to get ready
}
document.addEventListener('visibilitychange', () => { if (document.hidden && run) saveRun(); });

/* ---------- start ---------- */
loadAll();
if (!db.exercise.length) {
  const at = Date.now();
  commit(['pullup', 'dip', 'swing', 'goblet', 'pushup', 'plank'].map((x, n) => put('exercise', { id: uid(), name: P.EXERCISES[x].name, unit: P.EXERCISES[x].unit, lib: x, at: at + n })));
}
{
  // An update can replace the workout that was still open. It cannot go on, but the time already trained is kept.
  const a = db.kv.active;
  if (a && !P.byId[a.wid]) {
    commit([kv('active'), ...(a.act > 180 ? [put('session', { id: `${a.day}:${uid()}`, w: a.wid, name: 'Workout', day: a.day, ts: a.at, secs: Math.round(a.act), lvl: a.lvl })] : [])]);
  }
}
sharePlan();
shareWalk();
syncAlarms();
render();
{
  // Android closed the app in the middle of a workout: carry on as if nothing happened.
  const a = db.kv.active, gone = a ? (Date.now() - a.at) / 1000 : 0;
  const asked = N.takeRoute() === 'start';
  if (a && a.on && gone < 120 && a.pos + gone < 1200) beginRun({ ...a, pos: a.pos + gone, act: a.act + gone });
  else if (asked) route();
}
