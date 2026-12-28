/* Exercise library, the workouts and the weekly rotation. Every workout has a version for each
   equipment set: bodyweight only, kettlebell with the bars, or barbell.
   No UI code in here, so plain Node can test it (tests/plan.test.js). */
(function (root) {
  'use strict';

  const SETS = {
    body: { name: 'Bodyweight' },
    bell: { name: 'Kettlebell + bars' },
    barbell: { name: 'Barbell' },
  };

  // unit:   what the log counts.
  // side:   the numbers in a workout are per side; the log counts both sides together.
  // kb:     uses the kettlebell, so the log also stores its weight.
  // bb:     lifts the barbell, so the log also stores the weight on the bar.
  // pack:   done with a backpack, so the log also stores its weight.
  // load:   which of the weights in LOADS is on the bar for it.
  // gear:   needs the pull-up bar ('bar'), the dip bars ('dip'), a rack ('rack'), a bench ('bench')
  //         or something to hold on to, like a door frame ('door').
  // half:   what the voice says when half of the time is over.
  // trains: the muscle groups it is for, the main one first: legs, hips, chest, back, shoulders, arms, core.
  const EXERCISES = {
    swing: { name: 'Kettlebell swings', unit: 'reps', kb: true, trains: ['hips'],
      cue: 'Push your hips back, then snap them forward. The bell floats up to chest height, your arms only guide it.',
      easy: 'Do kettlebell deadlifts instead.' },
    deadlift: { name: 'Kettlebell deadlifts', unit: 'reps', kb: true, trains: ['hips'],
      cue: 'Bell between your feet, back flat. Push the floor away and stand tall.',
      easy: 'Put the bell on a step so you reach down less.' },
    sldl: { name: 'Single-leg deadlifts', unit: 'reps', kb: true, side: true, trains: ['hips'],
      cue: 'Stand on one leg with a soft knee. Push your hips back with a flat back while the other leg floats behind you, then stand tall.',
      easy: 'Keep the toes of your back foot on the floor.' },
    goblet: { name: 'Goblet squats', unit: 'reps', kb: true, trains: ['legs'],
      cue: 'Hold the bell at your chest. Sit down between your knees, heels on the floor.',
      easy: 'Squat to a chair, or without the bell.' },
    lunge: { name: 'Goblet reverse lunges', unit: 'reps', kb: true, side: true, trains: ['legs'],
      cue: 'Step back, lower your knee to just above the floor, push up through the front heel.',
      easy: 'Leave the bell on the floor.' },
    split: { name: 'Split squats', unit: 'reps', kb: true, side: true, trains: ['legs'],
      cue: 'One foot in front, the other behind you on its toes. Bell at your chest, lower straight down until your back knee almost touches the floor.',
      easy: 'Leave the bell on the floor and hold a dip bar.' },
    thruster: { name: 'Goblet thrusters', unit: 'reps', kb: true, trains: ['legs', 'shoulders'],
      cue: 'Goblet squat, then drive up and press the bell overhead in one move.',
      easy: 'Pause at the top of the squat before you press.' },
    row: { name: 'Kettlebell rows', unit: 'reps', kb: true, side: true, trains: ['back', 'arms'],
      cue: 'Lean forward with a flat back. Pull the bell to your hip and pause for a moment.',
      easy: 'Rest your free hand on a chair or a dip bar.' },
    press: { name: 'Kettlebell presses', unit: 'reps', kb: true, side: true, trains: ['shoulders', 'arms'],
      cue: 'Squeeze your glutes, press straight up, lower slowly.',
      easy: 'Press the bell with both hands.' },
    cleanpress: { name: 'Clean and press', unit: 'reps', kb: true, side: true, trains: ['shoulders', 'hips'],
      cue: 'Bring the bell up close to your body, catch it softly at your shoulder, then press.',
      easy: 'Clean the bell and leave out the press.' },
    carry: { name: 'Suitcase carry', unit: 'sec', kb: true, half: 'Switch hands', trains: ['core'],
      cue: 'Walk tall with the bell in one hand and switch hands halfway. No room? March on the spot.',
      easy: 'Put the bell down between hands.' },
    pullup: { name: 'Pull-ups', unit: 'reps', gear: 'bar', trains: ['back', 'arms'],
      cue: 'Start from a full hang, pull your chest to the bar, lower with control.',
      easy: 'Jump up, then take 3 to 5 seconds to lower yourself.' },
    chinup: { name: 'Chin-ups', unit: 'reps', gear: 'bar', trains: ['back', 'arms'],
      cue: 'Palms facing you. Pull your chest to the bar, lower with control.',
      easy: 'Jump up, then take 3 to 5 seconds to lower yourself.' },
    kneeraise: { name: 'Hanging knee raises', unit: 'reps', gear: 'bar', trains: ['core'],
      cue: 'Hang still, lift your knees above your hips, lower without swinging.',
      easy: 'Lie on your back and pull your knees in.' },
    hang: { name: 'Dead hang', unit: 'sec', gear: 'bar', trains: [], area: ['back'],
      cue: 'Hang from the bar with straight arms. Breathe and let your back get long.',
      easy: 'Keep your toes on the floor.' },
    dip: { name: 'Dips', unit: 'reps', gear: 'dip', trains: ['chest', 'arms'],
      cue: 'Shoulders down. Lower until your elbows reach 90 degrees, then press up.',
      easy: 'Keep your feet on the floor and help with your legs.' },
    tuck: { name: 'Tuck hold', unit: 'sec', gear: 'dip', trains: ['core'],
      cue: 'Straight arms on the dip bars, knees up at hip height. Straighten your legs if that is easy.',
      easy: 'Lift one knee at a time.' },
    kneedip: { name: 'Dip bar knee raises', unit: 'reps', gear: 'dip', trains: ['core'],
      cue: 'Straight arms on the dip bars, shoulders down. Pull your knees up to hip height and lower them slowly.',
      easy: 'Lift one knee at a time.' },
    pushup: { name: 'Push-ups', unit: 'reps', trains: ['chest', 'arms'],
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

    // Bodyweight only
    doorrow: { name: 'Door frame rows', unit: 'reps', side: true, gear: 'door', trains: ['back', 'arms'],
      cue: 'One hand on a door frame, post or tree, feet close to it. Lean back until your arm is straight, then pull your chest to your hand.',
      easy: 'Step back a little so that you stand more upright.' },
    pike: { name: 'Pike push-ups', unit: 'reps', trains: ['shoulders', 'arms'],
      cue: 'Hands and feet on the floor, hips high like a tent. Lower your head to the floor between your hands, then press back up.',
      easy: 'Do normal push-ups.' },
    airsquat: { name: 'Bodyweight squats', unit: 'reps', trains: ['legs'],
      cue: 'Feet as wide as your shoulders. Sit down between your knees with your heels on the floor, then stand up tall.',
      easy: 'Squat to a chair.' },
    bwlunge: { name: 'Reverse lunges', unit: 'reps', side: true, trains: ['legs'],
      cue: 'Step back, lower your knee to just above the floor, push up through the front heel.',
      easy: 'Hold on to a wall or a chair.' },
    bwsplit: { name: 'Bodyweight split squats', unit: 'reps', side: true, trains: ['legs'],
      cue: 'One foot in front, one behind on its toes. Lower your back knee to just above the floor. Harder: back foot on a chair.',
      easy: 'Hold on to a wall or a chair.' },
    jumpsquat: { name: 'Jump squats', unit: 'reps', trains: ['legs'],
      cue: 'Squat down, jump up, land softly and go straight into the next one.',
      easy: 'Rise onto your toes instead of jumping.' },
    skater: { name: 'Skater jumps', unit: 'reps', side: true, trains: [],
      cue: 'Jump sideways from one leg to the other. Land softly on a bent knee and swing your arms.',
      easy: 'Step to the side instead of jumping.' },
    sideplank: { name: 'Side plank', unit: 'sec', half: 'Switch sides', trains: ['core'],
      cue: 'Elbow under your shoulder, body in one straight line. Switch sides halfway.',
      easy: 'Rest your lower knee on the floor.' },
    revplank: { name: 'Reverse plank', unit: 'sec', trains: ['core', 'hips'],
      cue: 'Sit with straight legs and your hands on the floor behind you. Push your hips up until your body is one straight line, and look up.',
      easy: 'Rest on your forearms, or bend your knees.' },
    taps: { name: 'Plank shoulder taps', unit: 'reps', side: true, trains: ['shoulders', 'core'],
      cue: 'Push-up position, feet wide. Tap your shoulder with the other hand, then switch hands. Keep your hips still.',
      easy: 'Rest your knees on the floor.' },
    updown: { name: 'Plank up-downs', unit: 'reps', trains: ['arms', 'core'],
      cue: 'Start in a plank on your elbows. Push up onto your hands, one arm after the other, then go back down. Start with the other arm each time.',
      easy: 'Rest your knees on the floor.' },
    jacks: { name: 'Plank jacks', unit: 'sec', trains: [],
      cue: 'Push-up position. Jump your feet apart and back together without lifting your hips.',
      easy: 'Step your feet out one after the other.' },
    doorcurl: { name: 'Door frame curls', unit: 'reps', side: true, gear: 'door', trains: ['arms'],
      cue: 'One hand on a door frame or post at chest height, palm facing you. Lean back until your arm is straight, then curl your body up to your hand.',
      easy: 'Step back a little so that you stand more upright.' },
    box: { name: 'Shadow boxing', unit: 'sec', trains: [],
      cue: 'Fists up, light on your feet. Punch straight ahead, left and right, and turn your hips into every punch.',
      easy: 'Stay on the spot and punch slower.' },

    // Barbell: the golden six of old-school bodybuilding. The sixth one is the chin-up from above.
    bbsquat: { name: 'Barbell squats', unit: 'reps', bb: true, load: 'squat', gear: 'rack', trains: ['legs'],
      cue: 'Bar on your upper back, feet as wide as your shoulders. Sit down between your knees with your heels on the floor, then stand up tall.',
      easy: 'Take less weight and only go as low as your back stays flat.' },
    bench: { name: 'Bench presses', unit: 'reps', bb: true, load: 'bench', gear: 'bench', trains: ['chest', 'arms'],
      cue: 'Hands wider than your shoulders, feet flat on the floor. Lower the bar to your chest, then press it up. Alone? Stop while you could still do two more.',
      easy: 'Take less weight, or do push-ups.' },
    bnpress: { name: 'Behind-the-neck presses', unit: 'reps', bb: true, load: 'curl', trains: ['shoulders', 'arms'],
      cue: 'Bar on your upper back, hands wide, stomach tight. Press it straight up, then lower it slowly to the height of your ears.',
      easy: 'Press from the front of your shoulders. That is also better if they are stiff.' },
    curl: { name: 'Barbell curls', unit: 'reps', bb: true, load: 'curl', trains: ['arms'],
      cue: 'Stand tall with your palms facing forward and your elbows at your sides. Lift the bar to your chest without swinging, then lower it slowly.',
      easy: 'Do fewer reps, but keep your elbows still.' },
    situp: { name: 'Sit-ups', unit: 'reps', trains: ['core'],
      cue: 'Lie on your back with bent knees and your feet on the floor. Roll up until your chest is at your knees, then roll back down slowly.',
      easy: 'Only lift your head and shoulders.' },

    // Outside. The app measures the time and asks for the distance.
    ruck: { name: 'Backpack walks', unit: 'min', pack: true },
    longwalk: { name: 'Long walks', unit: 'min', pack: true },
    hike: { name: 'Backpack hikes', unit: 'min', pack: true },
    dist: { name: 'Distance on foot', unit: 'km' },
  };

  // Warm-ups and stretches. These are guided but not written to the log.
  // side: one step for the left and one for the right. {s} is this side, {o} the other one.
  // area: the muscles a stretch is for.
  // gear: as above, or 'barbell' when the bar or a plate helps with a stretch.
  // The first cue is for the kettlebell and the bars. `free` replaces it in the other two sets,
  // `barbell` only there. A move without them never needs anything.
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
    scappush: { name: 'Shoulder blade push-ups', cue: 'Push-up position, straight arms. Let your chest sink between your shoulder blades, then push the floor away.' },
    catcow: { name: 'Cat and cow', cue: 'On hands and knees, round your back, then let it sink. Move with your breath.' },

    squathold: { name: 'Deep squat hold', kb: true, area: ['inner thighs'],
      cue: 'Hold the bell at your chest and sit as low as you can with your heels down. Push your knees apart with your elbows.',
      easy: 'Leave the bell on the floor and hold the dip bars.',
      free: { cue: 'Sit as low as you can with your heels down. Press your palms together and push your knees apart with your elbows.',
        easy: 'Hold on to a door frame.' },
      barbell: { gear: 'barbell', cue: 'Hold a small plate at your chest and sit as low as you can with your heels down. Push your knees apart with your elbows.',
        easy: 'Leave the plate on the floor and hold on to a door frame.' } },
    sidelunge: { name: 'Side lunge hold', kb: true, side: true, area: ['inner thighs'],
      cue: 'Stand wide. Sit down over your {s} foot and keep your {o} leg straight. Hold the bell in front of you for balance.',
      easy: 'Hold the dip bars instead of the bell and stay higher.',
      free: { cue: 'Stand wide. Sit down over your {s} foot and keep your {o} leg straight. Stretch your arms out in front of you for balance.',
        easy: 'Hold on to a chair and stay higher.' } },
    frog: { name: 'Frog stretch', area: ['inner thighs'],
      cue: 'On hands and knees, slide your knees wide apart. Move your hips back until your inner thighs pull.',
      easy: 'Put a cushion under each knee.' },
    straddle: { name: 'Wide-leg stretch', kb: true, area: ['inner thighs', 'hamstrings'],
      cue: 'Sit on the floor with your legs wide. Hold the bell in front of you and lean towards it with a long back.',
      easy: 'Sit on a cushion and bend your knees a little.',
      free: { cue: 'Sit on the floor with your legs wide. Walk your hands forward with a long back.' } },
    hipflex: { name: 'Hip flexor stretch', side: true, area: ['hip flexors'],
      cue: 'Kneel on your {s} knee with your {o} foot in front. Tuck your hips under, then move them forward. Hold a dip bar if you wobble.',
      easy: 'Put a cushion under your knee.',
      free: { cue: 'Kneel on your {s} knee with your {o} foot in front. Tuck your hips under, then move them forward. Hold on to a chair if you wobble.' } },
    quad: { name: 'Thigh stretch', gear: 'dip', side: true, area: ['hip flexors'],
      cue: 'Stand and hold a dip bar. Pull your {s} heel up behind you, knees together, hips forward.',
      easy: 'Loop a towel around your foot.',
      free: { cue: 'Stand next to a wall and hold on to it. Pull your {s} heel up behind you, knees together, hips forward.' } },
    cobra: { name: 'Cobra', area: ['hip flexors'],
      cue: 'Lie on your stomach and push your chest up. Your hips stay on the floor, your shoulders away from your ears.',
      easy: 'Stay on your forearms.' },
    hamstring: { name: 'Hamstring stretch', kb: true, side: true, area: ['hamstrings'],
      cue: 'Kneel on your {o} knee and straighten your {s} leg in front, heel down. Hands on the bell, back flat, move your hips back.',
      easy: 'Bend the front knee a little.',
      free: { cue: 'Kneel on your {o} knee and straighten your {s} leg in front, heel down. Hands on the floor, back flat, move your hips back.' } },
    figure4: { name: 'Glute stretch', side: true, area: ['glutes'],
      cue: 'Lie on your back and put your {s} ankle on your {o} knee. Pull your {o} leg towards you with both hands.',
      easy: 'Keep your {o} foot on the floor and only push the {s} knee away.' },
    ninety: { name: 'Folded leg stretch', side: true, area: ['glutes'],
      cue: 'Sit with your {s} leg bent in front of you and your {o} leg bent out to the side. Lean over the front leg with a long back.',
      easy: 'Sit on a cushion and stay upright.' },
    calf: { name: 'Calf stretch', gear: 'dip', side: true, area: ['calves'],
      cue: 'Hold the dip bars and step your {s} foot back. Knee straight, heel on the floor, lean forward.',
      easy: 'Take a shorter step.',
      free: { cue: 'Put your hands against a wall and step your {s} foot back. Knee straight, heel on the floor, lean forward.' } },
    ankle: { name: 'Ankle stretch', kb: true, side: true, area: ['calves'],
      cue: 'Kneel on your {o} knee with your {s} foot in front. Put the bell on your {s} thigh near the knee and push the knee over your toes, heel down.',
      easy: 'Leave out the bell and push with your hands.',
      free: { cue: 'Kneel on your {o} knee with your {s} foot in front. Push your {s} knee over your toes with both hands, heel down.',
        easy: 'Move your {s} foot a little closer.' },
      barbell: { gear: 'barbell', cue: 'Kneel on your {o} knee with your {s} foot in front. Put a plate on your {s} thigh near the knee and push the knee over your toes, heel down.',
        easy: 'Leave out the plate and push with your hands.' } },
    backbar: { name: 'Long back stretch', gear: 'dip', area: ['back', 'hamstrings'],
      cue: 'Hands on the dip bars, walk back until your arms and back are long. Let your chest sink between your arms.',
      easy: 'Bend your knees.',
      free: { cue: 'Hands on a wall, a table or a windowsill. Walk back until your arms and back are long, and let your chest sink between your arms.' },
      barbell: { gear: 'barbell', cue: 'Kneel down with your hands on the bar. Roll it forward until your arms are long and let your chest sink between them.',
        easy: 'Put a cushion under your knees.' } },
    sidebar: { name: 'Side stretch', gear: 'bar', side: true, area: ['back'],
      cue: 'Hold the pull-up bar with your {s} hand, feet on the floor. Push your hips out to the {s} until that whole side is long.',
      easy: 'If the bar is too high, use a door frame.',
      free: { cue: 'Stand tall, lift your {s} arm and hold that wrist with your {o} hand. Lean to the {o} until your whole {s} side is long.',
        easy: 'Do it sitting on a chair.' } },
    needle: { name: 'Thread the needle', side: true, area: ['back'],
      cue: 'On hands and knees, slide your {s} arm under your body until that shoulder rests on the floor.',
      easy: 'Rest your head on a cushion.' },
    twist: { name: 'Lying twist', kb: true, side: true, area: ['back', 'glutes'],
      cue: 'Lie on your back with bent knees and let them fall to the {s}. Hold the bell on the floor with your {o} hand to keep that shoulder down.',
      easy: 'Put a cushion under your knees.',
      free: { cue: 'Lie on your back with bent knees and let them fall to the {s}. Stretch out your {o} arm and keep that shoulder on the floor.' } },
    chest: { name: 'Chest stretch', gear: 'bar', side: true, area: ['chest'],
      cue: 'Put your {s} forearm against the post of your pull-up bar or a door frame, elbow at shoulder height. Turn your body away.',
      easy: 'Lower your elbow a little.',
      free: { cue: 'Put your {s} forearm against a door frame or a wall, elbow at shoulder height. Turn your body away.' } },
    floorchest: { name: 'Floor chest stretch', side: true, area: ['chest'],
      cue: 'Lie on your stomach with your {s} arm straight out to the side. Roll onto that side until the front of your shoulder pulls.',
      easy: 'Bend your {s} elbow.' },
    puppy: { name: 'Puppy stretch', area: ['back'],
      cue: 'On hands and knees, walk your hands forward and let your chest sink to the floor. Your hips stay above your knees.',
      easy: 'Rest your forehead on a cushion.' },
    child: { name: "Child's pose", area: ['back'], cue: 'Knees wide, hips back, arms long. Let your chest sink.' },
    breathe: { name: 'Lie down and breathe', cue: 'On your back, let everything go. Breathe in for four seconds and out for six.' },
  };
  const AREAS = ['hip flexors', 'hamstrings', 'glutes', 'inner thighs', 'calves', 'chest', 'back'];

  // A warm-up or stretch the way it is done with an equipment set.
  function move(key, set) {
    const m = MOVES[key];
    return set === 'bell' ? m : { ...m, kb: false, gear: undefined, ...(m[set] || m.free) };
  }

  const hard = better => `The last two reps of a set should be hard but clean. If they are easy, ${better} or take the next level.`;
  const TYPES = {
    strength: { name: 'Strength', long: 'Full-body strength',
      warm: { bell: ['march', 'arms', 'squat', 'halo', 'scap', 'light'], body: ['march', 'arms', 'squat', 'reach', 'scappush', 'inch'],
        barbell: ['march', 'arms', 'squat', 'reach', 'scappush', 'inch'] },
      note: { bell: hard('take a heavier bell'), body: hard('go slower'),
        barbell: 'Pick weights that leave you two clean reps in reserve. When every set goes well, add 2.5 kg next time.' },
      // What to do in a place that has a barbell, but not everything around it.
      without: 'No bench? Press from the floor. No rack? Squat with the bar in front of your shoulders. No pull-up bar? Row the barbell.' },
    endurance: { name: 'Endurance', long: 'Endurance',
      warm: { bell: ['march', 'hinge', 'squat', 'halo', 'inch', 'light'], body: ['march', 'hinge', 'squat', 'arms', 'inch', 'reach'],
        barbell: ['march', 'hinge', 'squat', 'arms', 'inch', 'scappush'] },
      note: 'Work so hard that you can only say a few words. Slow down before your form gets sloppy.',
      steady: 'A steady day. Keep moving at a pace at which you can still talk in short sentences.',
      walk: 'Walk fast enough to breathe deeper, but slow enough to talk.' },
    stretch: { name: 'Stretching', long: 'Stretching',
      warm: { bell: ['march', 'arms', 'circles', 'halo', 'reach', 'catcow'], body: ['march', 'arms', 'circles', 'squat', 'reach', 'catcow'],
        barbell: ['march', 'arms', 'circles', 'squat', 'reach', 'catcow'] },
      note: 'Go until you feel a firm pull, never pain. Stay there and breathe slowly.' },
  };
  const noteFor = wk => { const t = TYPES[wk.type]; return wk.walk ? t.walk : wk.steady ? t.steady : t.note[wk.set] || t.note; };

  // The weights that can be on the bar. On an endurance day one light weight stays on from start to finish.
  const LOADS = {
    squat: { name: 'Squats', kg: 40 },
    bench: { name: 'Bench presses', kg: 30 },
    curl: { name: 'Presses and curls', kg: 20, hint: 'One weight for both. Take the lighter one.' },
    light: { name: 'Barbell', kg: 20 },
  };
  const PLATES = 45; // seconds to change the plates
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
  const each = list => list.map(it => [it]); // one exercise per station

  // Strength with bodyweight or the barbell: the six muscle groups of the golden six in three parts, two at a time.
  // `block` turns the exercises of one part into a block. Only one barbell is needed: it has one weight per part
  // and there is time between the parts to change the plates.
  const sixIn = block => list => list.flatMap((items, n) => {
    const xs = items.flat().map(it => EXERCISES[it.x]), { load } = xs.find(x => x.load) || {};
    const name = [...new Set(xs.map(x => x.trains[0]))].join(' and ');
    const part = { ...block(items), name: name[0].toUpperCase() + name.slice(1), load };
    return n && load ? [{ type: 'rest', secs: PLATES, load }, part] : [part];
  });
  const sixes = (body, barbell) => ({ body: sixIn(body), barbell: sixIn(barbell) });
  const pairs = (secs, rounds) => pair => every(secs, rounds, [pair]);
  const rounds = secs => list => every(secs, 1, list, 'Round');

  // A workout is written once, with its stations for every equipment set. `plan` turns the stations into
  // the main part, which is always exactly 15 minutes: 3 min warm-up + 15 min main + 2 min cool-down = 20 min.
  // about: a line for the list of workouts, where the exercises alone would not show the difference.
  const idIn = (base, set) => (set === 'bell' ? base : `${base}-${set}`);
  const w = (base, type, name, cool, plan, stations, { steady, about } = {}) => Object.keys(SETS).map(set => {
    const main = (plan[set] || plan)(stations[set]);
    // The weights in the order in which they are needed.
    const loads = set !== 'barbell' || type === 'stretch' ? [] : type === 'endurance' ? ['light'] : main.filter(b => b.name).map(b => b.load);
    return { id: idIn(base, set), base, set, type, name: name[set] || name, cool, main, steady, loads, about: set === 'barbell' ? about : undefined };
  });
  // Which weight an exercise uses in a workout. With only one weight, all of them use that one.
  const loadOf = (wk, x) => EXERCISES[x].load && (wk.loads.length > 1 ? EXERCISES[x].load : wk.loads[0]);
  // Without a pull-up bar, the hang becomes a stretch on the floor.
  const stretch = (base, name, list) => {
    const floor = list.map(h => (h.x === 'hang' ? 'puppy' : h));
    return w(base, 'stretch', name, ['child', 'breathe'], x => [hold(x)], { bell: list, body: floor, barbell: floor });
  };
  const HANG = i('hang', 20, 30, 45);

  const WORKOUTS = [
    w('s1', 'strength', { bell: 'The Big Four', body: 'The Basic Six', barbell: 'The Golden Six' }, ['hipflex'],
      { bell: x => [every(180, 5, [x])], ...sixes(pairs(100, 3), pairs(90, 3)) }, {
        bell: [i('pullup', 2, 4, 6), i('goblet', 6, 8, 10, 'Lower for 3 seconds'), i('dip', 4, 6, 10), i('swing', 10, 12, 15)],
        body: [[i('airsquat', 12, 16, 20), i('plank', 20, 30, 35)], [i('pushup', 6, 10, 15), i('doorrow', 6, 8, 10)], [i('pike', 5, 8, 12), i('updown', 5, 8, 12)]],
        barbell: [[i('bbsquat', 8, 10, 12), i('situp', 8, 12, 14)], [i('bench', 8, 10, 12), i('chinup', 3, 5, 8)], [i('bnpress', 8, 10, 12), i('curl', 8, 10, 12)]] },
      { about: 'The classic: three rounds of every pair' }),
    w('s2', 'strength', { bell: 'One Side at a Time', body: 'One Side at a Time', barbell: 'Golden Six Intervals' }, ['chest'],
      { bell: x => [onoff(40, 20, 3, each(x))], ...sixes(x => onoff(35, 15, 3, each(x)), x => onoff(30, 15, 3, each(x))) }, {
        bell: [i('row', 5, 7, 8), i('split', 4, 5, 6), i('press', 4, 5, 6), i('sldl', 4, 5, 6), i('tuck', 15, 20, 30)],
        body: [[i('bwsplit', 5, 6, 7), i('sideplank', 20, 30, 30)], [i('pushup', 7, 11, 16), i('doorrow', 5, 6, 7)], [i('taps', 10, 12, 15), i('doorcurl', 5, 6, 7)]],
        barbell: [[i('bbsquat', 6, 8, 10), i('situp', 8, 11, 13)], [i('bench', 7, 9, 11), i('chinup', 3, 5, 8)], [i('bnpress', 7, 9, 11), i('curl', 7, 9, 11)]] },
      { about: '30 seconds of work, 15 seconds of rest' }),
    w('s3', 'strength', { bell: 'Slow and Strong', body: 'Slow and Strong', barbell: 'Slow Golden Six' }, ['hipflex'],
      { bell: x => [every(60, 3, each(x))], ...sixes(pairs(100, 3), pairs(90, 3)) }, {
        bell: [i('chinup', 2, 3, 4, 'Lower for 5 seconds'), i('goblet', 5, 7, 8, 'Pause for 2 seconds at the bottom'), i('dip', 3, 5, 7, 'Lower for 3 seconds'),
          i('sldl', 4, 5, 6), i('kneeraise', 5, 8, 10)],
        body: [[i('bwsplit', 3, 4, 5, 'Lower for 3 seconds'), i('revplank', 20, 25, 30)], [i('pushup', 4, 6, 8, 'Lower for 3 seconds'), i('doorrow', 3, 4, 5, 'Lower for 3 seconds')],
          [i('pike', 4, 5, 7, 'Lower for 3 seconds'), i('updown', 4, 7, 10)]],
        barbell: [[i('bbsquat', 4, 5, 6, 'Lower for 3 seconds'), i('situp', 5, 6, 8, 'Lower for 3 seconds')], [i('bench', 5, 6, 8, 'Lower for 3 seconds'), i('chinup', 2, 3, 5, 'Lower for 3 seconds')],
          [i('bnpress', 5, 6, 7, 'Lower for 3 seconds'), i('curl', 5, 6, 7, 'Lower for 3 seconds')]] },
      { about: 'Fewer reps, and you lower each one for 3 seconds' }),
    w('s4', 'strength', { bell: 'Kettlebell Complex', body: 'Top to Bottom', barbell: 'Golden Six in Reverse' }, ['chest'],
      { bell: x => [every(180, 5, [x])], ...sixes(pairs(75, 4), pairs(90, 3)) }, {
        bell: [i('cleanpress', 3, 4, 5), i('lunge', 4, 5, 6), i('pullup', 2, 3, 5), i('swing', 10, 12, 15)],
        body: [[i('taps', 8, 10, 12), i('doorcurl', 4, 5, 6)], [i('pushup', 6, 9, 13), i('sideplank', 20, 30, 30)], [i('bwlunge', 4, 5, 6), i('doorrow', 4, 5, 6)]],
        barbell: [[i('bnpress', 8, 10, 12), i('curl', 8, 10, 12)], [i('bench', 8, 10, 12), i('situp', 8, 12, 15)], [i('bbsquat', 8, 10, 12), i('chinup', 3, 5, 8)]] },
      { about: 'Presses and curls first, squats last' }),
    // Kettlebell: up and down again, so rounds 4 and 5 are rounds 2 and 1. The others: fewer reps in every round.
    w('s5', 'strength', { bell: 'The Pyramid', body: 'The Countdown', barbell: 'Golden Six Countdown' }, ['hipflex'],
      { bell: ([a, b, c]) => [every(180, 1, [a, b, c, b, a], 'Round')], ...sixes(rounds(100), rounds(90)) }, {
        bell: [[i('pullup', 1, 3, 4), i('dip', 3, 5, 8), i('goblet', 5, 6, 8), i('swing', 10, 10, 12)],
          [i('pullup', 2, 4, 6), i('dip', 4, 7, 10), i('goblet', 6, 8, 10), i('swing', 10, 12, 15)],
          [i('pullup', 3, 5, 8), i('dip', 5, 9, 13), i('goblet', 8, 10, 12), i('swing', 12, 15, 20)]],
        body: [[[i('airsquat', 14, 18, 22), i('plank', 20, 30, 30)], [i('airsquat', 12, 15, 18), i('plank', 25, 35, 35)], [i('airsquat', 10, 12, 15), i('plank', 30, 40, 45)]],
          [[i('pushup', 8, 12, 18), i('doorrow', 6, 8, 9)], [i('pushup', 6, 10, 15), i('doorrow', 5, 7, 8)], [i('pushup', 5, 8, 12), i('doorrow', 4, 6, 7)]],
          [[i('pike', 6, 10, 14), i('updown', 6, 8, 11)], [i('pike', 5, 8, 12), i('updown', 5, 7, 9)], [i('pike', 4, 6, 10), i('updown', 4, 6, 8)]]],
        barbell: [[[i('bbsquat', 10, 12, 14), i('situp', 8, 10, 11)], [i('bbsquat', 8, 10, 12), i('situp', 8, 10, 12)], [i('bbsquat', 6, 8, 10), i('situp', 8, 10, 13)]],
          [[i('bench', 10, 12, 14), i('chinup', 4, 6, 9)], [i('bench', 8, 10, 12), i('chinup', 3, 5, 8)], [i('bench', 6, 8, 10), i('chinup', 2, 4, 7)]],
          [[i('bnpress', 10, 12, 13), i('curl', 10, 12, 12)], [i('bnpress', 8, 10, 12), i('curl', 8, 10, 11)], [i('bnpress', 6, 8, 10), i('curl', 6, 8, 10)]]] },
      { about: 'Fewer reps in every round' }),
    w('s6', 'strength', { bell: 'Thrust and Pull', body: 'Push and Pull', barbell: 'Golden Six with Pauses' }, ['chest'],
      { bell: x => [onoff(40, 20, 3, each(x))], ...sixes(pairs(75, 4), pairs(90, 3)) }, {
        bell: [i('chinup', 2, 4, 7), i('thruster', 5, 7, 9), i('dip', 5, 8, 12), i('swing', 14, 18, 22), i('carry', 40, 40, 40)],
        body: [[i('jumpsquat', 8, 11, 15), i('plank', 20, 25, 25)], [i('pushup', 6, 9, 13), i('doorrow', 4, 5, 6)], [i('taps', 8, 10, 12), i('doorcurl', 4, 5, 6)]],
        barbell: [[i('bbsquat', 4, 5, 6, 'Pause for 2 seconds at the bottom'), i('situp', 5, 6, 8, 'Pause for 2 seconds at the top')],
          [i('bench', 5, 6, 7, 'Pause for 2 seconds at the bottom'), i('chinup', 2, 3, 5, 'Pause for 2 seconds at the top')],
          [i('bnpress', 5, 6, 7, 'Pause for 2 seconds at the top'), i('curl', 5, 6, 7, 'Pause for 2 seconds at the top')]] },
      { about: 'Fewer reps, with a 2 second pause in each one' }),

    // Endurance: long intervals
    w('e1', 'endurance', 'Two-Minute Engine', ['calf'], x => [flow(30, 60, 5, each(x))], {
      bell: [i('swing', 10, 12, 15), i('climber', 25, 25, 25), i('thruster', 4, 6, 7), i('kneedip', 6, 9, 12)],
      body: [i('jumpsquat', 7, 10, 13), i('jacks', 25, 25, 25), i('burpee', 3, 4, 5), i('run', 25, 25, 25)],
      barbell: [i('bbsquat', 6, 7, 8), i('climber', 25, 25, 25), i('bnpress', 6, 8, 10), i('burpee', 3, 4, 5)] }),
    w('e4', 'endurance', 'Four-Minute Climb', ['calf'], x => [flow(40, 60, 3, each(x))], {
      bell: [i('swing', 14, 18, 21), i('run', 35, 35, 35), i('goblet', 8, 10, 13), i('kneedip', 8, 11, 15), i('burpee', 4, 6, 8), i('climber', 35, 35, 35)],
      body: [i('airsquat', 12, 15, 18), i('run', 35, 35, 35), i('taps', 10, 13, 16), i('skater', 8, 12, 16), i('climber', 35, 35, 35), i('burpee', 4, 6, 8)],
      barbell: [i('bbsquat', 8, 10, 12), i('run', 35, 35, 35), i('situp', 10, 13, 16), i('bnpress', 8, 10, 12), i('curl', 8, 10, 12), i('climber', 35, 35, 35)] }),
    w('e7', 'endurance', 'Three-Minute Waves', ['calf'], x => [flow(45, 45, 4, each(x))], {
      bell: [i('swing', 16, 20, 24), i('run', 40, 40, 40), i('lunge', 5, 6, 7), i('kneeraise', 6, 10, 14)],
      body: [i('skater', 10, 14, 18), i('run', 40, 40, 40), i('bwlunge', 6, 8, 9), i('climber', 40, 40, 40)],
      barbell: [i('bbsquat', 9, 11, 13), i('run', 40, 40, 40), i('bnpress', 9, 12, 15), i('climber', 40, 40, 40)] }),
    // Endurance: short intervals
    w('e2', 'endurance', 'Fifteen Fifteen', ['hamstring'], x => [onoff(15, 15, 6, each(x))], {
      bell: [i('swing', 6, 8, 9), i('burpee', 2, 2, 3), i('swing', 6, 8, 9), i('kneedip', 4, 5, 7), i('swing', 6, 8, 9)],
      body: [i('jumpsquat', 5, 6, 7), i('burpee', 2, 2, 3), i('skater', 4, 5, 6), i('climber', 15, 15, 15), i('jacks', 15, 15, 15)],
      barbell: [i('bbsquat', 3, 4, 5), i('burpee', 2, 2, 3), i('bnpress', 3, 4, 5), i('climber', 15, 15, 15), i('situp', 4, 5, 6)] }),
    w('e5', 'endurance', 'Tabata Trio', ['hamstring'], ([a, b, c, d]) => [
      onoff(20, 10, 8, [[a]]), rest(60), onoff(20, 10, 4, [[b], [c]]), rest(60), onoff(20, 10, 8, [[d]]), rest(60)], {
      bell: [i('swing', 8, 10, 12), i('burpee', 2, 3, 4), i('kneeraise', 4, 6, 8), i('thruster', 3, 4, 5)],
      body: [i('jumpsquat', 7, 8, 10), i('burpee', 2, 3, 4), i('climber', 20, 20, 20), i('skater', 6, 7, 9)],
      barbell: [i('bbsquat', 4, 5, 6), i('burpee', 2, 3, 4), i('situp', 5, 7, 8), i('bnpress', 3, 4, 5)] }),
    w('e8', 'endurance', 'Every Minute', ['hamstring'], x => [every(60, 3, each(x))], {
      bell: [i('swing', 15, 20, 25), i('burpee', 5, 7, 10), i('kneeraise', 6, 10, 14), i('thruster', 6, 9, 12), i('climber', 40, 40, 40)],
      body: [i('airsquat', 15, 20, 25), i('burpee', 5, 7, 10), i('skater', 12, 16, 20), i('pushup', 8, 12, 18), i('climber', 40, 40, 40)],
      barbell: [i('bbsquat', 10, 13, 16), i('burpee', 5, 7, 10), i('bnpress', 8, 11, 14), i('situp', 12, 16, 20), i('run', 40, 40, 40)] }),
    // Endurance: steady, for a Sunday without time for a walk
    w('e3', 'endurance', { bell: 'Swing and March', body: 'Squat and March', barbell: 'Lift and March' }, ['quad'], x => [moving(60, 3, each(x))], {
      bell: [i('swing', 10, 12, 15), i('kneedip', 6, 8, 12), i('goblet', 6, 8, 10), i('carry', 40, 45, 45), i('pushup', 5, 8, 12)],
      body: [i('airsquat', 10, 13, 16), i('plank', 30, 40, 45), i('bwlunge', 5, 7, 8), i('box', 40, 45, 45), i('pushup', 5, 8, 12)],
      barbell: [i('bbsquat', 6, 8, 10), i('chinup', 2, 3, 5), i('bnpress', 5, 7, 9), i('curl', 6, 8, 10), i('situp', 8, 12, 15)] }, { steady: true }),
    w('e6', 'endurance', 'No Stopping', ['quad'], x => [flow(45, 0, 5, each(x))], {
      bell: [i('carry', 40, 40, 40), i('swing', 10, 12, 15), i('run', 40, 40, 40, 'Easy pace, or just march'), i('kneedip', 6, 8, 12)],
      body: [i('box', 40, 40, 40), i('airsquat', 10, 13, 16), i('run', 40, 40, 40, 'Easy pace, or just march'), i('taps', 10, 13, 16)],
      barbell: [i('bbsquat', 6, 8, 10), i('run', 40, 40, 40, 'Easy pace, or just march'), i('curl', 8, 10, 13), i('box', 40, 40, 40)] }, { steady: true }),
    w('e9', 'endurance', 'Long and Light', ['quad'], x => [amrap(15, x)], {
      bell: [i('swing', 8, 10, 12), i('goblet', 4, 6, 8), i('pushup', 3, 5, 8), i('kneeraise', 3, 5, 8), i('carry', 30, 30, 40)],
      body: [i('airsquat', 8, 10, 15), i('pushup', 4, 6, 10), i('bwlunge', 4, 5, 6), i('situp', 5, 8, 10), i('plank', 20, 30, 30)],
      barbell: [i('bbsquat', 5, 6, 8), i('bnpress', 3, 4, 6), i('curl', 4, 6, 8), i('situp', 6, 8, 12), i('run', 30, 30, 40)] }, { steady: true }),

    stretch('f1', 'Head to Toe', ['squathold', 'hipflex', 'hamstring', 'calf', 'chest', HANG, 'figure4']),
    stretch('f2', 'Open Hips', ['quad', 'sidelunge', 'backbar', 'chest', 'ankle', 'ninety', 'frog']),
    stretch('f3', 'Long Lines', ['backbar', 'sidebar', 'calf', 'hipflex', 'straddle', 'floorchest', 'ninety']),
    stretch('f4', 'Shoulders and Spine', [HANG, 'chest', 'quad', 'squathold', 'needle', 'cobra', 'straddle', 'twist']),
    stretch('f5', 'Squat Deeper', ['ankle', 'squathold', 'hipflex', 'ninety', 'backbar', 'chest', 'frog', 'squathold']),
    stretch('f6', 'Unwind', [HANG, 'calf', 'sidelunge', 'hamstring', 'floorchest', 'cobra', 'figure4']),
  ].flat();

  // Walks and hikes. Minutes and kilos are where to start; the app remembers what the user sets.
  const walk = (base, name, short, x, mins, kg, tips) => ({ id: base, base, type: 'endurance', name, short, walk: x, mins, kg, tips, cool: [], main: [] });
  const WALKS = [
    walk('o1', 'Backpack Walk', 'Backpack', 'ruck', 45, 8, ['Start with about a tenth of your body weight.',
      'Pack heavy things high and close to your back.', 'Get used to more time first, then to more weight.']),
    walk('o2', 'Long Walk', 'Long walk', 'longwalk', 90, 4, ['Today the time counts, not the speed.',
      'Water, a snack and a jacket are enough weight.', 'Walk tall and let your arms swing.']),
    walk('o3', 'Backpack Hike', 'Hike', 'hike', 120, 6, ['Pick a route with hills.',
      'Short steps uphill, soft knees downhill.', 'Take water, food, a rain jacket and a charged phone.']),
  ];
  const byId = Object.fromEntries(WORKOUTS.concat(WALKS).map(x => [x.id, x]));
  // What can be picked with an equipment set. Walks go with all of them.
  const listFor = set => WORKOUTS.filter(x => x.set === set).concat(WALKS);

  // Three weeks of strength, endurance, stretching, strength, endurance, stretching, endurance outside.
  // - Two full-body strength days, at least two days apart, with 8 or more sets a week per movement.
  // - Three endurance days: long intervals on Tuesday, short ones on Friday, a walk or hike on Sunday.
  // - Two stretching days. With the cool-downs, every muscle area gets a full minute per side on two or more days.
  const WEEKS = [
    ['s1', 'e1', 'f1', 's2', 'e2', 'f2', 'o1'],
    ['s3', 'e4', 'f3', 's4', 'e5', 'f4', 'o2'],
    ['s5', 'e7', 'f5', 's6', 'e8', 'f6', 'o3'],
  ];
  // The 20 minute workout for a Sunday without time for a walk.
  const SHORT = { o1: 'e3', o2: 'e6', o3: 'e9' };
  const typeAt = n => byId[WEEKS[0][n]].type;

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

  const planned = d => WEEKS[weekNo(d) % WEEKS.length][weekday(d)];
  // The workout for a date, in the version for an equipment set. `swaps` holds the user's own choices per day.
  function planFor(d, swaps, set) {
    const own = swaps && byId[swaps[dayKey(d)]], base = own ? own.base : planned(d);
    return byId[idIn(base, set || 'bell')] || byId[base];
  }
  // An endurance day can be 20 minutes or a walk. These give the other one, `now` is what the day has at the moment.
  const walkFor = d => (weekday(d) < 5 ? 'o1' : WEEKS[weekNo(d) % WEEKS.length][6]); // Monday to Friday the shortest
  function indoorFor(d, now) {
    const base = byId[planned(d)].type === 'endurance' ? planned(d) : now;
    return SHORT[base] || base;
  }
  // Changes one day and leaves the rest of the week alone. Returns the new swaps object.
  function putOn(d, id, swaps) {
    const next = Object.assign({}, swaps), base = byId[id].base;
    if (base === planned(d)) delete next[dayKey(d)]; else next[dayKey(d)] = base;
    return next;
  }

  // Put workout `id` on day `d`. If another day of that week already has it, the two days trade places,
  // so the week keeps its mix. Returns the new swaps object.
  function swapTo(d, id, swaps, isLocked) {
    const next = Object.assign({}, swaps);
    const want = byId[id].base, before = planFor(d, swaps).base;
    if (before === want) return next;
    const mon = monday(d);
    for (let n = 0; n < 7; n++) {
      const other = addDays(mon, n);
      if (dayKey(other) !== dayKey(d) && planFor(other, swaps).base === want && !(isLocked && isLocked(other))) {
        next[dayKey(other)] = before;
      }
    }
    next[dayKey(d)] = want;
    return next;
  }

  /* ---- timeline ---- */
  const guided = (kind, secs, m, set) => (MOVES[m].side ? ['left', 'right'] : [undefined]).map(side => ({ kind, secs, move: m, side, set }));

  // Turns a workout into the flat list of timed steps that the player runs through.
  // kind: warm, work, rest, place (get into position), hold, cool.
  function steps(wk, lvl) {
    const at = items => items.map(it => ({ x: it.x, n: it.n[lvl], note: it.note }));
    const out = TYPES[wk.type].warm[wk.set].flatMap(m => guided('warm', WARM_SECS, m, wk.set));
    for (const b of wk.main) {
      if (b.type === 'rest') {
        // Changing the plates starts in the rest after the last set.
        const last = out[out.length - 1], before = b.load && last.kind === 'rest' ? out.pop().secs : 0;
        out.push({ kind: 'rest', secs: before + b.secs, ...(b.load && { load: b.load }) });
      }
      else if (b.type === 'amrap') out.push({ kind: 'work', secs: b.secs, items: at(b.items), amrap: true });
      else if (b.type === 'hold') {
        for (const h of b.list) {
          for (const st of h.x ? [{ kind: 'hold', secs: b.secs, items: at([h]) }] : guided('hold', b.secs, h, wk.set)) out.push({ kind: 'place', secs: b.pause }, st);
        }
      } else {
        const many = b.rounds === 1 ? b.stations.length : b.rounds;
        for (let r = 0; r < b.rounds; r++) {
          b.stations.forEach((st, s) => {
            const step = { kind: 'work', secs: b.type === 'every' ? b.secs : b.work, items: at(st), round: (b.rounds === 1 ? s : r) + 1, rounds: many };
            if (b.type === 'every') step.selfRest = true;
            if (b.type === 'flow') step.flow = true;
            if (b.march) step.march = true;
            if (b.name) step.part = b.name;
            out.push(step);
            if (b.type === 'onoff') out.push({ kind: 'rest', secs: b.rest });
          });
          if (b.type === 'flow' && b.rest) out.push({ kind: 'rest', secs: b.rest });
        }
      }
    }
    return out.concat(wk.cool.flatMap(m => guided('cool', COOL_SECS, m, wk.set)));
  }

  // Name and instructions of a warm-up or stretch step, with left and right filled in.
  const sided = (text, side) => text.replace(/\{s\}/g, side || 'left').replace(/\{o\}/g, side === 'right' ? 'left' : 'right');
  const label = st => { const m = move(st.move, st.set); return { name: m.name + (st.side ? `, ${st.side}` : ''), cue: sided(m.cue, st.side) }; };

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
  const contents = wk => [...new Set(wk.main.flatMap(partsOf).map(h => h.x || h))].map(k => EXERCISES[k] || move(k, wk.set));
  // The same with warm-up and cool-down, to see what has to be ready before the start.
  const needs = wk => [...contents(wk), ...[...TYPES[wk.type].warm[wk.set], ...wk.cool].map(m => move(m, wk.set))];

  const api = { SETS, EXERCISES, MOVES, AREAS, TYPES, LOADS, WEEKS, SHORT, WORKOUTS, WALKS, LEVELS, byId, idIn, loadOf, listFor, typeOf, typeAt, noteFor,
    dayKey, fromKey, weekday, addDays, monday, weekNo, planFor, walkFor, indoorFor, putOn, swapTo, move, steps, label, sided, logged, totals, amount, spoken,
    blockText, secsOf, partsOf, exercisesIn, contents, needs };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.Plan = api;
})(typeof window !== 'undefined' ? window : globalThis);
