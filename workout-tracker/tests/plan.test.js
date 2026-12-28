// Run with: node --test workout-tracker/tests/
const test = require('node:test');
const assert = require('node:assert');
const P = require('../android/app/src/main/assets/plan.js');

const LVLS = [0, 1, 2], SETS = Object.keys(P.SETS);
const parts = w => w.main.flatMap(P.partsOf);
// The three weeks as an equipment set shows them.
const weeks = set => P.WEEKS.map(week => week.map(base => P.byId[P.idIn(base, set)] || P.byId[base]));

test('every workout is exactly 20 minutes at every level, with every equipment set', () => {
  for (const set of SETS) assert.equal(P.WORKOUTS.filter(w => w.set === set).length, 21, set);
  for (const w of P.WORKOUTS) for (const lvl of LVLS) {
    assert.equal(P.steps(w, lvl).reduce((a, s) => a + s.secs, 0), 1200, `${w.id} level ${lvl}`);
    assert.equal(w.main.reduce((a, b) => a + P.secsOf(b), 0), 900, `${w.id} main part`);
  }
});

test('all exercises and moves exist, are explained, and harder levels never ask for less', () => {
  for (const w of P.WORKOUTS) {
    for (const s of P.steps(w, 1)) {
      if (s.kind === 'rest' || s.kind === 'place') continue;
      if (s.items) { assert.ok(s.items.length, w.id); continue; }
      const { name, cue } = P.label(s);
      assert.ok(name && cue.length > 15 && !/[{}]/.test(name + cue), `${w.id} ${s.move}`);
      assert.equal(/\b(left|right)\b/.test(cue), !!P.MOVES[s.move].side, `${w.id}: ${s.move} names a side only if it has one`);
    }
    for (const h of parts(w)) {
      if (!h.x) { assert.ok(P.MOVES[h].area && P.MOVES[h].easy, `${w.id} ${h}`); continue; }
      assert.ok(P.EXERCISES[h.x].cue && P.EXERCISES[h.x].easy, `${w.id} ${h.x}`);
      assert.ok(h.n.length === 3 && h.n[0] <= h.n[1] && h.n[1] <= h.n[2] && h.n[0] > 0, `${w.id} ${h.x} ${h.n}`);
    }
  }
});

test('the reps fit into the time of their step, and strength leaves time to recover', () => {
  // Seconds per rep at a brisk but clean pace, plus time to switch exercise.
  const pace = { swing: 1.65, sldl: 3, goblet: 2.7, lunge: 2.6, split: 2.8, thruster: 3.4, row: 2, press: 2.7, cleanpress: 4.4,
    pullup: 3, chinup: 3, kneeraise: 2, kneedip: 2, dip: 2.4, pushup: 1.9, burpee: 4.5,
    doorrow: 2.2, doorcurl: 2.2, pike: 2.4, airsquat: 1.9, bwlunge: 2.2, bwsplit: 2.2, jumpsquat: 1.8, skater: 1.1, taps: 1.1, updown: 3.5, situp: 2.2,
    bbsquat: 3, bench: 2.6, bnpress: 2.6, curl: 2.6 };
  const slower = { 'Lower for 3 seconds': 2, 'Lower for 5 seconds': 4, 'Pause for 2 seconds at the bottom': 2, 'Pause for 2 seconds at the top': 2 };
  const tight = new Set();
  for (const w of P.WORKOUTS) for (const lvl of LVLS) for (const s of P.steps(w, lvl)) {
    if (s.kind !== 'work' || s.amrap) continue;
    for (const it of s.items) assert.ok(pace[it.x] || P.EXERCISES[it.x].unit === 'sec', `no pace for ${it.x}`);
    const need = s.items.reduce((a, it) => a + (P.EXERCISES[it.x].unit === 'sec' ? it.n : P.logged(it) * (pace[it.x] + (slower[it.note] || 0))), 0)
      + (s.items.length - 1) * 5 + (s.flow ? 4 : 0);
    const have = w.type === 'strength' && s.selfRest ? s.secs * 0.8 : s.secs;
    if (need > have) tight.add(`${w.id} level ${lvl}: ${s.items.map(P.amount)} needs ${need.toFixed(0)} s of ${have}`);
  }
  assert.deepEqual([...tight], []);
});

