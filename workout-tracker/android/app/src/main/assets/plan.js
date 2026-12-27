/* Exercise library, the 15 workouts and the weekday rotation.
   No UI code in here, so plain Node can test it (tests/plan.test.js). */
(function (root) {
  'use strict';

  // unit: what the log counts.
  // side: the numbers in a workout are per side; the log counts both sides together.
  // kb:   uses the kettlebell, so the log also stores its weight.
  // gear: needs the pull-up bar ('bar') or the dip bars ('dip').
  const EXERCISES = {
    swing: { name: 'Kettlebell swings', unit: 'reps', kb: true,
      cue: 'Push your hips back, then snap them forward. The bell floats up to chest height, your arms only guide it.',
      easy: 'Do kettlebell deadlifts instead.' },
    deadlift: { name: 'Kettlebell deadlifts', unit: 'reps', kb: true,
      cue: 'Bell between your feet, back flat. Push the floor away and stand tall.',
      easy: 'Put the bell on a step so you reach down less.' },
    goblet: { name: 'Goblet squats', unit: 'reps', kb: true,
      cue: 'Hold the bell at your chest. Sit down between your knees, heels on the floor.',
      easy: 'Squat to a chair, or without the bell.' },
    lunge: { name: 'Goblet reverse lunges', unit: 'reps', kb: true, side: true,
      cue: 'Step back, lower your knee to just above the floor, push up through the front heel.',
      easy: 'Leave the bell on the floor.' },
    thruster: { name: 'Goblet thrusters', unit: 'reps', kb: true,
      cue: 'Goblet squat, then drive up and press the bell overhead in one move.',
      easy: 'Pause at the top of the squat before you press.' },
    row: { name: 'Kettlebell rows', unit: 'reps', kb: true, side: true,
      cue: 'Lean forward with a flat back. Pull the bell to your hip and pause for a moment.',
      easy: 'Rest your free hand on a chair or a dip bar.' },
    press: { name: 'Kettlebell presses', unit: 'reps', kb: true, side: true,
      cue: 'Squeeze your glutes, press straight up, lower slowly.',
      easy: 'Press the bell with both hands.' },
    cleanpress: { name: 'Clean and press', unit: 'reps', kb: true, side: true,
      cue: 'Bring the bell up close to your body, catch it softly at your shoulder, then press.',
      easy: 'Clean the bell and leave out the press.' },
    carry: { name: 'Suitcase carry', unit: 'sec', kb: true,
      cue: 'Walk tall with the bell in one hand and switch hands halfway. No room? March on the spot.',
      easy: 'Put the bell down between hands.' },
    pullup: { name: 'Pull-ups', unit: 'reps', gear: 'bar',
      cue: 'Start from a full hang, pull your chest to the bar, lower with control.',
      easy: 'Jump up, then take 3 to 5 seconds to lower yourself.' },
    chinup: { name: 'Chin-ups', unit: 'reps', gear: 'bar',
      cue: 'Palms facing you. Pull your chest to the bar, lower with control.',
      easy: 'Jump up, then take 3 to 5 seconds to lower yourself.' },
    kneeraise: { name: 'Hanging knee raises', unit: 'reps', gear: 'bar',
      cue: 'Hang still, lift your knees above your hips, lower without swinging.',
      easy: 'Lie on your back and pull your knees in.' },
    hang: { name: 'Dead hang', unit: 'sec', gear: 'bar',
      cue: 'Hang with straight arms and breathe. Grip the bar hard.',
      easy: 'Keep your toes on the floor.' },
    dip: { name: 'Dips', unit: 'reps', gear: 'dip',
      cue: 'Shoulders down. Lower until your elbows reach 90 degrees, then press up.',
      easy: 'Keep your feet on the floor and help with your legs.' },
    tuck: { name: 'Tuck hold', unit: 'sec', gear: 'dip',
      cue: 'Straight arms on the dip bars, knees up at hip height. Straighten your legs if that is easy.',
      easy: 'Lift one knee at a time.' },
    pushup: { name: 'Push-ups', unit: 'reps',
      cue: 'Body in one straight line, chest close to the floor.',
      easy: 'Put your hands on a chair or a bench.' },
    plank: { name: 'Plank', unit: 'sec',
      cue: 'Elbows under your shoulders. Squeeze your stomach and glutes.',
      easy: 'Drop your knees to the floor.' },
  };

  // Warm-up and cool-down moves. These are guided but not written to the log.
  const MOVES = {
    march: ['March on the spot', 'Knees high, swing your arms.'],
    arms: ['Arm circles', 'Big circles forwards, then backwards.'],
    hinge: ['Hip hinges', 'Hands on your hips, soft knees. Push your hips back with a flat back.'],
    squat: ['Slow squats', 'No weight. Sit down slowly with your heels on the floor.'],
    halo: ['Halos', 'Circle the bell slowly around your head. Change direction halfway.'],
    scap: ['Shoulder blade pulls', 'Hang with straight arms. Pull your shoulder blades down, then relax.'],
    light: ['Easy deadlifts', 'Bell between your feet, flat back, stand tall. No rush.'],
    inch: ['Inchworms', 'Walk your hands out to a push-up position and back again.'],
    reach: ['Lunge and reach', 'Long step forward, reach up with both arms. Switch legs each time.'],
    support: ['Support hold', 'Straight arms on the dip bars, shoulders away from your ears. Rest when you need to.'],
    epush: ['Easy push-ups', 'Hands on a chair or a bench.'],
    rhang: ['Relaxed hang', 'Hang from the bar and breathe out slowly. Toes on the floor is fine.'],
    fold: ['Forward fold', 'Soft knees. Let your head and arms hang.'],
    hipl: ['Hip stretch, left', 'Left knee on the floor, push your hips forward.'],
    hipr: ['Hip stretch, right', 'Right knee on the floor, push your hips forward.'],
    chest: ['Chest stretch', 'Hold a door frame and turn away from it. Switch sides halfway.'],
    quadl: ['Thigh stretch, left', 'Stand tall and pull your left heel up behind you.'],
    quadr: ['Thigh stretch, right', 'Stand tall and pull your right heel up behind you.'],
    child: ["Child's pose", 'Knees wide, hips back, arms long.'],
    latl: ['Side stretch, left', 'Hold a door frame with your left hand and lean away.'],
    latr: ['Side stretch, right', 'Hold a door frame with your right hand and lean away.'],
  };

  // Each weekday has a focus, so the same muscles are not hit hard two days in a row.
  const FOCUS = {
    pull: { name: 'Back and hips',
      warm: ['march', 'arms', 'hinge', 'halo', 'scap', 'light'], cool: ['rhang', 'fold', 'hipl', 'hipr'] },
    push: { name: 'Chest, shoulders and legs',
      warm: ['march', 'arms', 'squat', 'halo', 'epush', 'reach'], cool: ['chest', 'quadl', 'quadr', 'child'] },
    engine: { name: 'Cardio and core',
      warm: ['march', 'hinge', 'squat', 'halo', 'inch', 'light'], cool: ['fold', 'hipl', 'hipr', 'child'] },
    upper: { name: 'Pull-ups and dips',
      warm: ['march', 'arms', 'halo', 'scap', 'support', 'epush'], cool: ['rhang', 'chest', 'latl', 'latr'] },
    full: { name: 'Full body',
      warm: ['march', 'hinge', 'squat', 'halo', 'scap', 'inch'], cool: ['rhang', 'hipl', 'hipr', 'child'] },
  };
  const WARM_SECS = 30;
  const COOL_SECS = 30;

  // i(exercise, easy, medium, hard)
  const i = (x, e, m, h) => ({ x, n: [e, m, h] });
  // A new station starts every `secs`; rest is whatever is left of that time.
  const every = (secs, rounds, stations, labels) => ({ type: 'every', secs, rounds, stations, labels });
  // Work for `work` seconds, rest for `rest`, move to the next station.
  const onoff = (work, rest, rounds, stations) => ({ type: 'onoff', work, rest, rounds, stations });
  // As many rounds as possible in `mins` minutes.
  const amrap = (mins, items) => ({ type: 'amrap', secs: mins * 60, items });
  const rest = secs => ({ type: 'rest', secs });
  const w = (id, focus, name, main) => ({ id, focus, name, main });

  // Three weeks of Monday to Friday. Every main part is exactly 15 minutes:
  // 3 min warm-up + 15 min main + 2 min cool-down = 20 min.
  const WEEKS = [
    [
      w('mon1', 'pull', 'Pull and Swing', [
        every(60, 5, [[i('pullup', 2, 4, 6)], [i('swing', 12, 15, 20)], [i('row', 6, 8, 10)]])]),
      w('tue1', 'push', 'Dip and Squat', [
        onoff(40, 20, 5, [[i('dip', 5, 8, 12)], [i('goblet', 8, 12, 14)], [i('pushup', 6, 10, 15)]])]),
      w('wed1', 'engine', 'Swing Engine', [
        onoff(30, 15, 5, [[i('swing', 12, 15, 18)], [i('kneeraise', 6, 8, 12)], [i('carry', 30, 30, 30)], [i('plank', 20, 30, 30)]])]),
      w('thu1', 'upper', 'Ten Rounds Up', [
        every(90, 10, [[i('pullup', 2, 3, 5), i('dip', 4, 6, 10)]])]),
      w('fri1', 'full', 'Friday Fifteen', [
        amrap(15, [i('pullup', 2, 3, 5), i('dip', 4, 6, 10), i('goblet', 6, 10, 12), i('swing', 10, 15, 20)])]),
    ],
    [
      w('mon2', 'pull', 'Chin-Up Builder', [
        every(120, 4, [[i('chinup', 2, 4, 6), i('row', 6, 8, 10)]]),
        every(60, 7, [[i('swing', 12, 15, 20)]])]),
      w('tue2', 'push', 'Press and Lunge', [
        every(60, 3, [[i('press', 4, 6, 8)], [i('goblet', 8, 12, 15)], [i('dip', 5, 8, 12)]]),
        onoff(40, 20, 3, [[i('lunge', 4, 6, 7)], [i('pushup', 6, 10, 15)]])]),
      w('wed2', 'engine', 'Tabata Trio', [
        onoff(20, 10, 8, [[i('swing', 8, 10, 12)]]), rest(60),
        onoff(20, 10, 4, [[i('kneeraise', 5, 7, 10)], [i('plank', 20, 20, 20)]]), rest(60),
        onoff(20, 10, 8, [[i('goblet', 4, 6, 7)]]), rest(60)]),
      w('thu2', 'upper', 'Bar Circuit', [
        onoff(40, 20, 3, [[i('pullup', 3, 5, 8)], [i('dip', 5, 8, 12)], [i('row', 5, 7, 9)], [i('pushup', 6, 10, 15)], [i('tuck', 15, 20, 30)]])]),
      w('fri2', 'full', 'Kettlebell Complex', [
        every(180, 5, [[i('cleanpress', 3, 4, 5), i('goblet', 6, 8, 10), i('swing', 10, 15, 20), i('pullup', 2, 3, 5)]])]),
    ],
    [
      w('mon3', 'pull', 'Grip Test', [
        onoff(40, 20, 3, [[i('pullup', 2, 4, 7)], [i('swing', 15, 20, 24)], [i('row', 5, 7, 9)], [i('deadlift', 10, 12, 15)], [i('hang', 20, 30, 40)]])]),
      w('tue3', 'push', 'Thruster Tuesday', [
        every(60, 5, [[i('dip', 5, 8, 12)], [i('thruster', 6, 8, 12)], [i('lunge', 5, 6, 8)]])]),
      w('wed3', 'engine', 'Thirty Swings', [
        every(180, 5, [[i('swing', 20, 30, 40), i('kneeraise', 6, 10, 12), i('carry', 40, 40, 40)]])]),
      w('thu3', 'upper', 'The Pyramid', [
        every(120, 1, [
          [i('pullup', 1, 3, 5), i('dip', 3, 6, 10)],
          [i('pullup', 2, 4, 6), i('dip', 4, 8, 12)],
          [i('pullup', 3, 5, 8), i('dip', 5, 10, 15)],
          [i('pullup', 2, 4, 6), i('dip', 4, 8, 12)],
          [i('pullup', 1, 3, 5), i('dip', 3, 6, 10)]], 'Round'),
        every(60, 1, [[i('tuck', 15, 20, 30)], [i('kneeraise', 6, 8, 12)], [i('pushup', 8, 12, 20)], [i('tuck', 15, 20, 30)], [i('kneeraise', 6, 8, 12)]])]),
      w('fri3', 'full', 'Double Seven', [
        amrap(7, [i('swing', 10, 15, 20), i('pushup', 5, 8, 12), i('lunge', 4, 5, 6)]), rest(60),
        amrap(7, [i('goblet', 6, 8, 12), i('dip', 4, 6, 10), i('chinup', 2, 3, 5)])]),
    ],
  ];
  const WORKOUTS = WEEKS.flat();
  const byId = Object.fromEntries(WORKOUTS.map(x => [x.id, x]));

  /* ---- dates ---- */
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const weekday = d => (d.getDay() + 6) % 7; // 0 = Monday
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  const monday = d => addDays(d, -weekday(d));
  // Whole weeks since Monday 5 Jan 1970. Uses the calendar date only, so summer time cannot shift it.
  const weekNo = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1970, 0, 5)) / 6048e5);

  // The workout for a date, or null on Saturday and Sunday. `swaps` holds the user's own choices per day.
  function planFor(d, swaps) {
    const own = swaps && byId[swaps[dayKey(d)]];
    if (own) return own;
    const wd = weekday(d);
    return wd > 4 ? null : WEEKS[weekNo(d) % WEEKS.length][wd];
  }

  // Put workout `id` on day `d`. If another day of that week already has it, the two days trade places,
  // so every weekday keeps a different workout. Returns the new swaps object.
  function swapTo(d, id, swaps, isLocked) {
    const next = Object.assign({}, swaps);
    const before = planFor(d, swaps);
    if (before && before.id === id) return next;
    if (before) {
      const mon = monday(d);
      for (let n = 0; n < 5; n++) {
        const other = addDays(mon, n);
        if (dayKey(other) !== dayKey(d) && planFor(other, swaps).id === id && !(isLocked && isLocked(other))) {
          next[dayKey(other)] = before.id;
        }
      }
    }
    next[dayKey(d)] = id;
    return next;
  }

  /* ---- timeline ---- */
  // Turns a workout into the flat list of timed steps that the player runs through.
  function steps(wk, lvl) {
    const f = FOCUS[wk.focus];
    const at = items => items.map(it => ({ x: it.x, n: it.n[lvl] }));
    const out = f.warm.map(m => ({ kind: 'warm', secs: WARM_SECS, move: m }));
    for (const b of wk.main) {
      if (b.type === 'rest') out.push({ kind: 'rest', secs: b.secs });
      else if (b.type === 'amrap') out.push({ kind: 'work', secs: b.secs, items: at(b.items), amrap: true });
      else {
        const many = b.rounds === 1 ? b.stations.length : b.rounds;
        for (let r = 0; r < b.rounds; r++) {
          b.stations.forEach((st, s) => {
            const round = (b.rounds === 1 ? s : r) + 1;
            if (b.type === 'every') out.push({ kind: 'work', secs: b.secs, items: at(st), round, rounds: many, selfRest: true });
            else {
              out.push({ kind: 'work', secs: b.work, items: at(st), round, rounds: many });
              out.push({ kind: 'rest', secs: b.rest });
            }
          });
        }
      }
    }
    return out.concat(f.cool.map(m => ({ kind: 'cool', secs: COOL_SECS, move: m })));
  }

  // What one item adds to the log.
  const logged = it => it.n * (EXERCISES[it.x].side ? 2 : 1);

  // Totals per exercise for the steps that were completed. `rounds` holds the round count of each amrap step.
  function totals(list, isDone, rounds) {
    const sum = {};
    list.forEach((st, idx) => {
      if (!st.items) return;
      const times = st.amrap ? (rounds[idx] || 0) : (isDone(idx) ? 1 : 0);
      if (times) for (const it of st.items) sum[it.x] = (sum[it.x] || 0) + logged(it) * times;
    });
    return sum;
  }

  /* ---- words ---- */
  const LEVELS = ['Easy', 'Medium', 'Hard'];
  function amount(it) {
    const x = EXERCISES[it.x];
    return x.unit === 'sec' ? `${it.n} s` : x.side ? `${it.n} / side` : String(it.n);
  }
  function spoken(it) {
    const x = EXERCISES[it.x];
    return x.unit === 'sec' ? `${x.name}, ${it.n} seconds` : x.side ? `${x.name}, ${it.n} each side` : `${it.n} ${x.name}`;
  }
  const span = s => (s % 60 === 0 ? (s === 60 ? 'minute' : `${s / 60} minutes`) : `${s} seconds`);
  function blockText(b) {
    if (b.type === 'rest') return { title: `Rest ${b.secs} s`, how: '' };
    if (b.type === 'amrap') {
      return { title: `${b.secs / 60} min, as many rounds as you can`,
        how: 'Go through the list again and again at a steady pace. Tap the counter after every round.' };
    }
    const many = b.rounds === 1 ? '' : `, ${b.rounds} rounds`;
    if (b.type === 'onoff') {
      return { title: `${b.work} s work, ${b.rest} s rest${many}`,
        how: `Work for ${b.work} seconds, rest for ${b.rest}, then move on. The number is what to aim for.` };
    }
    return { title: `Every ${span(b.secs)}${many}`,
      how: b.stations.some(s => s.length > 1)
        ? `Do everything on the list, then rest until the ${span(b.secs)} are over.`
        : `Do the reps, then rest until the ${b.secs === 60 ? 'minute is' : span(b.secs) + ' are'} over.` };
  }
  const secsOf = b => (b.type === 'rest' || b.type === 'amrap' ? b.secs
    : b.rounds * b.stations.length * (b.type === 'every' ? b.secs : b.work + b.rest));
  const exercisesIn = wk => [...new Set(wk.main.flatMap(b => (b.items || (b.stations || []).flat())).map(it => it.x))];

  const api = { EXERCISES, MOVES, FOCUS, WEEKS, WORKOUTS, LEVELS, byId, dayKey, fromKey, weekday, addDays, monday, weekNo,
    planFor, swapTo, steps, logged, totals, amount, spoken, blockText, secsOf, exercisesIn };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
