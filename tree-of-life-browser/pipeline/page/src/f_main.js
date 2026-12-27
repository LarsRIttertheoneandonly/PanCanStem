// ---------- colours, views, play ----------
const COL = [['group', 'Group', 'One colour for each large group.'], ['time', 'Geological period', 'Each stretch of branch takes the colour of the period it passes through, as on the time ruler.'], ['rate', 'Speed of protein change', 'Blue: slower than the middle branch. Orange: faster. Full colour is about six times slower or faster.']];
{
  const box = $('#colours'), b = $('#bcol'), opts = COL.map(([k, t, d]) => el('button', { type: 'button', role: 'radio', 'aria-checked': k === colourBy, onclick: () => { colourBy = k; opts.forEach((o, j) => o.setAttribute('aria-checked', COL[j][0] === k)); poke(); } }, el('b', null, t), k === 'rate' ? el('span', { class: 'ramp', 'aria-hidden': 'true' }) : null, el('small', null, d))); box.append(...opts);
  b.addEventListener('click', () => { box.hidden = !box.hidden; b.setAttribute('aria-expanded', !box.hidden); if (!box.hidden) opts.find(o => o.getAttribute('aria-checked') === 'true').focus(); }); box.addEventListener('keydown', e => { const j = opts.indexOf(document.activeElement), d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const o = opts[(j + d + 3) % 3]; o.focus(); o.click(); } if (e.key === 'Escape') { box.hidden = true; b.focus(); } });
}
const isTop = () => (flight ? flight.to.pitch ?? cam.pitch : cam.pitch) > 1.2;
function setViewBtn() { const t = isTop(), b = $('#bview'), l = t ? 'Look from the side' : 'Look from above'; if (b.getAttribute('aria-label') !== l) { b.setAttribute('aria-label', l); b.title = l; b.setAttribute('aria-pressed', t); } }
$('#bview').addEventListener('click', () => { stop(); const t = isTop(); const p = t ? .27 : Math.PI / 2 - .01; fly({ ...state(), S: cam.S * topK(p) / topK(cam.pitch), ze: t ? ZE : -.12, pitch: p, fov: t ? .44 : .16, ox: 0, oy: 0 }, focusTip, 950); });
$('#bback').addEventListener('click', back);
$('#bin').addEventListener('click', () => { stop(); glide(.55); });
$('#bout').addEventListener('click', () => { stop(); glide(1.8); });
const playIcon = on => { $('#bplay svg').innerHTML = on ? '<path d="M9 6v12M15 6v12"/>' : '<path class="fill" d="M8 5.5v13l11-6.5z"/>'; $('#bplay').setAttribute('aria-label', on ? 'Pause' : 'Play through time'); };
function endPlay() { playing = null; playIcon(false); }
$('#bplay').addEventListener('click', () => { if (playing) { endPlay(); return; } stop(); const full = Math.min(4350, age[focus] * 1.06), from = T > .02 ? Math.min(T, full) : full; playing = { from, t: 0, dur: 3000 + 7000 * from / full }; playIcon(true); poke(); });
function endIntro() { introOn = false; ghost = 1; intro.classList.add('off'); setTimeout(() => poke(), 500); }
$('#skip').addEventListener('click', () => { stop(); setTime(0); });