test('every workout needs only what its equipment set has', () => {
  for (const w of P.WORKOUTS) {
    const need = P.needs(w), main = P.contents(w), has = (list, g) => list.some(x => x.gear === g);
    const words = [...need, ...P.steps(w, 1).filter(s => s.move).map(P.label)].map(x => `${x.name} ${x.cue} ${x.easy || ''}`).join(' ');
    if (w.set === 'bell') {
      assert.ok(main.some(x => x.kb), `${w.id} kettlebell`);
      assert.ok(has(main, 'bar') || has(main, 'dip'), `${w.id} bars`);
      assert.ok(!need.some(x => x.bb) && !has(need, 'barbell') && !has(need, 'door'), w.id);
      continue;
    }
    assert.ok(!need.some(x => x.kb) && !has(need, 'dip'), w.id);
    assert.doesNotMatch(words, /kettlebell|\bbells?\b|dip bar|pull-up bar|parallel bar/i, w.id);
    if (w.set === 'barbell') {
      assert.ok(main.some(x => x.bb) || w.type === 'stretch', `${w.id} barbell`);
      assert.deepEqual(w.loads.length, { strength: 3, endurance: 1, stretch: 0 }[w.type], `${w.id} says how heavy the bar should be`);
      assert.ok(!has(need, 'door') && (w.type === 'strength' || !has(need, 'bench')), w.id);
    } else {
      assert.ok(!need.some(x => x.bb) && !has(need, 'barbell') && !has(need, 'bar') && !w.loads.length, w.id);
      assert.doesNotMatch(words, /\bthe bar\b|barbell|\bplate/i, w.id);
    }
  }
});

const GOLDEN = ['bbsquat', 'bench', 'chinup', 'bnpress', 'curl', 'situp'];
test('barbell: every strength day is the whole golden six, and nothing else is lifted on the other days', () => {
  for (const w of P.WORKOUTS.filter(x => x.set === 'barbell' && x.type !== 'stretch')) {
    const xs = P.exercisesIn(w);
    if (w.type === 'strength') assert.deepEqual([...xs].sort(), [...GOLDEN].sort(), w.id);
    assert.ok(xs.every(x => GOLDEN.includes(x) || !P.EXERCISES[x].bb), `${w.id}: ${xs}`);
    assert.ok(xs.filter(x => GOLDEN.includes(x)).length >= 2, w.id);
  }
});

test('barbell: the weight only changes between two parts, with enough time for the plates', () => {
  for (const w of P.WORKOUTS.filter(x => x.set === 'barbell' && x.type === 'strength')) {
    let on = w.loads[0];
    const seen = [on];
    for (const s of P.steps(w, 1)) {
      if (s.load) { assert.ok(s.kind === 'rest' && s.secs >= 45 && s.load !== on, w.id); on = s.load; seen.push(on); }
      for (const it of s.items || []) if (P.EXERCISES[it.x].bb) assert.equal(P.loadOf(w, it.x), on, `${w.id} ${it.x}`);
    }
    assert.deepEqual(seen, w.loads);
    assert.ok(w.loads.every(k => P.LOADS[k].kg > 0));
  }
  assert.deepEqual(GOLDEN.map(x => P.loadOf(P.byId['e4-barbell'], x)), ['light', 'light', undefined, 'light', 'light', undefined]);
});

test('the week: strength, endurance and stretching in turn, seven different workouts, nothing repeats for three weeks', () => {
  for (const start of ['2026-12-28', '2027-03-22', '2027-10-25', '2028-02-28']) for (const set of SETS) {
    const mon = P.fromKey(start);
    assert.equal(P.weekday(mon), 0);
    const plan = Array.from({ length: 21 }, (_, n) => P.planFor(P.addDays(mon, n), {}, set));
    assert.equal(new Set(plan.map(w => w.id)).size, 21);
    plan.forEach((w, n) => {
      assert.equal(w.type, ['strength', 'endurance', 'stretch', 'strength', 'endurance', 'stretch', 'endurance'][n % 7]);
      assert.equal(!!w.walk, n % 7 === 6, 'Sunday is outside');
      if (!w.walk) assert.equal(w.set, set);
      else assert.ok(P.byId[P.idIn(P.SHORT[w.id], set)].steady, 'its 20 minute version is easy too, right before Monday strength');
    });
  }
});

