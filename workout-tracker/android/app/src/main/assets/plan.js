/* Exercise library, the 21 workouts and the weekly rotation.
   No UI code in here, so plain Node can test it (tests/plan.test.js). */
(function (root) {
  'use strict';

  // unit:   what the log counts.
  // side:   the numbers in a workout are per side; the log counts both sides together.
  // kb:     uses the kettlebell, so the log also stores its weight.
  // gear:   needs the pull-up bar ('bar') or the dip bars ('dip').
  // trains: the movements it counts for. Every strength workout has pull, push, knee and hip.
  const EXERCISES = {
    swing: { name: 'Kettlebell swings', unit: 'reps', kb: true, trains: ['hip'],
      cue: 'Push your hips back, then snap them forward. The bell floats up to chest height, your arms only guide it.',
      easy: 'Do kettlebell deadlifts instead.' },
    deadlift: { name: 'Kettlebell deadlifts', unit: 'reps', kb: true, trains: ['hip'],
      cue: 'Bell between your feet, back flat. Push the floor away and stand tall.',
      easy: 'Put the bell on a step so you reach down less.' },
    sldl: { name: 'Single-leg deadlifts', unit: 'reps', kb: true, side: true, trains: ['hip'],
      cue: 'Stand on one leg with a soft knee. Push your hips back with a flat back while the other leg floats behind you, then stand tall.',
      easy: 'Keep the toes of your back foot on the floor.' },
    goblet: { name: 'Goblet squats', unit: 'reps', kb: true, trains: ['knee'],
      cue: 'Hold the bell at your chest. Sit down between your knees, heels on the floor.',
      easy: 'Squat to a chair, or without the bell.' },
    lunge: { name: 'Goblet reverse lunges', unit: 'reps', kb: true, side: true, trains: ['knee'],
      cue: 'Step back, lower your knee to just above the floor, push up through the front heel.',
      easy: 'Leave the bell on the floor.' },
    split: { name: 'Split squats', unit: 'reps', kb: true, side: true, trains: ['knee'],
      cue: 'One foot in front, the other behind you on its toes. Bell at your chest, lower straight down until your back knee almost touches the floor.',
      easy: 'Leave the bell on the floor and hold a dip bar.' },
    thruster: { name: 'Goblet thrusters', unit: 'reps', kb: true, trains: ['knee', 'push'],
      cue: 'Goblet squat, then drive up and press the bell overhead in one move.',
      easy: 'Pause at the top of the squat before you press.' },
    row: { name: 'Kettlebell rows', unit: 'reps', kb: true, side: true, trains: ['pull'],
      cue: 'Lean forward with a flat back. Pull the bell to your hip and pause for a moment.',
      easy: 'Rest your free hand on a chair or a dip bar.' },
    press: { name: 'Kettlebell presses', unit: 'reps', kb: true, side: true, trains: ['push'],
      cue: 'Squeeze your glutes, press straight up, lower slowly.',
      easy: 'Press the bell with both hands.' },
    cleanpress: { name: 'Clean and press', unit: 'reps', kb: true, side: true, trains: ['push', 'hip'],
      cue: 'Bring the bell up close to your body, catch it softly at your shoulder, then press.',
      easy: 'Clean the bell and leave out the press.' },
    carry: { name: 'Suitcase carry', unit: 'sec', kb: true, trains: ['core'],
      cue: 'Walk tall with the bell in one hand and switch hands halfway. No room? March on the spot.',
      easy: 'Put the bell down between hands.' },
    pullup: { name: 'Pull-ups', unit: 'reps', gear: 'bar', trains: ['pull'],
      cue: 'Start from a full hang, pull your chest to the bar, lower with control.',
      easy: 'Jump up, then take 3 to 5 seconds to lower yourself.' },
    chinup: { name: 'Chin-ups', unit: 'reps', gear: 'bar', trains: ['pull'],
      cue: 'Palms facing you. Pull your chest to the bar, lower with control.',
      easy: 'Jump up, then take 3 to 5 seconds to lower yourself.' },
    kneeraise: { name: 'Hanging knee raises', unit: 'reps', gear: 'bar', trains: ['core'],
      cue: 'Hang still, lift your knees above your hips, lower without swinging.',
      easy: 'Lie on your back and pull your knees in.' },
    hang: { name: 'Dead hang', unit: 'sec', gear: 'bar', trains: [], area: ['back'],
      cue: 'Hang from the bar with straight arms. Breathe and let your back get long.',
      easy: 'Keep your toes on the floor.' },
    dip: { name: 'Dips', unit: 'reps', gear: 'dip', trains: ['push'],
      cue: 'Shoulders down. Lower until your elbows reach 90 degrees, then press up.',
      easy: 'Keep your feet on the floor and help with your legs.' },
    tuck: { name: 'Tuck hold', unit: 'sec', gear: 'dip', trains: ['core'],
      cue: 'Straight arms on the dip bars, knees up at hip height. Straighten your legs if that is easy.',
      easy: 'Lift one knee at a time.' },
    kneedip: { name: 'Dip bar knee raises', unit: 'reps', gear: 'dip', trains: ['core'],
      cue: 'Straight arms on the dip bars, shoulders down. Pull your knees up to hip height and lower them slowly.',
      easy: 'Lift one knee at a time.' },
    pushup: { name: 'Push-ups', unit: 'reps', trains: ['push'],
      cue: 'Body in one straight line, chest close to the floor.',
      easy: 'Put your hands on a chair or a bench.' },
    plank: { name: 'Plank', unit: 'sec', trains: ['core'],
      cue: 'Elbows under your shoulders. Squeeze your stomach and glutes.',
      easy: 'Drop your knees to the floor.' },
    burpee: { name: 'Burpees', unit: 'reps', trains: [],
      cue: 'Hands on the floor, jump your feet back, chest down, jump your feet in and stand up with a small jump.',
      easy: 'Step back and in instead of jumping, and leave out the push-up.' },
    climber: { name: 'Mountain climbers', unit: 'sec', trains: [],
      cue: 'Push-up position, hips low. Drive your knees to your chest, one after the other.',
      easy: 'Put your hands on a chair or a bench.' },
    run: { name: 'Run on the spot', unit: 'sec', trains: [],
      cue: 'Light on your feet, knees up, arms swinging.',
      easy: 'March with high knees.' },
  };

  // Warm-ups and stretches. These are guided but not written to the log.
  // side: one step for the left and one for the right. {s} is this side, {o} the other one.
  // area: the muscles a stretch is for.
  const MOVES = {
    march: { name: 'March on the spot', cue: 'Knees high, swing your arms.' },
    arms: { name: 'Arm circles', cue: 'Big circles forwards, then backwards.' },
    hinge: { name: 'Hip hinges', cue: 'Hands on your hips, soft knees. Push your hips back with a flat back.' },
    squat: { name: 'Slow squats', cue: 'No weight. Sit down slowly with your heels on the floor.' },
    halo: { name: 'Halos', kb: true, cue: 'Circle the bell slowly around your head. Change direction halfway.' },
    scap: { name: 'Shoulder blade pulls', gear: 'bar', cue: 'Hang with straight arms. Pull your shoulder blades down, then relax.' },
    light: { name: 'Easy deadlifts', kb: true, cue: 'Bell between your feet, flat back, stand tall. No rush.' },
    inch: { name: 'Inchworms', cue: 'Walk your hands out to a push-up position and back again.' },
    reach: { name: 'Lunge and reach', cue: 'Long step forward, reach up with both arms. Switch legs each time.' },
    circles: { name: 'Hip circles', cue: 'Hands on your hips, draw big slow circles. Change direction halfway.' },
    catcow: { name: 'Cat and cow', cue: 'On hands and knees, round your back, then let it sink. Move with your breath.' },

    squathold: { name: 'Deep squat hold', kb: true, area: ['inner thighs'],
      cue: 'Hold the bell at your chest and sit as low as you can with your heels down. Push your knees apart with your elbows.',
      easy: 'Leave the bell on the floor and hold the dip bars.' },
    sidelunge: { name: 'Side lunge hold', kb: true, side: true, area: ['inner thighs'],
      cue: 'Stand wide. Sit down over your {s} foot and keep your {o} leg straight. Hold the bell in front of you for balance.',
      easy: 'Hold the dip bars instead of the bell and stay higher.' },
    frog: { name: 'Frog stretch', area: ['inner thighs'],
      cue: 'On hands and knees, slide your knees wide apart. Move your hips back until your inner thighs pull.',
      easy: 'Put a cushion under each knee.' },
    straddle: { name: 'Wide-leg stretch', kb: true, area: ['inner thighs', 'hamstrings'],
      cue: 'Sit on the floor with your legs wide. Hold the bell in front of you and lean towards it with a long back.',
      easy: 'Sit on a cushion and bend your knees a little.' },
    hipflex: { name: 'Hip flexor stretch', side: true, area: ['hip flexors'],
      cue: 'Kneel on your {s} knee with your {o} foot in front. Tuck your hips under, then move them forward. Hold a dip bar if you wobble.',
      easy: 'Put a cushion under your knee.' },
    quad: { name: 'Thigh stretch', gear: 'dip', side: true, area: ['hip flexors'],
      cue: 'Stand and hold a dip bar. Pull your {s} heel up behind you, knees together, hips forward.',
      easy: 'Loop a towel around your foot.' },
    cobra: { name: 'Cobra', area: ['hip flexors'],
      cue: 'Lie on your stomach and push your chest up. Your hips stay on the floor, your shoulders away from your ears.',
      easy: 'Stay on your forearms.' },
    hamstring: { name: 'Hamstring stretch', kb: true, side: true, area: ['hamstrings'],
      cue: 'Kneel on your {o} knee and straighten your {s} leg in front, heel down. Hands on the bell, back flat, move your hips back.',
      easy: 'Bend the front knee a little.' },
    figure4: { name: 'Glute stretch', side: true, area: ['glutes'],
      cue: 'Lie on your back and put your {s} ankle on your {o} knee. Pull your {o} leg towards you with both hands.',
      easy: 'Keep your {o} foot on the floor and only push the {s} knee away.' },
    ninety: { name: 'Folded leg stretch', side: true, area: ['glutes'],
      cue: 'Sit with your {s} leg bent in front of you and your {o} leg bent out to the side. Lean over the front leg with a long back.',
      easy: 'Sit on a cushion and stay upright.' },
    calf: { name: 'Calf stretch', gear: 'dip', side: true, area: ['calves'],
      cue: 'Hold the dip bars and step your {s} foot back. Knee straight, heel on the floor, lean forward.',
      easy: 'Take a shorter step.' },
    ankle: { name: 'Ankle stretch', kb: true, side: true, area: ['calves'],
      cue: 'Kneel on your {o} knee with your {s} foot in front. Put the bell on your {s} thigh near the knee and push the knee over your toes, heel down.',
      easy: 'Leave out the bell and push with your hands.' },
    backbar: { name: 'Long back stretch', gear: 'dip', area: ['back', 'hamstrings'],
      cue: 'Hands on the dip bars, walk back until your arms and back are long. Let your chest sink between your arms.',
      easy: 'Bend your knees.' },
    sidebar: { name: 'Side stretch', gear: 'bar', side: true, area: ['back'],
      cue: 'Hold the pull-up bar with your {s} hand, feet on the floor. Push your hips out to the {s} until that whole side is long.',
      easy: 'If the bar is too high, use a door frame.' },
    needle: { name: 'Thread the needle', side: true, area: ['back'],
      cue: 'On hands and knees, slide your {s} arm under your body until that shoulder rests on the floor.',
      easy: 'Rest your head on a cushion.' },
    twist: { name: 'Lying twist', kb: true, side: true, area: ['back', 'glutes'],
      cue: 'Lie on your back with bent knees and let them fall to the {s}. Hold the bell on the floor with your {o} hand to keep that shoulder down.',
      easy: 'Put a cushion under your knees.' },
    chest: { name: 'Chest stretch', gear: 'bar', side: true, area: ['chest'],
      cue: 'Put your {s} forearm against the post of your pull-up bar or a door frame, elbow at shoulder height. Turn your body away.',
      easy: 'Lower your elbow a little.' },
    floorchest: { name: 'Floor chest stretch', side: true, area: ['chest'],
      cue: 'Lie on your stomach with your {s} arm straight out to the side. Roll onto that side until the front of your shoulder pulls.',
      easy: 'Bend your {s} elbow.' },
    child: { name: "Child's pose", area: ['back'], cue: 'Knees wide, hips back, arms long. Let your chest sink.' },
    breathe: { name: 'Lie down and breathe', cue: 'On your back, let everything go. Breathe in for four seconds and out for six.' },
  };
  const AREAS = ['hip flexors', 'hamstrings', 'glutes', 'inner thighs', 'calves', 'chest', 'back'];

  const TYPES = {
    strength: { name: 'Strength', long: 'Full-body strength', warm: ['march', 'arms', 'squat', 'halo', 'scap', 'light'],
      note: 'The last two reps of a set should be hard but clean. If they are easy, take a heavier bell or the next level.' },
    endurance: { name: 'Endurance', long: 'Endurance', warm: ['march', 'hinge', 'squat', 'halo', 'inch', 'light'],
      note: 'Work so hard that you can only say a few words. Slow down before your form gets sloppy.',
      steady: 'A steady day. Keep moving at a pace at which you can still talk in short sentences.' },
    stretch: { name: 'Stretching', long: 'Stretching', warm: ['march', 'arms', 'circles', 'halo', 'reach', 'catcow'],
      note: 'Go until you feel a firm pull, never pain. Stay there and breathe slowly.' },
  };
  const WARM_SECS = 30;
  const COOL_SECS = 60;

  // i(exercise, easy, medium, hard, how)
  const i = (x, e, m, h, note) => ({ x, n: [e, m, h], note });
  // A new station starts every `secs`; rest is whatever is left of that time.
  const every = (secs, rounds, stations, labels) => ({ type: 'every', secs, rounds, stations, labels });
  // The same, but with marching instead of rest.
  const moving = (secs, rounds, stations) => ({ type: 'every', secs, rounds, stations, march: true });
  // Work for `work` seconds, rest for `rest`, move to the next station.
  const onoff = (work, rest, rounds, stations) => ({ type: 'onoff', work, rest, rounds, stations });
  // All stations without a break, `work` seconds each, then `rest` seconds of rest.
  const flow = (work, rest, rounds, stations) => ({ type: 'flow', work, rest, rounds, stations });
  // As many rounds as possible in `mins` minutes.
  const amrap = (mins, items) => ({ type: 'amrap', secs: mins * 60, items });
  // One minute per stretch and side, with 15 seconds before each one to get into position.
  const hold = list => ({ type: 'hold', secs: 60, pause: 15, list });
  const rest = secs => ({ type: 'rest', secs });
  const w = (id, type, name, cool, main, steady) => ({ id, type, name, cool, main, steady });
  const steady = (id, name, cool, main) => w(id, 'endurance', name, cool, main, true);

  // Three weeks of strength, endurance, stretching, strength, endurance, stretching, steady endurance.
  // - Two full-body strength days, at least two days apart, with 8 or more sets a week per movement.
  // - Three endurance days: long intervals on Tuesday, short ones on Friday, a steady pace on Sunday.
  // - Two stretching days. With the cool-downs, every muscle area gets a full minute per side on two or more days.
  // Every main part is exactly 15 minutes: 3 min warm-up + 15 min main + 2 min cool-down = 20 min.
  const WEEKS = [
    [
      w('s1', 'strength', 'The Big Four', ['hipflex'], [
        every(180, 5, [[i('pullup', 2, 4, 6), i('goblet', 6, 8, 10, 'Lower for 3 seconds'), i('dip', 4, 6, 10), i('swing', 10, 12, 15)]])]),
      w('e1', 'endurance', 'Two-Minute Engine', ['calf'], [
        flow(30, 60, 5, [[i('swing', 10, 12, 15)], [i('climber', 25, 25, 25)], [i('thruster', 4, 6, 7)], [i('kneedip', 6, 9, 12)]])]),
      w('f1', 'stretch', 'Head to Toe', ['child', 'breathe'], [
        hold(['squathold', 'hipflex', 'hamstring', 'calf', 'chest', i('hang', 20, 30, 45), 'figure4'])]),
      w('s2', 'strength', 'One Side at a Time', ['chest'], [
        onoff(40, 20, 3, [[i('row', 5, 7, 8)], [i('split', 4, 5, 6)], [i('press', 4, 5, 6)], [i('sldl', 4, 5, 6)], [i('tuck', 15, 20, 30)]])]),
      w('e2', 'endurance', 'Fifteen Fifteen', ['hamstring'], [
        onoff(15, 15, 6, [[i('swing', 6, 8, 9)], [i('burpee', 2, 2, 3)], [i('swing', 6, 8, 9)], [i('kneedip', 4, 5, 7)], [i('swing', 6, 8, 9)]])]),
      w('f2', 'stretch', 'Open Hips', ['child', 'breathe'], [
        hold(['quad', 'sidelunge', 'backbar', 'chest', 'ankle', 'ninety', 'frog'])]),
      steady('e3', 'Swing and March', ['quad'], [
        moving(60, 3, [[i('swing', 10, 12, 15)], [i('kneedip', 6, 8, 12)], [i('goblet', 6, 8, 10)], [i('carry', 40, 45, 45)], [i('pushup', 5, 8, 12)]])]),
    ],
    [
      w('s3', 'strength', 'Slow and Strong', ['hipflex'], [
        every(60, 3, [[i('chinup', 2, 3, 4, 'Lower for 5 seconds')], [i('goblet', 5, 7, 8, 'Pause for 2 seconds at the bottom')],
          [i('dip', 3, 5, 7, 'Lower for 3 seconds')], [i('sldl', 4, 5, 6)], [i('kneeraise', 5, 8, 10)]])]),
      w('e4', 'endurance', 'Four-Minute Climb', ['calf'], [
        flow(40, 60, 3, [[i('swing', 14, 18, 21)], [i('run', 35, 35, 35)], [i('goblet', 8, 10, 13)], [i('kneedip', 8, 11, 15)], [i('burpee', 4, 6, 8)], [i('climber', 35, 35, 35)]])]),
      w('f3', 'stretch', 'Long Lines', ['child', 'breathe'], [
        hold(['backbar', 'sidebar', 'calf', 'hipflex', 'straddle', 'floorchest', 'ninety'])]),
      w('s4', 'strength', 'Kettlebell Complex', ['chest'], [
        every(180, 5, [[i('cleanpress', 3, 4, 5), i('lunge', 4, 5, 6), i('pullup', 2, 3, 5), i('swing', 10, 12, 15)]])]),
      w('e5', 'endurance', 'Tabata Trio', ['hamstring'], [
        onoff(20, 10, 8, [[i('swing', 8, 10, 12)]]), rest(60),
        onoff(20, 10, 4, [[i('burpee', 2, 3, 4)], [i('kneeraise', 4, 6, 8)]]), rest(60),
        onoff(20, 10, 8, [[i('thruster', 3, 4, 5)]]), rest(60)]),
      w('f4', 'stretch', 'Shoulders and Spine', ['child', 'breathe'], [
        hold([i('hang', 20, 30, 45), 'chest', 'quad', 'squathold', 'needle', 'cobra', 'straddle', 'twist'])]),
      steady('e6', 'No Stopping', ['quad'], [
        flow(45, 0, 5, [[i('carry', 40, 40, 40)], [i('swing', 10, 12, 15)], [i('run', 40, 40, 40, 'Easy pace, or just march')], [i('kneedip', 6, 8, 12)]])]),
    ],
    [
      w('s5', 'strength', 'The Pyramid', ['hipflex'], [
        every(180, 1, [
          [i('pullup', 1, 3, 4), i('dip', 3, 5, 8), i('goblet', 5, 6, 8), i('swing', 10, 10, 12)],
          [i('pullup', 2, 4, 6), i('dip', 4, 7, 10), i('goblet', 6, 8, 10), i('swing', 10, 12, 15)],
          [i('pullup', 3, 5, 8), i('dip', 5, 9, 13), i('goblet', 8, 10, 12), i('swing', 12, 15, 20)],
          [i('pullup', 2, 4, 6), i('dip', 4, 7, 10), i('goblet', 6, 8, 10), i('swing', 10, 12, 15)],
          [i('pullup', 1, 3, 4), i('dip', 3, 5, 8), i('goblet', 5, 6, 8), i('swing', 10, 10, 12)]], 'Round')]),
      w('e7', 'endurance', 'Three-Minute Waves', ['calf'], [
        flow(45, 45, 4, [[i('swing', 16, 20, 24)], [i('run', 40, 40, 40)], [i('lunge', 5, 6, 7)], [i('kneeraise', 6, 10, 14)]])]),
      w('f5', 'stretch', 'Squat Deeper', ['child', 'breathe'], [
        hold(['ankle', 'squathold', 'hipflex', 'ninety', 'backbar', 'chest', 'frog', 'squathold'])]),
      w('s6', 'strength', 'Thrust and Pull', ['chest'], [
        onoff(40, 20, 3, [[i('chinup', 2, 4, 7)], [i('thruster', 5, 7, 9)], [i('dip', 5, 8, 12)], [i('swing', 14, 18, 22)], [i('carry', 40, 40, 40)]])]),
      w('e8', 'endurance', 'Every Minute', ['hamstring'], [
        every(60, 3, [[i('swing', 15, 20, 25)], [i('burpee', 5, 7, 10)], [i('kneeraise', 6, 10, 14)], [i('thruster', 6, 9, 12)], [i('climber', 40, 40, 40)]])]),
      w('f6', 'stretch', 'Unwind', ['child', 'breathe'], [
        hold([i('hang', 20, 30, 45), 'calf', 'sidelunge', 'hamstring', 'floorchest', 'cobra', 'figure4'])]),
      steady('e9', 'Long and Light', ['quad'], [
        amrap(15, [i('swing', 8, 10, 12), i('goblet', 4, 6, 8), i('pushup', 3, 5, 8), i('kneeraise', 3, 5, 8), i('carry', 30, 30, 40)])]),
    ],
  ];
  const WORKOUTS = WEEKS.flat();
  const byId = Object.fromEntries(WORKOUTS.map(x => [x.id, x]));

  // The log also holds workouts from version 2.0. Their ids began with the weekday.
  const OLD = { mon: 'strength', tue: 'strength', wed: 'endurance', thu: 'strength', fri: 'strength' };
  const typeOf = id => (byId[id] ? byId[id].type : OLD[String(id).slice(0, 3)]);

  /* ---- dates ---- */
  const pad = n => String(n).padStart(2, '0');
  const dayKey = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  const fromKey = k => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d, 12); };
  const weekday = d => (d.getDay() + 6) % 7; // 0 = Monday
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n, 12);
  const monday = d => addDays(d, -weekday(d));
  // Whole weeks since Monday 5 Jan 1970. Uses the calendar date only, so summer time cannot shift it.
  const weekNo = d => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(1970, 0, 5)) / 6048e5);

  // The workout for a date. `swaps` holds the user's own choices per day.
  const planFor = (d, swaps) => (swaps && byId[swaps[dayKey(d)]]) || WEEKS[weekNo(d) % WEEKS.length][weekday(d)];

  // Put workout `id` on day `d`. If another day of that week already has it, the two days trade places,
  // so the week keeps its mix. Returns the new swaps object.
  function swapTo(d, id, swaps, isLocked) {
    const next = Object.assign({}, swaps);
    const before = planFor(d, swaps);
    if (before.id === id) return next;
    const mon = monday(d);
    for (let n = 0; n < 7; n++) {
      const other = addDays(mon, n);
      if (dayKey(other) !== dayKey(d) && planFor(other, swaps).id === id && !(isLocked && isLocked(other))) {
        next[dayKey(other)] = before.id;
      }
    }
    next[dayKey(d)] = id;
    return next;
  }

  /* ---- timeline ---- */
  const guided = (kind, secs, m) => (MOVES[m].side ? ['left', 'right'] : [undefined]).map(side => ({ kind, secs, move: m, side }));

  // Turns a workout into the flat list of timed steps that the player runs through.
  // kind: warm, work, rest, place (get into position), hold, cool.
  function steps(wk, lvl) {
    const at = items => items.map(it => ({ x: it.x, n: it.n[lvl], note: it.note }));
    const out = TYPES[wk.type].warm.flatMap(m => guided('warm', WARM_SECS, m));
    for (const b of wk.main) {
      if (b.type === 'rest') out.push({ kind: 'rest', secs: b.secs });
      else if (b.type === 'amrap') out.push({ kind: 'work', secs: b.secs, items: at(b.items), amrap: true });
      else if (b.type === 'hold') {
        for (const h of b.list) {
          for (const st of h.x ? [{ kind: 'hold', secs: b.secs, items: at([h]) }] : guided('hold', b.secs, h)) out.push({ kind: 'place', secs: b.pause }, st);
        }
      } else {
        const many = b.rounds === 1 ? b.stations.length : b.rounds;
        for (let r = 0; r < b.rounds; r++) {
          b.stations.forEach((st, s) => {
            const step = { kind: 'work', secs: b.type === 'every' ? b.secs : b.work, items: at(st), round: (b.rounds === 1 ? s : r) + 1, rounds: many };
            if (b.type === 'every') step.selfRest = true;
            if (b.type === 'flow') step.flow = true;
            if (b.march) step.march = true;
            out.push(step);
            if (b.type === 'onoff') out.push({ kind: 'rest', secs: b.rest });
          });
          if (b.type === 'flow' && b.rest) out.push({ kind: 'rest', secs: b.rest });
        }
      }
    }
    return out.concat(wk.cool.flatMap(m => guided('cool', COOL_SECS, m)));
  }

  // Name and instructions of a warm-up or stretch step, with left and right filled in.
  const sided = (text, side) => text.replace(/\{s\}/g, side || 'left').replace(/\{o\}/g, side === 'right' ? 'left' : 'right');
  const label = st => ({ name: MOVES[st.move].name + (st.side ? `, ${st.side}` : ''), cue: sided(MOVES[st.move].cue, st.side) });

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
    const text = x.unit === 'sec' ? `${x.name}, ${it.n} seconds` : x.side ? `${x.name}, ${it.n} each side` : `${it.n} ${x.name}`;
    return it.note ? `${text}. ${it.note}` : text;
  }
  const span = s => (s % 60 === 0 ? (s === 60 ? 'minute' : `${s / 60} minutes`) : `${s} seconds`);
  const short = s => (s % 60 === 0 ? `${s / 60} min` : `${s} s`);
  function blockText(b) {
    if (b.type === 'rest') return { title: `Rest ${b.secs} s`, how: '' };
    if (b.type === 'amrap') {
      return { title: `${b.secs / 60} min, as many rounds as you can`,
        how: 'Go through the list again and again at a steady pace. Tap the counter after every round.' };
    }
    if (b.type === 'hold') {
      return { title: `${secsOf(b) / (b.secs + b.pause)} holds of ${short(b.secs)}`,
        how: `${b.pause} seconds to get into position, then hold until you hear the tone.` };
    }
    const many = b.rounds === 1 ? '' : `, ${b.rounds} rounds`;
    if (b.type === 'flow') {
      const how = `${b.work} seconds per exercise, then straight on to the next.`;
      return b.rest ? { title: `${short(b.work * b.stations.length)} work, ${short(b.rest)} rest${many}`, how: `${how} Rest after the whole list.` }
        : { title: `${short(secsOf(b))} without a break${many}`, how };
    }
    if (b.type === 'onoff') {
      return { title: `${b.work} s work, ${b.rest} s rest${many}`,
        how: `Work for ${b.work} seconds, rest for ${b.rest}, then move on. The number is what to aim for.` };
    }
    const over = `until the ${b.secs === 60 ? 'minute is' : span(b.secs) + ' are'} over.`;
    return { title: `Every ${span(b.secs)}${many}`,
      how: b.march ? `Do the reps, then march on the spot ${over}`
        : b.stations.some(s => s.length > 1) ? `Do everything on the list, then rest ${over}` : `Do the reps, then rest ${over}` };
  }
  function secsOf(b) {
    if (b.type === 'rest' || b.type === 'amrap') return b.secs;
    if (b.type === 'hold') return b.list.reduce((a, h) => a + (b.secs + b.pause) * (!h.x && MOVES[h].side ? 2 : 1), 0);
    if (b.type === 'flow') return b.rounds * (b.stations.length * b.work + b.rest);
    return b.rounds * b.stations.length * (b.type === 'every' ? b.secs : b.work + b.rest);
  }
  // Everything in the main part: exercises as items, stretches as their key.
  const partsOf = b => b.items || b.list || (b.stations || []).flat();
  const exercisesIn = wk => [...new Set(wk.main.flatMap(partsOf).filter(h => h.x).map(it => it.x))];
  const contents = wk => [...new Set(wk.main.flatMap(partsOf).map(h => (h.x ? EXERCISES[h.x] : MOVES[h])))];

  const api = { EXERCISES, MOVES, AREAS, TYPES, WEEKS, WORKOUTS, LEVELS, byId, typeOf, dayKey, fromKey, weekday, addDays, monday, weekNo,
    planFor, swapTo, steps, label, sided, logged, totals, amount, spoken, blockText, secsOf, partsOf, exercisesIn, contents };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