// ---------- how to read, method, credits ----------
function about() {
  const d = $('#about'); if (!d.firstChild) {
    const forks = ND.map((o, i) => i).filter(i => !isTip(i)), interp = forks.filter(i => ND[i].m === 'i').length, one = forks.filter(i => ND[i].S?.length === 1).length, P = (...t) => el('p', null, ...t), H = t => el('h3', null, t), li = (...t) => el('li', null, ...t);
    const big = (t, f) => { const x = el('details', null, el('summary', null, t)); x.addEventListener('toggle', () => { if (x.open && x.children.length < 2) x.append(f()); }); return x; };
    const doi = r => r.d ? [' ', ext('https://doi.org/' + r.d, 'doi.org/' + r.d)] : [];
    const refs = () => el('ol', { class: 'refs' }, [...D.src].sort((a, b) => a.c.localeCompare(b.c)).map(r => li((r.f || r.c).replace(/\s*(https?:\/\/)?(dx\.)?doi\.org\/\S+/g, ''), doi(r))));
    const pics = () => el('ul', { class: 'refs' }, D.sp.map((p, s) => li(titleOf(tipNode[s]), ': ', credit(s))));
    const table = () => el('div', { class: 'tw' }, el('table', null, el('thead', null, el('tr', null, el('th', null, 'Fork'), el('th', { class: 'num' }, 'Age (Ma)'), el('th', { class: 'num' }, 'Published range'), el('th', { class: 'num' }, 'Studies'), el('th', { class: 'num' }, 'Changes per 100'))), el('tbody', null, forks.map(i => el('tr', null, el('td', null, ND[i].n, ND[i].q ? ' (order debated)' : ''), el('td', { class: 'num' }, million(age[i])), el('td', { class: 'num' }, ND[i].m === 'i' ? 'estimated' : `${million(ND[i].lo)}–${million(ND[i].hi)}`), el('td', { class: 'num' }, String(ND[i].S?.length || 0)), el('td', { class: 'num' }, per100(across(i))))))));
    d.append(el('div', { class: 'in' }, el('header', null, el('h2', { id: 'ah' }, 'How to read this tree'), el('button', { type: 'button', class: 'btn', onclick: () => d.close() }, 'Close')),
      el('ul', { class: 'plain' }, li(el('b', null, 'Height is time. '), 'A fork sits at the age when its two branches split. All branch ends are alive today, at the top.'), li(el('b', null, 'Sideways is genetic distance. '), 'The sideways length of a branch is the number of changes in its proteins. A flat branch changed quickly, a steep one slowly.'), li(el('b', null, 'Distances add up along the branches. '), `The straight gap between two branch ends is only a guide. It follows the true distance closely (correlation ${D.fit.r}).`), li(el('b', null, 'The compass direction means nothing. '), 'Groups are only spread out so that no branches cross when seen from above.'), li(el('b', null, 'The sideways scale grows as you zoom in. '), 'Close relatives differ by less than one change in a hundred. The scale bar and the grid on the time plane always show the current scale.')),
      H('Controls'), el('ul', { class: 'plain' }, li('One finger turns the tree. Two fingers zoom, move and twist.'), li('Tap a branch, fork or picture to read about it. Double-tap to fly there.'), li('Drag the time ruler at the side. The tree is solid up to that moment and faint after it. Small triangles mark events.')),
      H('Where the distances come from'), P(`I measured them for this page. They come from 161 genes shared across life (50,905 aligned positions, about ${Math.round([...D.sp.map(s => s.x)].sort((a, b) => a - b)[SPN >> 1] / 1000)},000 per species), taken from public NCBI databases. The branch lengths were fitted by maximum likelihood (RAxML-NG, LG+G4 model, one rate per gene) on a fixed tree. Bacteria and archaea share only 38 of these genes with us.`), P('Six species have no usable nuclear genes in those databases: tuatara, ginkgo, sago cycad, welwitschia, field horsetail and field hornwort. Their lengths come from mitochondrial or chloroplast genes and were rescaled using their relatives.'),
      H('Where the ages come from'), P(`The ages of ${forks.length - interp} forks are medians of published estimates from ${D.src.length} studies; ${one} of them rest on a single study. The other ${interp} are estimated from the genetic distances and marked as such. Where studies conflict, ages were shifted as little as possible so that every fork is older than the forks above it.`),
      H('What to keep in mind'), el('ul', { class: 'plain' }, li('This is a sample: 317 living species out of millions. Extinct side branches are not shown.'), li('The deepest ages and distances are the least certain. Very old changes overwrite each other, and genes sometimes jump between microbes.'), li('The branching order follows recent studies. Forks that are still debated say so.'), li('The distances are my own analysis with standard methods. They have not been peer reviewed, and other genes would give somewhat different numbers.'), li('The yes or no questions are textbook traits, not taken from the cited dating studies. Many traits were lost again in some members.')),
      H('Sources'), big(`Dating studies (${D.src.length})`, refs), big('Events on the time ruler', () => el('ul', { class: 'refs' }, D.ev.map(e => li(`${e.n}, ${million(e.a)} million years ago. ${e.c}`, doi(e))))), big(`Table of all ${forks.length} forks`, table), big(`Picture credits (${SPN})`, pics),
      P(el('small', { class: 'note' }, 'Geological periods, dates and colours: International Chronostratigraphic Chart, International Commission on Stratigraphy (Cohen, Finney, Gibbard and Fan 2013, updated), ', ext('https://creativecommons.org/licenses/by/4.0/', 'CC BY 4.0'), '. Photos: iNaturalist users and Smithsonian Open Access, licensed as listed. Typefaces: Alegreya and Alegreya Sans by Huerta Tipográfica, SIL Open Font License.'))));
    d.addEventListener('click', e => { if (e.target === d) d.close(); });
  } d.showModal(); d.querySelector('.in').scrollTop = 0;
}
$('#babout').addEventListener('click', about);