test('strength: each workout trains the whole body, every group on both days', () => {
  // Sets per muscle group. `main` counts only the group an exercise is meant for.
  const setsIn = (ws, main) => {
    const sets = {};
    for (const w of ws) for (const s of P.steps(w, 1)) for (const it of s.items || []) for (const t of P.EXERCISES[it.x].trains.slice(0, main ? 1 : 9)) sets[t] = (sets[t] || 0) + 1;
    return sets;
  };
  for (const set of SETS) for (const week of weeks(set)) {
    const days = week.filter(x => x.type === 'strength');
    if (set === 'bell') {
      for (const w of days) { const s = setsIn([w]); assert.ok(s.back && s.legs && s.hips && (s.chest || s.shoulders), w.id); }
      const s = setsIn(days, true);
      assert.ok(s.back >= 8 && s.legs >= 8 && s.hips >= 8 && (s.chest || 0) + (s.shoulders || 0) >= 8 && s.core >= 3, `${days[0].id} ${JSON.stringify(s)}`);
    } else {
      for (const w of days) for (const g of ['legs', 'core', 'chest', 'back', 'shoulders', 'arms']) assert.ok(setsIn([w], true)[g] >= 3, `${w.id}, ${g}`);
    }
  }
});

test('bodyweight trains the same groups in the same order as the golden six, with planks', () => {
  for (const base of ['s1', 's2', 's3', 's4', 's5', 's6']) {
    const [body, bar] = ['body', 'barbell'].map(set => P.byId[P.idIn(base, set)]), names = w => w.main.filter(b => b.name).map(b => b.name);
    assert.deepEqual(names(body), names(bar), base);
    assert.ok(P.contents(body).filter(x => /plank/i.test(x.name)).length >= 2, base);
  }
  assert.deepEqual(P.byId['s1-body'].main.map(b => b.name), ['Legs and core', 'Chest and back', 'Shoulders and arms']);
  assert.doesNotMatch(P.WORKOUTS.filter(w => w.set === 'body').flatMap(P.needs).map(x => x.name).join(), /bridge|superman|hollow/i);
});

test('endurance: long intervals on Tuesday, short ones on Friday, no hard stop on Sunday', () => {
  // Longest stretch of steps without a rest, in seconds.
  const longest = w => { let best = 0, now = 0; for (const s of P.steps(w, 1)) { now = s.kind === 'work' ? now + s.secs : 0; best = Math.max(best, now); } return best; };
  for (const set of SETS) for (const week of weeks(set)) {
    assert.ok(longest(week[1]) >= 120 && !week[1].main.some(b => b.type === 'every'), week[1].id);
    assert.ok(P.steps(week[4], 1).every(s => s.kind !== 'work' || s.secs <= 60), week[4].id);
    const short = P.byId[P.idIn(P.SHORT[week[6].id], set)];
    assert.equal(longest(short), 900, short.id);
  }
});

test('stretching: Wednesday covers every area, and each area gets a full minute per side on two or more days', () => {
  const areas = w => {
    const secs = {};
    for (const s of P.steps(w, 1)) {
      if (s.kind !== 'hold' && s.kind !== 'cool') continue;
      const area = s.move ? P.MOVES[s.move].area || [] : s.items.flatMap(it => P.EXERCISES[it.x].area);
      if (s.side !== 'right') for (const a of area) secs[a] = (secs[a] || 0) + (s.move ? s.secs : s.items[0].n);
    }
    return Object.keys(secs).filter(a => secs[a] >= 60);
  };
  for (const set of SETS) for (const week of weeks(set)) {
    assert.deepEqual(areas(week[2]).sort(), [...P.AREAS].sort(), week[2].id);
    for (const a of P.AREAS) assert.ok(week.filter(w => !w.walk && areas(w).includes(a)).length >= 2, `${week[0].id}: ${a}`);
  }
});

test('stretches name the right side', () => {
  const [l, r] = P.steps(P.byId.f1, 1).filter(s => s.move === 'hipflex' && s.kind === 'hold');
  assert.equal(P.label(l).name, 'Hip flexor stretch, left');
  assert.match(P.label(l).cue, /Kneel on your left knee with your right foot in front/);
  assert.match(P.label(r).cue, /Kneel on your right knee with your left foot in front/);
});

test('the week number moves on Mondays only, also over New Year and summer time', () => {
  let d = P.fromKey('2026-01-01'), last = P.weekNo(d);
  for (let n = 0; n < 900; n++) {
    d = P.addDays(d, 1);
    assert.equal(P.weekNo(d) - last, P.weekday(d) === 0 ? 1 : 0, P.dayKey(d));
    last = P.weekNo(d);
  }
});

