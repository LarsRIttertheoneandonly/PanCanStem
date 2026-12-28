// Stands in for the Android side (MainActivity.Bridge) when the screens run in a normal browser.
// Uses localStorage where the app uses its database, so a page reload behaves like an app restart.
(() => {
  const read = () => JSON.parse(localStorage.getItem('docs') || '{}');
  const calls = window.calls = [];
  const flags = Object.assign({ notif: true, fsi: true, battery: true, volume: 7, h24: true }, window.mockStatus);
  let alarms = null, route = window.mockRoute || '';
  const next = () => {
    if (!alarms || !alarms.on) return 0;
    for (let n = 0; n < 8; n++) {
      const d = new Date(); d.setDate(d.getDate() + n);
      const a = alarms.days[(d.getDay() + 6) % 7], [h, m] = a.t.split(':');
      d.setHours(+h, +m, 0, 0);
      const done = Object.keys(read()).some(k => k.startsWith(`session/${window.Plan.dayKey(d)}:`));
      if (a.on && d > new Date() && !done) return d.getTime();
    }
    return 0;
  };
  const log = name => (...a) => { calls.push([name, ...a]); };
  window.Native = {
    load: () => { const out = {}; for (const [k, v] of Object.entries(read())) (out[k.split('/')[0]] ||= []).push(v); return JSON.stringify(out); },
    write: json => {
      if (window.failWrites) return 'disk full';
      const docs = read();
      for (const o of JSON.parse(json)) { if (o.del) delete docs[`${o.t}/${o.id}`]; else docs[`${o.t}/${o.id}`] = o.doc; }
      localStorage.setItem('docs', JSON.stringify(docs));
      return '';
    },
    setAlarms: json => { alarms = JSON.parse(json); calls.push(['setAlarms', alarms]); },
    setPlan: json => { calls.push(['setPlan', JSON.parse(json)]); },
    setWalk: json => { calls.push(['setWalk', json && JSON.parse(json)]); },
    status: () => JSON.stringify({ ...flags, next: next() }),
    takeRoute: () => { const r = route; route = ''; return r; },
    setRoute: r => { route = r; },
    fix: log('fix'), testAlarm: log('testAlarm'), keepAwake: log('keepAwake'), darkBars: log('darkBars'), speak: log('speak'), hush: log('hush'), buzz: log('buzz'), canGoBack: log('canGoBack'),
  };
})();
