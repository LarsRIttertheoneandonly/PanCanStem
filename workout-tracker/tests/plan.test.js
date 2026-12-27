// Run with: node --test workout-tracker/tests/
const test = require('node:test');
const assert = require('node:assert');
const P = require('../android/app/src/main/assets/plan.js');

test('every workout is exactly 20 minutes at every level', () => {
  for (const w of P.WORKOUTS) for (const lvl of [0, 1, 2]) {
    const secs = P.steps(w, lvl).reduce((a, s) => a + s.secs, 0);
    assert.equal(secs, 1200, `${w.id} level ${lvl}`);
    assert.equal(w.main.reduce((a, b) => a + P.secsOf(b), 0), 900, `${w.id} main part`);
  }
});

test('all exercises and moves exist, and harder levels never ask for less', () => {
  for (const w of P.WORKOUTS) {
    for (const s of P.steps(w, 1)) assert.ok(s.kind === 'rest' || s.move ? s.kind === 'rest' || P.MOVES[s.move] : s.items.length, w.id);
    for (const b of w.main) for (const it of b.items || (b.stations || []).flat()) {
      assert.ok(P.EXERCISES[it.x], `${w.id} ${it.x}`);
      assert.ok(it.n.length === 3 && it.n[0] <= it.n[1] && it.n[1] <= it.n[2] && it.n[0] > 0, `${w.id} ${it.x} ${it.n}`);
    }
  }
});

test('the reps fit into the time of their step', () => {
  // Seconds per rep at a brisk but clean pace, plus time to switch exercise.
  const pace = { swing: 1.65, deadlift: 2.5, goblet: 2.7, lunge: 2.6, thruster: 3.4, row: 2, press: 2.7, cleanpress: 4.4,
    pullup: 3, chinup: 3, kneeraise: 2, dip: 2.4, pushup: 1.9 };
  for (const w of P.WORKOUTS) for (const lvl of [0, 1, 2]) for (const s of P.steps(w, lvl)) {
    if (s.kind !== 'work' || s.amrap) continue;
    const need = s.items.reduce((a, it) => a + (P.EXERCISES[it.x].unit === 'sec' ? it.n : P.logged(it) * pace[it.x]), 0) + (s.items.length - 1) * 5;
    assert.ok(need <= s.secs, `${w.id} level ${lvl}: ${s.items.map(P.amount)} needs ${need.toFixed(0)} s of ${s.secs}`);
  }
});

test('each workout uses at least one of kettlebell, pull-up bar and dip bars', () => {
  for (const w of P.WORKOUTS) assert.ok(P.exercisesIn(w).some(x => P.EXERCISES[x].gear || P.EXERCISES[x].kb), w.id);
  for (const week of P.WEEKS) {
    const all = new Set(week.flatMap(P.exercisesIn));
    assert.ok(all.has('swing') && (all.has('pullup') || all.has('chinup')) && all.has('dip'), 'each week uses all three');
  }
});

test('five different workouts a week, nothing repeats for three weeks, weekends are free', () => {
  for (const start of ['2026-12-28', '2027-03-22', '2027-10-25', '2028-02-28']) {
    const mon = P.fromKey(start);
    assert.equal(P.weekday(mon), 0);
    const ids = [];
    for (let n = 0; n < 21; n++) {
      const w = P.planFor(P.addDays(mon, n), {});
      assert.equal(w === null, n % 7 > 4);
      if (w) ids.push(w.id);
    }
    assert.equal(new Set(ids).size, 15);
  }
});

test('the week number moves on Mondays only, also over New Year and summer time', () => {
  let d = P.fromKey('2026-01-01'), last = P.weekNo(d);
  for (let n = 0; n < 900; n++) {
    d = P.addDays(d, 1);
    assert.equal(P.weekNo(d) - last, P.weekday(d) === 0 ? 1 : 0, P.dayKey(d));
    last = P.weekNo(d);
  }
});

test('swapping trades places so the week stays five different workouts', () => {
  const mon = P.fromKey('2026-12-28');
  const week = s => [0, 1, 2, 3, 4].map(n => P.planFor(P.addDays(mon, n), s).id);
  const base = week({});
  const traded = P.swapTo(mon, base[3], {});
  assert.deepEqual(week(traded), [base[3], base[1], base[2], base[0], base[4]]);
  const fresh = P.WORKOUTS.find(w => !base.includes(w.id)).id;
  assert.equal(new Set(week(P.swapTo(mon, fresh, traded))).size, 5);
  // A day that is already done keeps its workout.
  assert.deepEqual(week(P.swapTo(P.addDays(mon, 1), base[0], {}, d => P.weekday(d) === 0))[0], base[0]);
});

test('totals count finished steps, both sides, and rounds', () => {
  const st = P.steps(P.byId.mon1, 1);
  assert.deepEqual(P.totals(st, () => true, {}), { pullup: 20, swing: 75, row: 80 });
  assert.deepEqual(P.totals(st, n => n < 8, {}), { pullup: 4, swing: 15 });
  const am = P.steps(P.byId.fri1, 1);
  assert.deepEqual(P.totals(am, () => true, { 6: 6 }), { pullup: 18, dip: 36, goblet: 60, swing: 90 });
  assert.deepEqual(P.totals(am, () => true, {}), {});
});