// ---------- frame loop: draws only when something changes ----------
let raf = 0, lastT = 0; const cost = []; function poke() { dirty = true; if (!raf) raf = requestAnimationFrame(frame); }
function frame(now) {
  raf = 0; const gap = now - lastT, dt = clamp(gap / 1000, .001, .05); lastT = now; dirty = false; let busy = false; const v = view;
  if (goal) { const q = calm.matches ? 1 : 1 - Math.exp(-dt * 13); let far = 0; for (const k in goal) { v[k] = lerp(v[k], goal[k], q); far = Math.max(far, Math.abs(v[k] - goal[k])); } if (far < .4) { Object.assign(v, goal); goal = null; } else busy = true; }
  if (flight) { stepFlight(dt); busy = true; }
  else { if (Math.abs(spin[0]) + Math.abs(spin[1]) > .02) { cam.yaw += spin[0] * dt; cam.pitch += spin[1] * dt; cam.fov = fovFor(cam.pitch); const f = Math.exp(-dt * 4.2); spin[0] *= f; spin[1] *= f; busy = true; } setView(); pickFocus(now); if (settle(dt)) busy = true; limits(); }
  if (relax(dt)) busy = true;
  if (playing) { const p = playing; p.t += dt * 1000; const s = clamp(p.t / p.dur, 0, 1); if (p.quiet) { cam.yaw = p.yaw - .9 * (1 - s) ** 2; ghost = 0; } setTime(p.from * (1 - s) ** 1.35, !p.quiet); if (s >= 1) { const q = p.quiet; endPlay(); if (q) endIntro(); } busy = true; }
  const dm = sel && sel !== focus ? 1 : 0; if (dimmed !== dm) { dimmed = calm.matches || Math.abs(dm - dimmed) < .02 ? dm : lerp(dimmed, dm, 1 - Math.exp(-dt * 9)); busy = true; }
  { const w = Math.log(RHO[focus] * 1.12 / coreW); if (Math.abs(w) > .002) { coreW *= Math.exp(w * (calm.matches ? 1 : 1 - Math.exp(-dt * 7))); busy = true; } }
  setView(); v.core = clamp(coreW * cam.S, .03, 3); setEdge(); scaleStep = niceStep(RHO[focus] / 3.4 * Math.min(1, .9 * v.wp / v.hp / v.core)); setCross(); if (introOn && T > 700) { units = []; cuts = []; } else pickUnits(); if (buildVeils(dt)) busy = true; keepOut(); buildScene(); layoutLabels(dt); if (fading) busy = true; paintGL(); drawLabels(); drawRuler(); follow(now);
  const ty = clamp(rulerY(T), v.y0 + 4, v.y1 - 4) - v.y0; thumb.style.top = ty + 'px'; const w = scaleStep * v.sx * v.hp; scaleE.firstChild.style.width = w + 'px'; const c = scaleStep * 100; scaleE.lastChild.textContent = `One ring: ${sig(c)} ${c === 1 ? 'change' : 'changes'} per 100 amino acids`; setViewBtn();
  if (busy || dirty) { if (gap < 120) { cost.push(gap); if (cost.length >= 40) { const m = [...cost].sort((a, b) => a - b)[20]; cost.length = 0; if (m > 26 && resK > .55) { resK *= .82; layout(); } else if (m < 12 && resK < 1) { resK = Math.min(1, resK * 1.1); layout(); } } } if (!raf) raf = requestAnimationFrame(frame); } else cost.length = 0;
}

// ---------- start ----------
if (!gl) document.body.append(el('p', { id: 'fail' }, 'This browser cannot draw 3D graphics (WebGL 2 is off or missing). Try a current version of Chrome, Samsung Internet, Firefox or Safari.'));
else {
  initGL(); glc.addEventListener('webglcontextlost', e => { e.preventDefault(); ctxLost = true; }); glc.addEventListener('webglcontextrestored', () => { ctxLost = false; initGL(); poke(); });
  addEventListener('resize', () => layout()); window.visualViewport?.addEventListener('segmentschange', () => layout()); document.fonts?.ready.then(() => { textW.clear(); layout(); });
  layout(true); const h = decodeURIComponent(location.hash.slice(1)), want = h ? ND.findIndex(o => decodeURIComponent(slug(o.n)) === h) : -1; focusTip = ref; if (want > 0) { sel = want; focusTip = isTip(want) ? want : tipIn(want); }
  { const f = frameOf(sel); setFocus(f.f, true); Object.assign(cam, { H: f.H, S: f.S, ze: f.ze }); cam.yaw = bestYaw(f.f, .7); coreW = RHO[f.f] * 1.12; } setPath(); setView(); render_panel(); mark(); setTime(0); new ResizeObserver(() => layout()).observe(top_);
  if (sel || calm.matches) { intro.classList.toggle('off', !!sel); } else { introOn = true; setTime(4300); playing = { from: 4300, t: -400, dur: 7400, quiet: 1, yaw: cam.yaw }; }
}
window.TOL = { cam, view, labelOf, rulerY, setView, go, setTime, fly, zoomBy, glide, age, get focus() { return focus; }, get units() { return units.map(i => ND[i].n); }, get T() { return T; }, get sel() { return sel; }, get labels() { return labels; }, get hits() { return hits; }, get busy() { return !!(flight || playing || goal || fading || dirty || geoBusy); }, names: byName, stop, project: (i) => { project(ex[i], ey[i], -age[i]); return [...pr]; }, nInst: () => nInst };
