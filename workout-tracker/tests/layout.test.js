// Closed Fold, open Fold (both ways round), a small phone and a phone on its side.
const test = require('node:test');
const assert = require('node:assert');
const { open, go } = require('./browser.js');

const SIZES = [[360, 780], [411, 960], [750, 832], [832, 750], [960, 411]];
test('layout', { concurrency: 5 }, async t => {
  await Promise.all(SIZES.map(([width, height]) =>
    t.test(`nothing is cut off at ${width} x ${height}, also with large text`, async t => {
      for (const zoom of [1, 1.3]) {
        const page = await open(t, { viewport: { width, height }, dark: zoom > 1 });
        if (zoom > 1) await page.addStyleTag({ content: `html{font-size:${16 * zoom}px} body{font-size:${16 * zoom}px}` });
        await page.evaluate(() => { document.fonts.ready; App.insets(30, 0, 24, 0); saveAlarms({ ...alarms(), on: true });
          for (const w of ['s1', 's5', 's4-barbell', 's2-body']) { startWorkout(w); run.on = true; run.pos = 1200; tick(); fin.sums = Object.fromEntries(P.exercisesIn(fin.w).map(x => [x, 1234])); saveFinish(); } });
        const wide = () => page.evaluate(() => {
          const out = [];
          for (const el of document.querySelectorAll('body *')) {
            const r = el.getBoundingClientRect();
            if (r.width && (r.right > innerWidth + 1 || r.left < -1)) out.push(`${el.tagName}.${el.className?.baseVal ?? el.className} ${Math.round(r.right)}`);
          }
          return out.slice(0, 5);
        });
        for (const tab of ['today', 'log', 'progress', 'alarm']) { await go(page, tab); assert.deepEqual(await wide(), [], `${tab} x${zoom}`); }
        // Labels that touch or leave their button, and everything on the cards that depends on the equipment.
        const tight = () => page.evaluate(() => [...document.querySelectorAll('.seg button, .btn')].filter(b => b.scrollWidth > b.clientWidth + 1).map(b => b.innerText));
        for (const [day, g] of [['2026-12-28', 'barbell'], ['2026-12-29', 'body'], ['2027-01-03', 'bell']]) {
          await page.evaluate(([day, g]) => { commit([kv('gear', g)]); ui.tab = 'today'; ui.sheet = null; render();
            const d = P.fromKey(day), w = planOn(d); $('#view').innerHTML = gearSwitch(w) + `<div class="cols"><div class="stack">${workoutCard(w, d)}</div><div class="stack"></div></div>`; }, [day, g]);
          assert.deepEqual([await wide(), await tight()], [[], []], `${g} card x${zoom}`);
        }
        await page.evaluate(() => { startWorkout('s1-barbell'); run.on = true; run.pos = 1200; tick(); });
        assert.deepEqual([await wide(), await tight()], [[], []], `finish with three weights x${zoom}`);
        await page.evaluate(() => { dropRun(); startWorkout('o3'); });
        assert.deepEqual([await wide(), await tight()], [[], []], `walking x${zoom}`);
        await page.click('[data-do=walk-end]');
        assert.deepEqual([await wide(), await tight()], [[], []], `end of a walk x${zoom}`);
        await page.evaluate(() => { ui.sheet = null; commit([kv('walk')]); render(); });
        await page.evaluate(() => { ui.sheet = null; ui.tab = 'today'; render(); openSheet('exercise', { id: db.exercise.find(e => e.lib === 'swing').id }); });
        assert.deepEqual(await wide(), [], `exercise x${zoom}`);
        for (const sheet of [['peek', { w: 'f1' }], ['peek', { w: 's5' }], ['peek', { w: 'e2-barbell' }], ['peek', { w: 's5-barbell' }], ['peek', { w: 'o3', day: '2026-12-29' }], ['library', { day: '2026-12-29' }], ['how', { m: 'twist' }]]) {
          await page.evaluate(([name, args]) => openSheet(name, args), sheet);
          assert.deepEqual(await wide(), [], `${sheet[0]} ${JSON.stringify(sheet[1])} x${zoom}`);
        }
        // Every step of every workout must fit between the top bar and the buttons.
        const bad = await page.evaluate(() => {
          const out = [];
          for (const w of P.WORKOUTS) {
            dropRun(); startWorkout(w.id, true); run.on = true; run.lvl = 2; run.list = P.steps(w, 2);
            const seen = new Set();
            // The first screen: getting ready, with the equipment still open.
            for (const on of [true, false]) { run.on = on; renderPlayer(); const m = document.querySelector('.p-main'), g = document.querySelector('#player .gear');
              if (m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1 || [...g.querySelectorAll('button')].some(b => b.scrollWidth > b.clientWidth + 1)) out.push(`${w.id} get ready`); }
            run.on = true;
            run.list.forEach((s, i) => {
              const key = JSON.stringify([s.kind, s.items, s.move, s.side]); if (seen.has(key)) return; seen.add(key);
              run.idx = i; run.pos = stepStart(i); renderPlayer();
              const m = document.querySelector('.p-main');
              if (m.scrollHeight > m.clientHeight + 1 || m.scrollWidth > m.clientWidth + 1) out.push(`${w.id} step ${i}: ${m.scrollHeight}>${m.clientHeight} ${m.scrollWidth}>${m.clientWidth}`);
            });
          }
          dropRun();
          return out;
        });
        assert.deepEqual(bad, [], `player x${zoom}`);
        assert.deepEqual(page.errors, []);
      }
    })));
});
