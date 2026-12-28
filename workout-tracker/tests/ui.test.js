// Drives the real screens in Chromium with a stand-in for the Android side (native-mock.js).
// Run with: node --test workout-tracker/tests/*.test.js   (needs Playwright)
const test = require('node:test');
const assert = require('node:assert');
const { open, text, docs, calls, go } = require('./browser.js');

test('screens', { concurrency: 6 }, async t => {
  await Promise.all([
    t.test('first start: a workout for today, seven different ones this week, nothing rings yet', async t => {
      const page = await open(t);
      assert.equal(await text(page, 'h1'), 'Monday');
      const week = await page.locator('.week strong').allInnerTexts();
      assert.equal(new Set(week).size, 7);
      assert.deepEqual(await page.locator('.week small').allInnerTexts(), ['Strength', 'Endurance', 'Stretching', 'Strength', 'Endurance', 'Stretching', 'Endurance, 45 min']);
      assert.equal(await text(page, '.hero h2'), week[0]);
      assert.equal((await calls(page, 'setAlarms')).at(-1).on, false);
      const plan = (await calls(page, 'setPlan')).at(-1);
      assert.deepEqual(plan['2026-12-28'], { name: week[0], focus: 'Full-body strength', mins: 20 });
      assert.deepEqual(plan['2027-01-02'], { name: week[5], focus: 'Stretching', mins: 20 });
      assert.deepEqual(plan['2027-01-03'], { name: 'Backpack Walk', focus: 'Endurance', mins: 45 });
      assert.deepEqual((await docs(page)).exercise.map(e => e.name).slice(0, 3), ['Pull-ups', 'Dips', 'Kettlebell swings']);
      assert.deepEqual(page.errors, []);
    }),

    t.test('a full workout runs 20 minutes, is logged, and survives a restart', async t => {
      const page = await open(t);
      const w = await page.evaluate(() => P.planFor(new Date(), {}).id);
      await page.click('[data-do=start]');
      assert.match(await text(page, '#player'), /Get ready/);
      // Normal speed for a while, then only one timer tick every 9 s, like a phone that is busy with something else.
      await page.clock.runFor(10_000 + 200_000);
      for (let n = 0; n < 111; n++) await page.clock.fastForward(9_000);
      assert.equal(await page.isVisible('#player'), true, 'still running after 19:59');
      await page.clock.runFor(1_500);
      assert.equal(await text(page, '#finish h1'), 'Workout done');
      assert.match(await text(page, '#finish .sub'), /20 min/);
      const want = await page.evaluate(id => P.totals(P.steps(P.byId[id], 1), () => true, {}), w);
      for (const [x, n] of Object.entries(want)) assert.equal(await page.inputValue(`#f-${x}`), String(n));
      const [first] = Object.keys(want);
      await page.fill(`#f-${first}`, '17');
      await page.click(`[data-do=f-step][data-x=${first}] >> nth=1`);
      await page.click('[data-do=f-save]');
      assert.match(await text(page, '.hero'), /Done for today/);
      await page.reload();
      assert.match(await text(page, '.hero'), /Done for today/);
      const d = await docs(page);
      assert.equal(d.session.length, 1);
      assert.equal(d.session[0].secs, 1200);
      assert.match(d.session[0].id, /^2026-12-28:/);
      const mine = d.entry.find(e => d.exercise.find(x => x.id === e.ex).lib === first);
      assert.equal(mine.n, 18, 'the corrected number is what is saved');
      assert.equal((d.kv || []).find(k => k.id === 'active'), undefined);
      const spoken = await calls(page, 'speak');
      assert.equal(spoken.length, 0, 'nothing is spoken after the restart');
      assert.deepEqual(page.errors, []);
    }),

    t.test('voice and screen follow the steps', async t => {
      const page = await open(t);
      await page.click('[data-do=start]');
      await page.clock.runFor(10_000 + 180_000 + 1_000);
      assert.equal(await page.getAttribute('#player', 'class'), 'work');
      const said = await calls(page, 'speak');
      assert.match(said[0], /^Get ready/);
      assert.equal(said.length, 8, 'ready, six warm-up moves, first exercise');
      assert.match(said.at(-1), /Goblet squats\. Lower for 3 seconds/, 'the tempo is spoken too');
      await page.clock.runFor(170_000);
      assert.match((await calls(page, 'speak')).at(-1), /^Next: /);
      assert.deepEqual(await calls(page, 'keepAwake'), [true]);
      await page.click('[data-do=p-play]');
      const before = await text(page, '#pLeft');
      await page.clock.runFor(30_000);
      assert.equal(await text(page, '#pLeft'), before, 'pause stops the clock');
      assert.deepEqual(await calls(page, 'keepAwake'), [true, false]);
      await page.click('[data-do=p-sound]'); await page.click('[data-do=p-sound]');
      await page.click('[data-do=p-play]');
      const n = (await calls(page, 'speak')).length;
      await page.clock.runFor(60_000);
      assert.equal((await calls(page, 'speak')).length, n, 'silent means silent');
    }),

    t.test('stopping early saves only what was done', async t => {
      const page = await open(t);
      await page.evaluate(() => startWorkout('s3'));
      await page.clock.runFor(10_000 + 180_000 + 125_000);
      await page.click('[data-do=p-exit]');
      await page.click('.panel [data-do=wrap-up]');
      assert.equal(await text(page, '#finish h1'), 'Stopped early');
      assert.equal(await page.inputValue('#f-chinup'), '3');
      assert.equal(await page.inputValue('#f-goblet'), '7');
      assert.equal(await page.inputValue('#f-dip'), '0');
      await page.click('[data-do=f-save]');
      const d = await docs(page);
      assert.deepEqual(d.entry.map(e => [e.n, e.kg]), [[3, undefined], [7, 16]], 'zero is not logged, the bell weight is');
    }),

    t.test('skipping at once does not count, moving on after the reps does', async t => {
      const page = await open(t);
      await page.evaluate(() => startWorkout('s3'));
      await page.click('[data-do=p-next]');
      for (let n = 0; n < 6; n++) await page.click('[data-do=p-next]');
      await page.clock.runFor(20_000); await page.click('[data-do=p-next]'); // chin-ups done in 20 s
      await page.clock.runFor(2_000); await page.click('[data-do=p-next]'); // squats skipped
      assert.deepEqual(await page.evaluate(() => P.totals(run.list, i => i < run.idx && !run.skipped[i], {})), { chinup: 3 });
      await page.click('[data-do=p-prev]');
      assert.match(await text(page, '#player'), /7 goblet squats/);
      await page.clock.runFor(61_000);
      assert.deepEqual(await page.evaluate(() => P.totals(run.list, i => i < run.idx && !run.skipped[i], {})), { chinup: 3, goblet: 7 });
    }),

    t.test('rounds are counted and can be corrected at the end', async t => {
      const page = await open(t, { time: '2027-01-01T10:00:00' });
      await page.evaluate(() => { startWorkout('e9'); run.pos = 200; });
      await page.clock.runFor(300);
      for (let n = 0; n < 3; n++) await page.click('.p-round');
      await page.evaluate(() => { run.pos = 1199.9; });
      await page.clock.runFor(400);
      assert.equal(await page.inputValue('#f-swing'), '30');
      await page.click('[data-do=f-round][data-n="1"]');
      assert.equal(await page.inputValue('#f-swing'), '40');
      assert.equal(await page.inputValue('#f-goblet'), '24');
    }),

    t.test('a workout continues after Android closed the app, and pauses after a long absence', async t => {
      const page = await open(t);
      await page.click('[data-do=start]');
      await page.clock.runFor(70_000);
      await page.reload();
      assert.equal(await page.isVisible('#player'), true, 'back in the workout');
      const pos = await page.evaluate(() => run.pos);
      assert.ok(pos >= 30 && pos < 75, `position ${pos}`);
      await page.evaluate(() => { run.last -= 600_000; });
      await page.clock.runFor(400);
      assert.match(await text(page, '#player'), /Paused/);
      assert.ok(await page.evaluate(() => run.pos) < 75);
      await page.evaluate(() => { run.pos = 400; setRunning(false); });
      await page.reload();
      assert.match(await text(page, '#view'), /is not finished/);
      await page.click('.hero [data-do=start]');
      assert.equal(await page.isVisible('#player'), false, 'an open workout is never overwritten');
      await page.click('[data-do=resume]');
      assert.equal(await page.evaluate(() => Math.round(run.pos)), 400);
    }),

    t.test('alarm: set up, change one day, use for all, trained days are skipped', async t => {
      const page = await open(t, { setup: () => { window.mockStatus = { notif: false }; } });
      await page.fill('#firstTime', '17:30');
      await page.click('text=Turn on');
      let a = (await calls(page, 'setAlarms')).at(-1);
      assert.equal(a.on, true);
      assert.deepEqual(a.days.map(d => d.on), [true, true, true, true, true, false, false]);
      assert.ok(a.days.every(d => d.t === '17:30'));
      assert.deepEqual(await calls(page, 'fix'), ['notif'], 'asks for permission right away');
      assert.match(await text(page, '#view'), /Today at 17:30/);
      assert.match(await text(page, '.warn'), /Notifications are off/);
      await go(page, 'alarm');
      await page.fill('#t2', '06:45');
      await page.dispatchEvent('#t2', 'change');
      a = (await calls(page, 'setAlarms')).at(-1);
      assert.deepEqual([a.days[1].t, a.days[2].t], ['17:30', '06:45']);
      await page.click('#toast button');
      assert.ok((await calls(page, 'setAlarms')).at(-1).days.every(d => d.t === '06:45'));
      await page.click('#d5');
      assert.equal((await calls(page, 'setAlarms')).at(-1).days[5].on, true);
      await page.reload();
      assert.equal((await calls(page, 'setAlarms')).at(-1).days[5].on, true, 'set again after a restart');
      await page.evaluate(() => { saveAlarms({ ...alarms(), days: alarms().days.map(d => ({ ...d, t: '20:00' })) }); startWorkout('s1'); run.pos = 1199.9; });
      await page.clock.runFor(400);
      await page.click('[data-do=f-save]');
      assert.match(await text(page, '#view'), /Tomorrow at 20:00/);
    }),

    t.test('"Start workout" on the alarm goes straight into the workout', async t => {
      const page = await open(t, { setup: () => { window.mockRoute = sessionStorage.used ? '' : 'start'; sessionStorage.used = 1; } });
      assert.equal(await page.isVisible('#player'), true);
      await page.evaluate(() => { dropRun(); render(); Native.setRoute('start'); App.resume(); });
      assert.equal(await page.isVisible('#player'), true, 'also when the app was already open');
      const sat = await open(t, { time: '2027-01-02T10:00:00', setup: () => { window.mockRoute = 'start'; } });
      assert.equal(await sat.isVisible('#player'), true, 'the weekend has workouts too');
      await sat.evaluate(() => { run.pos = 1199.9; });
      await sat.clock.runFor(400);
      await sat.click('[data-do=f-save]');
      await sat.evaluate(() => { Native.setRoute('start'); App.resume(); });
      assert.match(await text(sat, '.panel h2'), /Pick a workout/, 'already trained: choose freely');
    }),

    t.test('swap: pick another workout, week stays different, choice survives', async t => {
      const page = await open(t);
      const before = await page.locator('.week strong').allInnerTexts();
      await page.click('.hero [data-do=library]');
      await page.click(`.pick button:has(strong:text-is("${before[3]}"))`);
      const after = await page.locator('.week strong').allInnerTexts();
      assert.deepEqual(after, [before[3], before[1], before[2], before[0], ...before.slice(4)]);
      assert.equal((await calls(page, 'setPlan')).at(-1)['2026-12-31'].name, before[0], 'the alarm text follows');
      await page.reload();
      assert.deepEqual(await page.locator('.week strong').allInnerTexts(), after);
    }),

    t.test('equipment: the switch changes today, the week and the alarm, and is remembered', async t => {
      const page = await open(t);
      const week = () => page.locator('.week strong').allInnerTexts(), on = () => text(page, '.gear [aria-pressed=true]');
      assert.equal(await on(), 'Kettlebell + bars');
      assert.deepEqual(await page.locator('.gear button').allInnerTexts(), ['Bodyweight', 'Kettlebell + bars', 'Barbell'], 'no walk on a strength day');
      await page.click('[data-g=body]');
      assert.match(await text(page, '.hero .chips'), /^Door frame or post$/);
      assert.match(await text(page, '#view'), /Door frame rows/);
      assert.equal((await calls(page, 'setPlan')).at(-1)['2027-01-01'].name, 'Fifteen Fifteen');
      await page.click('[data-g=barbell]');
      assert.equal((await week())[3], 'Golden Six Intervals');
      assert.equal((await calls(page, 'setPlan')).at(-1)['2026-12-31'].name, 'Golden Six Intervals', 'the alarm text follows');
      await page.click('[data-g=body]');
      await page.reload();
      assert.equal(await on(), 'Bodyweight');
      // The list to choose from follows the switch too, and has its own.
      await page.click('.hero [data-do=library]');
      assert.match(await text(page, '.pick'), /Door frame rows/);
      await page.click('.panel [data-g=barbell]');
      assert.match(await text(page, '.pick'), /Slow Golden Six\s+Fewer reps, and you lower each one/);
      await page.click('.panel [data-g=body]');
      await page.click('.pick button:has(strong:text-is("Push and Pull"))');
      assert.equal(await text(page, '.hero h2'), 'Push and Pull');
      await page.click('[data-g=bell]');
      assert.equal(await text(page, '.hero h2'), 'Thrust and Pull', 'the swap belongs to the day, not to the equipment');
      await page.click('[data-g=body]');
      await page.click('.hero [data-do=start]');
      await page.evaluate(() => { run.pos = 1199.9; });
      await page.clock.runFor(400);
      await page.click('[data-do=f-save]');
      const d = await docs(page);
      assert.equal(d.session[0].w, 's6-body');
      assert.ok(d.entry.length === 6 && d.entry.every(e => !e.kg));
      assert.equal(await page.locator('.gear').count(), 0, 'no switch once the day is done');
      assert.deepEqual(page.errors, []);
    }),

    t.test('barbell: a weight for each part, time to change the plates, and the log keeps every weight', async t => {
      const page = await open(t);
      await page.click('[data-g=barbell]');
      assert.match(await text(page, '.hero'), /The Golden Six\s+Barbell\s+Bench and rack\s+Pull-up bar/);
      assert.deepEqual(await page.locator('.block h3').allInnerTexts(), ['Legs and core', 'Chest and back', 'Shoulders and arms']);
      const kg = load => page.locator(`#view [data-load=${load}]`);
      assert.deepEqual([await kg('squat').inputValue(), await kg('bench').inputValue(), await kg('curl').inputValue()], ['40', '30', '20']);
      await page.click('#view .setting:has([data-load=bench]) [aria-label^=More]');
      assert.deepEqual([await kg('squat').inputValue(), await kg('bench').inputValue(), await kg('curl').inputValue()], ['40', '32.5', '20'], 'only that part changes');
      await kg('squat').fill('0'); await kg('squat').press('Enter');
      assert.equal(await kg('squat').inputValue(), '40', 'a bar without weight is ignored');
      await kg('squat').fill('60'); await kg('squat').press('Enter');
      await page.click('.hero [data-do=start]');
      assert.match(await text(page, '#player'), /Get ready\s+Load the bar: 60 kg[\s\S]*Keep the plates for 32\.5 kg and 20 kg close/);
      await page.clock.runFor(60_000);
      assert.equal(await text(page, '#pLeft'), '20:00 left', 'loading takes as long as it takes');
      assert.deepEqual([await calls(page, 'keepAwake'), await calls(page, 'speak')], [[false], []]);
      await page.click('[data-do=p-play]');
      assert.match((await calls(page, 'speak')).at(-1), /^Get ready/);
      await page.clock.runFor(10_500);
      assert.equal(await page.getAttribute('#player', 'class'), 'warm');
      // The last set of squats, then the plates for the bench press.
      await page.evaluate(() => { run.pos = 180 + 270 - 11; });
      await page.clock.runFor(2_000);
      assert.match(await text(page, '#player'), /Legs and core, round 3 of 3\s+10 barbell squats\s+12 sit-ups\s+\d+\s+60 kg on the bar\. Rest when you are done/);
      assert.equal((await calls(page, 'speak')).at(-1), 'Then change the plates');
      await page.clock.runFor(10_000);
      assert.match(await text(page, '#player'), /Change the plates\s+Load the bar: 32\.5 kg\s+\d+\s+Next\s+10 bench presses, 5 chin-ups/);
      assert.equal((await calls(page, 'speak')).at(-1), 'Change the bar to 32.5 kilos. Next: 10 Bench presses. 5 Chin-ups');
      await page.evaluate(() => { run.pos = 1199.9; });
      await page.clock.runFor(400);
      await page.fill('#f-bench', '27'); await page.dispatchEvent('#f-bench', 'change');
      await page.click('#finish .setting:has([data-load=curl]) [aria-label^=More]');
      assert.equal(await page.inputValue('#f-bench'), '27', 'changing a weight keeps the corrected reps');
      await page.click('[data-do=f-save]');
      const d = await docs(page), of = x => { const e = d.entry.find(e => d.exercise.find(o => o.id === e.ex).lib === x); return [e.n, e.kg]; };
      assert.equal(d.session[0].w, 's1-barbell');
      assert.deepEqual(['bbsquat', 'bench', 'chinup', 'bnpress', 'curl', 'situp'].map(of), [[30, 60], [27, 32.5], [15, undefined], [30, 22.5], [30, 22.5], [36, undefined]]);
      await page.evaluate(() => { commit([kv('bar', { bench: 80 })]); });
      await go(page, 'log');
      await page.click('.card:has-text("Bench presses") [data-n="5"]');
      await page.click('.card:has-text("Bench presses") [data-do=amount]');
      assert.equal(await page.inputValue('#amtKg'), '32.5', 'suggests the weight from last time');
      await page.fill('#amt', '3'); await page.fill('#amtKg', '42.5'); await page.click('.panel .primary');
      assert.deepEqual((await docs(page)).entry.slice(-2).map(e => [e.n, e.kg]), [[5, 32.5], [3, 42.5]]);
      assert.deepEqual(page.errors, []);
    }),

    t.test('exercises that are no longer in a workout stay in the log, with their weight', async t => {
      const page = await open(t);
      await page.evaluate(() => { commit([put('exercise', { id: 'old', name: 'Barbell rows', unit: 'reps', lib: 'bbrow', at: 1 }), put('entry', { id: 'e1', ex: 'old', n: 30, kg: 35, ts: Date.now(), day: todayKey() })]); });
      await go(page, 'log');
      await page.click('.card:has-text("Barbell rows") [data-n="5"]');
      await page.click('.card:has-text("Barbell rows") [data-do=amount]');
      assert.equal(await page.inputValue('#amtKg'), '35');
      await page.fill('#amt', '8'); await page.fill('#amtKg', '40'); await page.click('.panel .primary');
      assert.deepEqual((await docs(page)).entry.map(e => [e.n, e.kg]), [[30, 35], [5, 35], [8, 40]]);
      await go(page, 'progress');
      assert.deepEqual(page.errors, []);
    }),

    t.test('from the alarm the equipment can still be chosen while getting ready', async t => {
      const page = await open(t, { setup: () => { window.mockRoute = 'start'; } });
      await page.clock.runFor(7_000);
      await page.click('#player [data-g=body]');
      assert.deepEqual(await page.evaluate(() => [run.wid, Math.round(run.pos), run.on]), ['s1-body', -10, true], 'the countdown starts again');
      await page.click('#player [data-g=barbell]');
      assert.match(await text(page, '#player'), /Load the bar: 40 kg/);
      await page.click('#player [data-g=bell]');
      await page.clock.runFor(11_000);
      assert.equal(await page.evaluate(() => run.wid), 's1');
      assert.equal(await page.locator('#player .gear').count(), 0, 'gone when the warm-up starts');
      await page.evaluate(() => { dropRun(); render(); });
      assert.equal(await text(page, '.gear [aria-pressed=true]'), 'Kettlebell + bars', 'the last choice stays');
      await page.click('.hero [data-do=start]');
      assert.equal(await page.locator('#player .gear').count(), 0, 'already chosen on the first screen');
      const sun = await open(t, { time: '2027-01-03T10:00:00', setup: () => { window.mockRoute = 'start'; } });
      assert.equal(await sun.evaluate(() => !!db.kv.walk), false, 'a walk does not start before the shoes are on');
      assert.equal(await text(sun, '.hero h2'), 'Backpack Walk');
    }),

    t.test('endurance days: 20 minutes or a walk with one tap', async t => {
      const page = await open(t, { time: '2026-12-29T10:00:00' });
      const week = () => page.locator('.week strong').allInnerTexts(), before = await week();
      await page.click('[data-g=outside]');
      assert.equal(await text(page, '.gear [aria-pressed=true]'), 'Walk or hike');
      assert.deepEqual(await week(), [before[0], 'Backpack Walk', ...before.slice(2)], 'the other days stay');
      await page.click('[data-do=kind]:has-text("Hike")');
      assert.match(await text(page, '.hero'), /Endurance\s+2 h\s+Backpack Hike/);
      await page.reload();
      assert.equal(await text(page, '.hero h2'), 'Backpack Hike');
      await page.click('[data-g=barbell]');
      assert.match(await text(page, '.hero'), /20 min\s+Two-Minute Engine\s+20 kg barbell/, 'an endurance weight is lighter');
      assert.deepEqual(await page.evaluate(() => db.kv.swaps), {}, 'back to the plan');
      const sun = await open(t, { time: '2027-01-03T10:00:00' });
      await sun.click('[data-g=body]');
      assert.match(await text(sun, '.hero'), /Optional, 20 min\s+Squat and March/);
      assert.match(await text(sun, '#view'), /A steady day/);
      await sun.click('[data-g=outside]');
      assert.equal(await text(sun, '.hero h2'), 'Backpack Walk');
    }),

    t.test('a walk: remembers time and backpack, keeps time while the app is closed, sends signals, lands in the log', async t => {
      const page = await open(t, { time: '2027-01-03T10:00:00' });
      const now = () => page.evaluate(() => Date.now()), sent = async () => { const w = (await calls(page, 'setWalk')).at(-1), n = await now(); return [w.half && Math.round((w.half - n) / 60_000), w.end && Math.round((w.end - n) / 60_000), w.length]; };
      await page.click('.setting >> nth=0 >> [aria-label^=More]');
      await page.click('.setting >> nth=1 >> [aria-label^=Less]');
      await page.reload();
      assert.match(await text(page, '.hero'), /Optional, 1 h\s+Backpack Walk\s+7 kg backpack/);
      assert.equal((await calls(page, 'setPlan')).at(-1)['2027-01-03'].mins, 60);
      await page.click('.hero [data-do=start]');
      assert.deepEqual(await sent(), [30, 60, '1 h']);
      assert.match(await text(page, '#wText'), /Turn around at 10:30 .* over at 11:00/);
      assert.equal(await page.locator('.gear').count(), 0);
      await page.clock.runFor(1_000);
      await page.clock.fastForward(19 * 60_000);
      await page.reload(); // Android closed the app
      assert.match(await text(page, '#wTime'), /^19:0\d$/);
      await page.clock.fastForward(15 * 60_000);
      await page.clock.runFor(300);
      assert.match(await text(page, '#wText'), /More than half is done\. Your 1 h are over at 11:00/);
      await page.click('[data-do=walk-pause]');
      assert.deepEqual((await calls(page, 'setWalk')).at(-1), { day: '2027-01-03', half: 0, end: 0, length: '1 h' }, 'no signals during a break');
      await page.clock.fastForward(20 * 60_000);
      await page.clock.runFor(300);
      assert.match(await text(page, '#wTime'), /^34:0\d$/, 'a break does not count');
      await page.click('[data-do=walk-pause]');
      assert.equal((await sent())[1], 26);
      await page.clock.fastForward(30 * 60_000);
      await page.clock.runFor(300);
      assert.match(await text(page, '#wTime'), /^1:04:0\d$/);
      assert.match(await text(page, '#wText'), /You did your 1 h/);
      await page.click('[data-do=walk-end]');
      assert.equal(await page.inputValue('#wMins'), '64');
      await page.fill('#wKm', '5.2'); await page.locator('#wKg').focus();
      await page.evaluate(() => { document.activeElement.blur(); App.resume(); });
      assert.equal(await page.inputValue('#wKm'), '5.2', 'a look at another app does not lose what was typed');
      await page.click('.panel .primary');
      assert.equal((await calls(page, 'setWalk')).at(-1), '');
      const d = await docs(page), lib = e => d.exercise.find(x => x.id === e.ex).lib;
      assert.deepEqual(d.entry.map(e => [lib(e), e.n, e.kg]), [['ruck', 64, 7], ['dist', 5.2, undefined]]);
      assert.deepEqual([d.session[0].w, d.session[0].secs, d.session[0].day], ['o1', 3840, '2027-01-03']);
      assert.match(await text(page, '.hero'), /Done for today\s+Backpack Walk\s+1 h 4 min, 5\.2 km, 7 kg backpack/);
      await go(page, 'progress');
      assert.match(await text(page, '#view'), /Distance on foot/);
      assert.deepEqual(await page.locator('.key b').allInnerTexts(), ['0', '1', '0'], 'counts as endurance');
      assert.deepEqual(page.errors, []);
    }),

    t.test('a walk in progress is safe: nothing else starts, deleting can be undone, midnight does not matter', async t => {
      const page = await open(t, { time: '2027-01-03T23:30:00', setup: () => { window.mockStatus = { notif: false }; } });
      await page.click('.hero [data-do=start]');
      assert.deepEqual(await calls(page, 'fix'), ['notif'], 'asks for the permission to send signals');
      assert.match(await text(page, '.warn'), /no signal to turn around/);
      await page.evaluate(() => { startWorkout('s1'); });
      assert.match(await text(page, '#toast'), /Finish your walk first/);
      assert.equal(await page.isVisible('#player'), false);
      await page.click('[data-do=walk-end]');
      await page.click('[data-do=walk-drop]');
      assert.equal(await page.locator('#wTime').count(), 0);
      await page.click('#toast button');
      await page.clock.fastForward(60 * 60_000);
      await page.reload();
      assert.match(await text(page, '#wTime'), /^1:00:0\d$/);
      await page.click('[data-do=walk-end]');
      await page.fill('#wMins', '45'); await page.fill('#wKg', '');
      await page.click('.panel .primary');
      const d = await docs(page);
      assert.deepEqual([d.session[0].day, d.session[0].secs, d.entry.length, d.entry[0].day, d.entry[0].kg], ['2027-01-03', 2700, 1, '2027-01-03', undefined]);
      await page.evaluate(() => { startWorkout('s1'); setRunning(false); $('#player').hidden = true; run = null; startWorkout('o2'); });
      assert.deepEqual(await page.evaluate(() => [db.kv.walk.w, db.kv.active]), ['o2', undefined], 'a workout that never got going makes way');
      assert.deepEqual(await calls(page, 'fix'), [], 'asks only once');
      assert.equal((await calls(page, 'setWalk')).at(-1).length, '1 h 30 min');
    }),

    t.test('a side plank says when to change sides', async t => {
      const page = await open(t);
      await page.evaluate(() => { startWorkout('s2-body'); const n = run.list.findIndex(s => s.items && s.items[0].x === 'sideplank'); run.pos = stepStart(n) + 13; run.idx = n; announce(); });
      await page.clock.runFor(1_000);
      assert.match((await calls(page, 'speak')).at(-1), /^Side plank, 30 seconds/);
      await page.clock.runFor(1_500);
      assert.equal((await calls(page, 'speak')).at(-1), 'Switch sides');
    }),

    t.test('log: quick add, undo, own amount with weight, new exercise, delete with undo', async t => {
      const page = await open(t);
      await go(page, 'log');
      await page.click('.card:has-text("Pull-ups") [data-n="5"]');
      await page.click('.card:has-text("Pull-ups") [data-n="5"]');
      await page.click('#toast button');
      assert.equal(await text(page, '.card:has-text("Pull-ups") .count b'), '5');
      await page.click('.card:has-text("Kettlebell swings") [data-do=amount]');
      await page.fill('#amt', '33'); await page.selectOption('#amtKg', '24');
      await page.click('.panel .primary');
      await page.click('[data-do=add]');
      await page.fill('#exName', '<img src=x onerror=boom()>');
      await page.click('.panel .primary');
      assert.equal(await page.locator('#view img').count(), 0);
      assert.match(await text(page, '#view'), /<img src=x/);
      await page.click('[data-do=add]'); await page.fill('#exName', 'pull ups'); await page.click('.panel .primary');
      assert.match(await text(page, '#toast'), /already in your list/);
      await page.click('.panel [data-do=close]');
      await go(page, 'progress');
      assert.match(await text(page, '#view'), /33 · 24 kg/);
      await page.click('[data-do=remove] >> nth=0');
      assert.equal((await docs(page)).entry.length, 1);
      await page.click('#toast button');
      assert.equal((await docs(page)).entry.length, 2);
      assert.deepEqual(page.errors, []);
    }),

    t.test('removing an exercise keeps its history, and a workout brings it back', async t => {
      const page = await open(t);
      await go(page, 'log');
      await page.click('.card:has-text("Pull-ups") [data-n="10"]');
      await page.click('.ex-name:has-text("Pull-ups")');
      await page.click('[data-do=hide]');
      assert.equal(await page.locator('.ex-name:has-text("Pull-ups")').count(), 0);
      await go(page, 'progress');
      assert.match(await text(page, '#view'), /Pull-ups/);
      await page.evaluate(() => { startWorkout('s1'); run.pos = 1199.9; });
      await page.clock.runFor(400);
      await page.click('[data-do=f-save]');
      await go(page, 'log');
      assert.equal(await text(page, '.card:has-text("Pull-ups") .count b'), '30');
      assert.equal((await docs(page)).exercise.filter(e => e.lib === 'pullup').length, 1);
    }),

    t.test('old web log: imported once, merged by name', async t => {
      const page = await open(t);
      const old = JSON.stringify({ exercises: [{ id: 'a', name: 'Push-ups', unit: 'reps' }, { id: 'b', name: 'Burpees', unit: 'reps' }],
        logs: [{ id: '1', exId: 'a', count: 12, ts: Date.parse('2026-11-20T18:00:00') }, { id: '2', exId: 'b', count: 9, ts: Date.parse('2026-11-21T18:00:00') }, { id: '3', exId: 'gone', count: 9, ts: 5 }] });
      for (const [t1, msg] of [['hello', /not a Rep Counter backup/], [old, /2 entries added/], [old, /Nothing new/]]) {
        await go(page, 'alarm');
        await page.click('[data-do=import]'); await page.fill('#old', t1); await page.click('.panel .primary');
        assert.match(await text(page, '#toast'), msg);
        if (await page.isVisible('.panel')) await page.click('.panel [data-do=close]');
      }
      const d = await docs(page);
      assert.equal(d.exercise.filter(e => /push/i.test(e.name)).length, 1);
      assert.deepEqual(d.entry.map(e => e.day), ['2026-11-20', '2026-11-21']);
      await go(page, 'progress');
      assert.match(await text(page, '#view'), /Burpees/);
    }),

    t.test('a failed save is reported and never shown as saved', async t => {
      const page = await open(t);
      await go(page, 'log');
      await page.evaluate(() => { window.failWrites = true; });
      await page.click('.card:has-text("Dips") [data-n="5"]');
      assert.match(await text(page, '#toast'), /Not saved: disk full/);
      assert.equal(await text(page, '.card:has-text("Dips") .count b'), '0');
    }),

    t.test('back button', async t => {
      const page = await open(t);
      const back = () => page.evaluate(() => App.back());
      await go(page, 'progress');
      assert.equal((await calls(page, 'canGoBack')).at(-1), true);
      await page.click('.list button.line >> nth=0');
      await back(); assert.equal(await page.isVisible('.panel'), false);
      await back(); assert.equal(await text(page, 'h1'), 'Monday');
      assert.equal((await calls(page, 'canGoBack')).at(-1), false, 'Android may close the app now');
      await page.click('[data-do=start]');
      await back(); assert.match(await text(page, '.panel'), /Stop this workout/);
      await back(); assert.equal(await page.evaluate(() => run.on), true, 'second back keeps going');
    }),

    t.test('the weekend is optional until its alarm is switched on', async t => {
      const page = await open(t, { time: '2027-01-03T10:00:00' }); // a Sunday
      const tags = () => page.locator('.week .tag').allInnerTexts();
      assert.match(await text(page, '.hero'), /Endurance\s+Optional, 45 min/);
      assert.match(await text(page, '#view'), /slow enough to talk/);
      assert.deepEqual(await tags(), ['Today'], 'days before the first start are not missed');
      await page.evaluate(() => { commit(db.exercise.map(e => put('exercise', { ...e, at: e.at - 30 * 864e5 }))); render(); });
      assert.deepEqual(await tags(), ['Missed', 'Missed', 'Missed', 'Missed', 'Missed', 'Today'], 'an optional Saturday is not missed');
      assert.match(await text(page, '.top'), /0 of 5 this week/);
      assert.match(await text(page, '#view'), /Days without an alarm are optional/);
      await go(page, 'alarm');
      assert.match(await text(page, '#view'), /Your training days: 2 strength, 2 endurance, 1 stretching/);
      await page.click('#d5'); await page.click('#d6');
      assert.match(await text(page, '#view'), /Your training days: 2 strength, 3 endurance, 2 stretching/);
      await go(page, 'today');
      assert.deepEqual(await tags(), ['Missed', 'Missed', 'Missed', 'Missed', 'Missed', 'Missed', 'Today']);
      assert.doesNotMatch(await text(page, '#view'), /optional/i, 'nothing is optional any more');
      assert.match(await text(page, '.top'), /0 of 7 this week/);
      await page.click('[data-do=library]');
      assert.equal(await page.locator('.pick button').count(), 23, '21 workouts and 3 walks, without the one being swapped');
    }),

    t.test('a free weekend does not break the streak, a missed training day does', async t => {
      const page = await open(t, { time: '2027-01-04T10:00:00' });
      const streaks = await page.evaluate(() => {
        const on = days => { commit(db.session.map(s => del('session', s.id))); commit(days.map(day => put('session', { id: day + ':x', w: 's1', name: 'x', day, ts: 1, secs: 1200, lvl: 1 }))); return streak(); };
        const week = ['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01'];
        const out = [on(week), on([...week, '2027-01-02']), on(week.filter(d => d !== '2026-12-30'))];
        saveAlarms({ on: false, days: alarms().days.map(d => ({ ...d, on: true })) });
        return [...out, on(week)];
      });
      assert.deepEqual(streaks, [5, 6, 2, 0]);
    }),

    t.test('stretching: explained once, quiet while holding, nothing to count', async t => {
      const page = await open(t, { time: '2026-12-29T10:00:00' });
      await page.evaluate(() => { window.beeps = []; window.beep = hz => beeps.push(hz); startWorkout('f2'); });
      await page.clock.runFor(10_000 + 180_000 + 1_000);
      assert.equal(await page.getAttribute('#player', 'class'), 'place');
      assert.match(await text(page, '#player'), /Get into position\s+Thigh stretch, left/);
      assert.match(await text(page, '#player'), /Next: Thigh stretch, right/);
      assert.match((await calls(page, 'speak')).at(-1), /^Thigh stretch, left\. Stand and hold a dip bar\. Pull your left heel/);
      await page.evaluate(() => { beeps.length = 0; });
      await page.clock.runFor(15_000);
      assert.equal(await page.getAttribute('#player', 'class'), 'hold');
      assert.equal((await calls(page, 'speak')).at(-1), 'Hold');
      await page.clock.runFor(60_000);
      assert.equal((await calls(page, 'speak')).at(-1), 'Thigh stretch, right', 'no second explanation');
      assert.deepEqual(await page.evaluate(() => beeps), [520, 520], 'one soft tone per change, no countdown');
      await page.evaluate(() => { run.pos = 1199.9; });
      await page.clock.runFor(400);
      assert.match(await text(page, '#finish'), /Nothing to count here/);
      await page.click('[data-do=f-save]');
      const d = await docs(page);
      assert.deepEqual([d.session.length, d.session[0].w, (d.entry || []).length], [1, 'f2', 0]);
      assert.match(await text(page, '.hero'), /Done for today/);
      assert.match(await text(page, '.hero'), /Tomorrow: stretching/);
      assert.deepEqual(page.errors, []);
    }),

    t.test('a hang that is shorter than its minute ends with a signal', async t => {
      const page = await open(t);
      const at = (id, x, sec) => page.evaluate(([id, x, sec]) => {
        if (run) dropRun();
        startWorkout(id); run.lvl = 1;
        const n = run.list.findIndex(s => s.items && s.items.length === 1 && s.items[0].x === x);
        run.pos = stepStart(n) + sec; run.idx = n; announce();
      }, [id, x, sec]);
      await at('f1', 'hang', 28);
      await page.clock.runFor(1_500);
      assert.equal((await calls(page, 'speak')).at(-1), 'Go');
      await page.clock.runFor(1_000);
      assert.equal((await calls(page, 'speak')).at(-1), 'Rest', 'after 30 of 60 seconds');
      await at('e3', 'carry', 0);
      assert.match((await calls(page, 'speak')).at(-1), /^Suitcase carry, 45 seconds\. Then march$/);
      await page.clock.runFor(45_500);
      assert.equal((await calls(page, 'speak')).at(-1), 'March');
    }),

    t.test('long intervals announce the next exercise and the rest in time', async t => {
      const page = await open(t);
      await page.evaluate(() => { startWorkout('e1'); run.pos = 180.1; });
      await page.clock.runFor(26_000);
      assert.equal((await calls(page, 'speak')).at(-1), 'Next: Mountain climbers, 25 seconds');
      await page.evaluate(() => { run.pos = 180 + 90.1; });
      await page.clock.runFor(26_000);
      assert.equal((await calls(page, 'speak')).at(-1), 'Then rest');
      await page.clock.runFor(6_000);
      assert.match((await calls(page, 'speak')).at(-1), /^Rest\. Next: 12 Kettlebell swings/);
      await page.evaluate(() => { dropRun(); startWorkout('e3'); run.pos = 180.1; });
      await page.clock.runFor(400);
      assert.match(await text(page, '#player'), /Then march on the spot/);
    }),

    t.test('explanations open from the plan, for exercises and for stretches', async t => {
      const page = await open(t, { time: '2026-12-30T10:00:00' });
      assert.match(await text(page, '.hero'), /Stretching/);
      assert.equal(await page.locator('.card .seg').count(), 0, 'stretching has no levels');
      await page.evaluate(() => openSheet('peek', { w: 's2' }));
      assert.match(await text(page, '.panel .chips'), /Pull-up bar\s+Dip bars/, 'the warm-up needs the pull-up bar');
      await page.click('.panel [data-do=close]');
      await page.click('.moves button:has-text("Hip flexor stretch")');
      assert.match(await text(page, '.panel'), /Kneel on your left knee with your right foot in front.*Then the other side\..*Too hard\?/s);
      await page.click('.panel [data-do=close]');
      await page.click('.moves button:has-text("Dead hang")');
      assert.match(await text(page, '.panel'), /Hang from the bar/);
    }),

    t.test('progress shows the balance of the three types, week by week', async t => {
      const page = await open(t);
      await page.evaluate(() => commit([['s1', '2026-12-28'], ['s1', '2026-12-21'], ['e1', '2026-12-22'], ['e2', '2026-12-25'], ['f1', '2026-12-23'], ['wed1', '2026-12-26']]
        .map(([w, day], n) => put('session', { id: `${day}:${n}`, w, name: w, day, ts: n, secs: 1200, lvl: 1 }))));
      await go(page, 'progress');
      const key = () => page.locator('.key b').allInnerTexts();
      assert.deepEqual(await key(), ['1', '0', '0']);
      await page.click('.weeks button >> nth=6');
      assert.deepEqual(await key(), ['1', '3', '1'], 'an old engine workout counts as endurance');
      assert.match(await text(page, '#view'), /Week of 21 December/);
      assert.equal(await page.getAttribute('.weeks button >> nth=6', 'aria-label'), 'Week of 21 December: 1 strength, 3 endurance, 1 stretching');
    }),

    t.test('update from version 2.0: old log, old swap and an open old workout', async t => {
      const page = await open(t, { time: '2026-12-29T10:00:00', setup: () => {
        if (localStorage.docs) return;
        const docs = {
          'exercise/a': { id: 'a', name: 'Pull-ups', unit: 'reps', lib: 'pullup', at: 1 },
          'session/2026-12-28:x': { id: '2026-12-28:x', w: 'mon1', name: 'Pull and Swing', day: '2026-12-28', ts: Date.parse('2026-12-28T18:00:00'), secs: 1200, lvl: 1 },
          'entry/e': { id: 'e', ex: 'a', n: 20, ts: Date.parse('2026-12-28T18:00:00'), day: '2026-12-28', ses: '2026-12-28:x' },
          'kv/swaps': { id: 'swaps', v: { '2026-12-29': 'thu1' } },
          'kv/active': { id: 'active', v: { wid: 'wed2', lvl: 1, day: '2026-12-28', pos: 500, act: 480, rounds: {}, skipped: {}, on: false, at: Date.parse('2026-12-28T20:00:00') } },
        };
        localStorage.setItem('docs', JSON.stringify(docs));
      } });
      assert.deepEqual(page.errors, []);
      assert.match(await text(page, '.hero'), /Endurance/, 'Tuesday follows the new plan');
      assert.match(await text(page, '.week li'), /Pull and Swing\s+Strength\s+Done/);
      const d = await docs(page);
      assert.equal((d.kv || []).find(k => k.id === 'active'), undefined);
      assert.deepEqual(d.session.map(s => [s.name, s.secs]).sort(), [['Pull and Swing', 1200], ['Workout', 480]], 'the trained minutes are kept');
      await go(page, 'progress');
      assert.match(await text(page, '#view'), /Pull and Swing, 20 min/);
      assert.deepEqual(page.errors, []);
    }),
  ]);
});
