// Drives the real screens in Chromium with a stand-in for the Android side (native-mock.js).
// Run with: node --test workout-tracker/tests/*.test.js   (needs Playwright)
const test = require('node:test');
const assert = require('node:assert');
const { open, text, docs, calls, go } = require('./browser.js');

test('screens', { concurrency: 6 }, async t => {
  await Promise.all([
    t.test('first start: a workout for today, five different ones this week, nothing rings yet', async t => {
      const page = await open(t);
      assert.equal(await text(page, 'h1'), 'Monday');
      const week = await page.locator('.week strong').allInnerTexts();
      assert.equal(new Set(week).size, 5);
      assert.equal(await text(page, '.hero h2'), week[0]);
      assert.equal((await calls(page, 'setAlarms')).at(-1).on, false);
      const plan = (await calls(page, 'setPlan')).at(-1);
      assert.equal(plan['2026-12-28'].name, week[0]);
      assert.equal(plan['2027-01-02'], undefined, 'no workout on Saturday');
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
      await page.clock.runFor(50_000);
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
      await page.evaluate(() => startWorkout('mon1'));
      await page.clock.runFor(10_000 + 180_000 + 125_000);
      await page.click('[data-do=p-exit]');
      await page.click('.panel [data-do=wrap-up]');
      assert.equal(await text(page, '#finish h1'), 'Stopped early');
      assert.equal(await page.inputValue('#f-pullup'), '4');
      assert.equal(await page.inputValue('#f-swing'), '15');
      assert.equal(await page.inputValue('#f-row'), '0');
      await page.click('[data-do=f-save]');
      const d = await docs(page);
      assert.deepEqual(d.entry.map(e => [e.n, e.kg]), [[4, undefined], [15, 16]], 'zero is not logged, the bell weight is');
    }),

    t.test('skipping at once does not count, moving on after the reps does', async t => {
      const page = await open(t);
      await page.evaluate(() => startWorkout('mon1'));
      await page.click('[data-do=p-next]');
      for (let n = 0; n < 6; n++) await page.click('[data-do=p-next]');
      await page.clock.runFor(20_000); await page.click('[data-do=p-next]'); // pull-ups done in 20 s
      await page.clock.runFor(2_000); await page.click('[data-do=p-next]'); // swings skipped
      assert.deepEqual(await page.evaluate(() => P.totals(run.list, i => i < run.idx && !run.skipped[i], {})), { pullup: 4 });
      await page.click('[data-do=p-prev]');
      assert.match(await text(page, '#player'), /15 kettlebell swings/);
      await page.clock.runFor(61_000);
      assert.deepEqual(await page.evaluate(() => P.totals(run.list, i => i < run.idx && !run.skipped[i], {})), { pullup: 4, swing: 15 });
    }),

    t.test('rounds are counted and can be corrected at the end', async t => {
      const page = await open(t, { time: '2027-01-01T10:00:00' });
      await page.evaluate(() => { startWorkout('fri1'); run.pos = 200; });
      await page.clock.runFor(300);
      for (let n = 0; n < 3; n++) await page.click('.p-round');
      await page.evaluate(() => { run.pos = 1199.9; });
      await page.clock.runFor(400);
      assert.equal(await page.inputValue('#f-swing'), '45');
      await page.click('[data-do=f-round][data-n="1"]');
      assert.equal(await page.inputValue('#f-swing'), '60');
      assert.equal(await page.inputValue('#f-pullup'), '12');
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
      await page.evaluate(() => { saveAlarms({ ...alarms(), days: alarms().days.map(d => ({ ...d, t: '20:00' })) }); startWorkout('mon1'); run.pos = 1199.9; });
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
      assert.match(await text(sat, '.panel h2'), /Pick a workout/);
    }),

    t.test('swap: pick another workout, week stays different, choice survives', async t => {
      const page = await open(t);
      const before = await page.locator('.week strong').allInnerTexts();
      await page.click('.hero [data-do=library]');
      await page.click(`.pick button:has(strong:text-is("${before[3]}"))`);
      const after = await page.locator('.week strong').allInnerTexts();
      assert.deepEqual(after, [before[3], before[1], before[2], before[0], before[4]]);
      assert.equal((await calls(page, 'setPlan')).at(-1)['2026-12-31'].name, before[0], 'the alarm text follows');
      await page.reload();
      assert.deepEqual(await page.locator('.week strong').allInnerTexts(), after);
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
      await page.evaluate(() => { startWorkout('mon1'); run.pos = 1199.9; });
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

    t.test('weekend shows a rest day and next week', async t => {
      const page = await open(t, { time: '2027-01-02T10:00:00' });
      assert.match(await text(page, '.hero'), /Rest day/);
      assert.match(await text(page, '#view'), /Next week/);
      await page.click('[data-do=library]');
      assert.equal(await page.locator('.pick button').count(), 15);
      await page.click('.pick button >> nth=2'); await page.click('.panel [data-do=start]');
      assert.equal(await page.isVisible('#player'), true);
    }),
  ]);
});