test('swapping trades places so the week keeps its mix', () => {
  const mon = P.fromKey('2026-12-28');
  const week = s => [0, 1, 2, 3, 4, 5, 6].map(n => P.planFor(P.addDays(mon, n), s).id);
  const base = week({});
  const traded = P.swapTo(mon, base[5], {});
  assert.deepEqual(week(P.swapTo(mon, base[6], {})), [base[6], ...base.slice(1, 6), base[0]], 'a walk trades places like any other workout');
  assert.deepEqual(week(traded), [base[5], base[1], base[2], base[3], base[4], base[0], base[6]]);
  const fresh = P.WORKOUTS.find(w => !base.includes(w.id)).id;
  assert.equal(new Set(week(P.swapTo(mon, fresh, traded))).size, 7);
  // A day that is already done keeps its workout.
  assert.equal(week(P.swapTo(P.addDays(mon, 1), base[0], {}, d => P.weekday(d) === 0))[0], base[0]);
});

test('changing the equipment keeps the day, its type and the swaps', () => {
  const mon = P.fromKey('2026-12-28'), days = [0, 1, 2, 3, 4, 5, 6].map(n => P.addDays(mon, n));
  const swaps = P.swapTo(mon, 'f1-body', {}); // picked from the bodyweight list
  assert.deepEqual(swaps, { '2026-12-28': 'f1', '2026-12-30': P.planFor(mon, {}).base });
  for (const set of SETS) {
    assert.deepEqual(days.map(d => P.planFor(d, swaps, set).base), days.map(d => P.planFor(d, swaps).base));
    assert.deepEqual(P.listFor(set).map(w => w.base).sort(), P.listFor('bell').map(w => w.base).sort());
  }
  assert.equal(P.planFor(mon, swaps, 'barbell').id, 'f1-barbell');
  assert.equal(P.planFor(mon, swaps).id, 'f1', 'without a choice it stays the kettlebell and the bars');
});

test('an endurance day can be a walk or 20 minutes, without touching the other days', () => {
  const tue = P.fromKey('2026-12-29'), sun = P.fromKey('2027-01-03');
  const out = P.putOn(tue, P.walkFor(tue), {});
  assert.equal(P.planFor(tue, out, 'body').id, 'o1');
  assert.deepEqual(Object.keys(out), ['2026-12-29']);
  assert.deepEqual(P.putOn(tue, P.indoorFor(tue, 'o1'), out), {}, 'and back to what was planned');
  for (let n = 0; n < 3; n++) {
    const d = P.addDays(sun, 7 * n), walk = P.planFor(d, {});
    assert.equal(P.walkFor(d), walk.id);
    const short = P.planFor(d, P.putOn(d, P.indoorFor(d, walk.base), {}), 'barbell');
    assert.ok(short.steady && short.set === 'barbell', short.id);
  }
  // A strength day that was swapped for a walk gets the easy workout that belongs to that walk.
  assert.equal(P.indoorFor(P.fromKey('2026-12-28'), 'o3'), 'e9');
  for (const w of P.WALKS) assert.ok(w.mins >= 45 && w.kg > 0 && w.tips.length === 3 && P.EXERCISES[w.walk].unit === 'min' && P.typeOf(w.id) === 'endurance', w.id);
});

test('workouts from version 2.0 keep their type, and old swaps are ignored', () => {
  assert.deepEqual(['mon1', 'tue2', 'wed3', 'thu1', 'fri2', 's1', 'f3', 'nope', undefined].map(P.typeOf),
    ['strength', 'strength', 'endurance', 'strength', 'strength', 'strength', 'stretch', undefined, undefined]);
  assert.deepEqual(['s1-body', 'e4-barbell', 'o2'].map(P.typeOf), ['strength', 'endurance', 'endurance']);
  const mon = P.fromKey('2026-12-28');
  assert.equal(P.planFor(mon, { '2026-12-28': 'thu1' }).id, P.planFor(mon, {}).id);
});

test('totals count finished steps, both sides, and rounds', () => {
  const st = P.steps(P.byId.s1, 1);
  assert.deepEqual(P.totals(st, () => true, {}), { pullup: 20, goblet: 40, dip: 30, swing: 60 });
  assert.deepEqual(P.totals(st, n => n < 8, {}), { pullup: 8, goblet: 16, dip: 12, swing: 24 });
  assert.equal(P.totals(P.steps(P.byId.s2, 1), () => true, {}).row, 42);
  const am = P.steps(P.byId.e9, 1);
  assert.deepEqual(P.totals(am, () => true, { 6: 4 }), { swing: 40, goblet: 24, pushup: 20, kneeraise: 20, carry: 120 });
  assert.deepEqual(P.totals(am, () => true, {}), {});
  assert.deepEqual(P.totals(P.steps(P.byId.f1, 1), () => true, {}), { hang: 30 }, 'of a stretching session only the hang is counted');
});
