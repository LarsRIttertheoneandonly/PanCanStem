// ---------- free screen area ----------
const top_ = $('#top'), panel = $('#panel'), body = $('#body'), ruler = $('#ruler'), rc = $('#rc'), rg = rc.getContext('2d'), thumb = $('#thumb'), tools = $('#tools'), nowE = $('#now'), scaleE = $('#scale'), intro = $('#intro');
let sheet = 'peek', goal = null, resK = 1, scaleStep = 1, dirty = true;
const segs = n => { try { return matchMedia(n).matches; } catch { return false; } };
let frameW = 0, frameHt = 0; function layout(jump) {
  const W = innerWidth, h = innerHeight, v = view, foldV = segs('(vertical-viewport-segments:2)'), foldH = segs('(horizontal-viewport-segments:2)'), b = document.body.classList;
  const side = foldH || !foldV && W >= 680 && W / h > .8, short = h < 520; b.toggle('side', side); b.toggle('short', short); b.toggle('fold-v', foldV); b.toggle('fold-h', foldH);
  let pw = side ? Math.round(clamp(W * .385, 290, 390)) : 0; if (foldH) { const L = visualViewport?.segments?.[1]?.left ?? window.viewport?.segments?.[1]?.left ?? W / 2; pw = W - L; }
  const st = document.documentElement.style; st.setProperty('--side', pw + 'px'); document.body.style.setProperty('--pw', pw + 'px');
  let sh = 0; if (!side) { if (foldV) { const t = visualViewport?.segments?.[1]?.top ?? window.viewport?.segments?.[1]?.top ?? h / 2; sh = h - t; } else sh = sheet === 'peek' ? 104 : sheet === 'mid' ? Math.round(clamp(h * .47, 250, 470)) : Math.round(h * .88); st.setProperty('--sheet', sh + 'px'); }
  const cover = side ? 0 : sheet === 'full' && !foldV ? Math.round(clamp(h * .47, 250, 470)) : sh; st.setProperty('--bot', cover + 'px');
  v.W = W; v.h = h; v.dpr = Math.min(3, devicePixelRatio || 1); v.res = Math.min(v.dpr, 2.25) * resK;
  const tr = top_.getBoundingClientRect(), y0 = Math.round(tr.bottom + 8), y1 = h - cover - 12, x1 = W - pw; const rx = x1 - 12 - 44; ruler.style.top = y0 + 'px'; intro.style.top = y0 + (short ? 0 : 6) + 'px'; ruler.style.height = Math.max(80, y1 - y0) + 'px';
  Object.assign(v, { x0: 8, y0, x1: rx - 14, y1 }); goal = { cx: (8 + rx - 14) / 2, cy: (y0 + y1) / 2, hp: Math.max(120, y1 - y0), wp: Math.max(120, rx - 22) };
  if (jump || !v.hp || v.hp === 1) Object.assign(v, goal); const f = flight, p = f ? f.to.pitch ?? cam.pitch : 0, moved = Math.abs(goal.wp - frameW) + Math.abs(goal.hp - frameHt) > 1, rest = () => { const c = f.to.f, r = frameOf(c, p); return [r.H, r.S, r.ze]; }, was = f && rest(); [frameW, frameHt] = [goal.wp, goal.hp];
  setFrames(goal.wp, goal.hp); if (f && moved) { const r = rest(); fly({ ...f.to, H: f.to.H * r[0] / was[0], S: f.to.S * r[1] / was[1], ze: f.to.ze + r[2] - was[2] }, f.tip, Math.max(350, f.dur - f.t)); } poke(); // folding or turning the phone during a flight: aim again for the new screen
}
function keepOut() { const r = [], add = (e, p = 4) => { if (!e.offsetParent && getComputedStyle(e).position !== 'fixed') return; const q = e.getBoundingClientRect(); if (q.width) r.push([q.left - p, q.top - p, q.right + p, q.bottom + p]); }; add(tools); add(scaleE, 2); add(thumb); if (cam.pitch > .85) r.push([view.x1 - 34, Math.max(view.y0, rulerY(0)) - 26, view.x1 + 60, view.y1]); if (nowE.classList.contains('on')) add(nowE, 2); if (!intro.classList.contains('off')) add(intro, 6); view.keep = r; }

// ---------- time ruler ----------
// The ruler is the unrolled edge of the drill core: each age sits exactly beside the core's own layer. Seen from above it turns into a plain linear scale.
let edge = [0, 0];
function setEdge() { const v = view, k = v.d, w = [-v.f[0] * k + cam.ox, -v.f[1] * k + cam.oy], q = Math.hypot(...w) || 1, R = Math.min(v.core, .6 * v.wp / v.hp), s = Math.min(.9, R / q), c = Math.sqrt(1 - s * s); w[0] /= q; w[1] /= q; edge = [-cam.ox + R * (-w[1] * c + w[0] * s), -cam.oy + R * (w[0] * c + w[1] * s)]; }
function rulerY(t) { const z = (-t - cam.z) / cam.H, l = view.cy - z * Math.max(.66, Math.cos(cam.pitch)) * view.hp, q = step01(.5, .95, cam.pitch); return q >= 1 ? l : lerp(projV(edge[0], edge[1], z)[1], l, q); }
function rulerT(y) { let a = 0, b = OLD; for (let i = 0; i < 40; i++) { const m = (a + b) / 2; if (rulerY(m) < y) a = m; else b = m; } return (a + b) / 2; }
const lum = c => (.2126 * (c[0] / 255) ** 2.2 + .7152 * (c[1] / 255) ** 2.2 + .0722 * (c[2] / 255) ** 2.2);
function drawRuler() {
  const v = view, s = v.dpr, y0 = v.y0, h = Math.max(80, v.y1 - y0), w = 92, g = rg, W = Math.round(w * s), Hh = Math.round(h * s); if (rc.width !== W || rc.height !== Hh) { rc.width = W; rc.height = Hh; rc.style.width = w + 'px'; rc.style.height = h + 'px'; }
  g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, w, h); const X = 46, B = 44, Y = t => rulerY(t) - y0, a = clamp(Y(0), 0, h), b = clamp(Y(OLD), 0, h); if (b - a < 2) return;
  g.save(); g.beginPath(); g.roundRect(X, a, B, b - a, 9); g.clip(); const L = cam.H < 235 ? EPOCHS : PERIODS; g.textAlign = 'center'; g.textBaseline = 'middle';
  for (const o of L) {
    const t = Math.max(a, Y(o.b)), u = Math.min(b, Y(o.a)); if (u <= a || t >= b || u - t < .3) continue; g.fillStyle = o.r.h; g.fillRect(X, t, B, u - t + .6); g.fillStyle = 'rgba(11,17,19,.5)'; g.fillRect(X, u - .5, B, 1); const dark = lum(o.r.c) < .19; g.fillStyle = dark ? '#fff' : '#0b1113';
    const f = `700 14px ${SANS}`, tw = measure(f, o.r.n); g.font = f; const m = (t + u) / 2; if (u - t > tw + 10) { g.save(); g.translate(X + B / 2 + 1, m); g.rotate(-Math.PI / 2); g.fillText(o.r.n, 0, 0); g.restore(); } else if (u - t > 15 && tw < B - 4) g.fillText(o.r.n, X + B / 2, m + 1);
  }
  g.restore(); const stp = niceStep(cam.H / 7.5); g.textAlign = 'right'; g.font = `500 14px ${SANS}`; g.lineWidth = 3.5; g.strokeStyle = 'rgba(11,17,19,.8)'; g.fillStyle = '#c3cbc6';
  // the unit stands in the widest gap between two numbers; without such a gap the first number carries it
  let best = null, unit; for (let t = 0; t < OLD; t += stp) { const p = Math.max(6, Y(t) + 9), q = Math.min(h - 4, Y(t + stp) - 9), k = Math.abs((p + q) / 2 - h * .55); if (q - p > 86 && (!best || Math.min(q - p, 107) > best[2] || k < best[1] && q - p > 106)) best = [(p + q) / 2, k, Math.min(q - p, 107)]; } unit = best ? '' : ' Ma';
  const ty = Y(T); for (let t = 0; t <= OLD; t += stp) { const y = Y(t); if (y < 8 || y > h - 8) continue; g.fillStyle = '#c3cbc6'; g.fillRect(X - 6, y - .5, 5, 1); if (t < 1e-6 && Math.abs(y - ty) < 30) continue; let l = 'today', below = ''; if (+t.toFixed(2)) { l = t.toLocaleString('en', { maximumFractionDigits: 2 }); if (g.measureText(l + unit).width < X - 11) l += unit; else below = unit; unit = ''; } g.strokeText(l, X - 9, y + .5); g.fillText(l, X - 9, y + .5); if (below) { g.strokeText(below, X - 9, y + 15); g.fillText(below, X - 9, y + 15); } }
  if (best) { const say = best[2] > 106 ? 'million years ago' : 'million years'; g.save(); g.translate(X - 19, best[0]); g.rotate(-Math.PI / 2); g.textAlign = 'center'; g.strokeText(say, 0, 0); g.fillStyle = '#9fb0ad'; g.fillText(say, 0, 0); g.restore(); }
  for (const e of D.ev) { const y = Y(e.a); if (y < 3 || y > h - 3) continue; g.fillStyle = '#edeae1'; g.strokeStyle = '#0b1113'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(X - 1, y - 4.5); g.lineTo(X + 6, y); g.lineTo(X - 1, y + 4.5); g.closePath(); g.fill(); g.stroke(); }
}
let nowTimer = 0;
function setTime(t, talk) { if (talk) rush = false;
  T = clamp(t, 0, OLD); if (T < cam.H * .004) T = 0; setCross(); const r = bandAt(cam.H < 235 ? EPOCHS : PERIODS, Math.min(T, OLD - 1)); accent = r.c.map(c => Math.round(lerp(c, 255, lum(r.c) < .2 ? .35 : 0)));
  const st = document.documentElement.style, hx = `rgb(${accent})`; st.setProperty('--acc', T ? hx : '#edeae1'); if (!T) accent = [237, 234, 225]; thumb.firstChild.textContent = T ? fmtMa(T).replace(' Ma', '') : 'Today'; thumb.lastChild.textContent = T ? 'Ma' : '';
  ruler.setAttribute('aria-valuenow', -Math.round(T)); ruler.setAttribute('aria-valuetext', T ? fmtAge(T) + ' ago, ' + r.n : 'today');
  if (talk) {
    const e = D.ev.find(e => Math.abs(e.a - T) < Math.max(cam.H * .009, .3)); let n = 0; for (let i = focus + 1; i <= last[focus]; i++) n += crosses[i]; const here = focus ? `These ${tips[focus]} species` : `All ${SPN} species here`;
    const say = e ? [el('b', null, e.n), `${cap(fmtAge(e.a))} ago. ${e.t}`] : T ? [el('b', null, r.n), `${cap(fmtAge(T))} ago. ` + (T >= age[0] ? 'Before the last shared ancestor of all life today.' : T >= age[focus] ? `Before the last shared ancestor of this group.` : `${here} go back to ${n} lineages.`)] : [el('b', null, 'Today'), `${tips[focus]} living species, one per lineage.`];
    nowE.replaceChildren(...say); nowE.classList.add('on'); clearTimeout(nowTimer); nowTimer = setTimeout(() => { nowE.classList.remove('on'); poke(); }, 4200);
  }
  poke();
}
{ // dragging the ruler
  let on = false; const at = e => setTime(rulerT(e.clientY), true);
  ruler.addEventListener('pointerdown', e => { stop(); on = true; ruler.setPointerCapture(e.pointerId); at(e); }); ruler.addEventListener('pointermove', e => on && at(e)); for (const t of ['pointerup', 'pointercancel']) ruler.addEventListener(t, () => on = false);
  ruler.addEventListener('keydown', e => { const d = cam.H * .01, L = cam.H < 235 ? EPOCHS : PERIODS, k = { ArrowUp: T - d, ArrowRight: T - d, ArrowDown: T + d, ArrowLeft: T + d, Home: OLD, End: 0, PageUp: Math.max(0, ...L.map(o => o.a).filter(a => a < T - 1e-6)), PageDown: Math.min(OLD, ...L.map(o => o.a).filter(a => a > T + 1e-6)) }[e.key]; if (k == null) return; e.preventDefault(); stop(); setTime(k, true); });
}

// ---------- moving the camera ----------
let flight = null, spin = [0, 0], playing = null, touching = 0, rush = false; const pastStack = [];
function stop() { flight = null; spin = [0, 0]; if (playing) endPlay(); if (introOn) { endIntro(); rush = T > 0; } }
const tipIn = i => { const r = tipNode[ND[i].r]; if (inside(r, i)) return r; while (!isTip(i)) i = tips[kA[i]] >= tips[kB[i]] ? kA[i] : kB[i]; return i; };
const state = () => ({ f: focus, H: cam.H, S: cam.S, ze: cam.ze, ox: cam.ox, oy: cam.oy, yaw: cam.yaw, pitch: cam.pitch, fov: cam.fov });
function fly(to, tip, dur) { // zooms in log steps; a sideways move first backs out to the common ancestor
  const a = state(), f1 = to.f, m = mrca(focus, f1), turn = m !== focus && m !== f1, h0 = Math.log(a.H), h1 = Math.log(to.H), l0 = Math.log(a.S), l1 = Math.log(to.S), bh = turn ? Math.max(0, Math.log(hOf[m] * .9) - (h0 + h1) / 2) : 0, bs = turn ? Math.max(0, (l0 + l1) / 2 - Math.log(soBest(m) * 1.1)) : 0;
  flight = { a, to, tip, h0, h1, l0, l1, bh, bs, t: 0, dur: calm.matches ? 0 : dur ?? clamp(850 + 170 * Math.abs(h1 - h0) + 480 * bh, 700, 2900), steps: turn ? [[.06, m], [.52, f1]] : f1 !== focus ? [[inside(f1, focus) ? .14 : .03, f1]] : [], y0: a.yaw, y1: to.yaw ?? (f1 === focus ? bestYaw(f1, a.yaw, to.pitch) : null), t1: 0 }; poke();
}
function stepFlight(dt) {
  const f = flight, a = f.a, b = f.to; f.t += dt * 1000; const t = f.dur ? clamp(f.t / f.dur, 0, 1) : 1, e = t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, u = 4 * e * (1 - e), n = 1 - Math.exp(-dt * 6);
  while (f.steps.length && t >= f.steps[0][0]) { const c = f.steps.shift()[1]; changeFocus(c, !f.dur); if (!f.steps.length) { f.y0 = cam.yaw; f.y1 = b.yaw ?? bestYaw(c, cam.yaw, b.pitch ?? cam.pitch); f.t1 = t; } }
  cam.H = Math.exp(lerp(f.h0, f.h1, e) + f.bh * u); cam.S = Math.exp(lerp(f.l0, f.l1, e) - f.bs * u); cam.ze = lerp(a.ze, b.ze, e); cam.pitch = lerp(a.pitch, b.pitch ?? a.pitch, smooth(t)); cam.fov = lerp(a.fov, b.fov ?? a.fov, smooth(t));
  if (f.y1 != null) cam.yaw = lerp(f.y0, f.y0 + wrapA(f.y1 - f.y0), smooth(clamp((t - f.t1) / Math.max(.01, 1 - f.t1), 0, 1))); const o = f.steps.length ? null : offWant(); if (o) { cam.ox += (o[0] - cam.ox) * n; cam.oy += (o[1] - cam.oy) * n; }
  if (t === 1) { if (f.tip != null) focusTip = f.tip; if (!f.dur) [cam.ox, cam.oy] = offWant(); flight = null; }
}
function limits() { cam.H = clamp(cam.H, HMIN, HMAX); cam.ze = clamp(cam.ze, -4450 / cam.H, .02); cam.pitch = clamp(cam.pitch, -.06, Math.PI / 2 - .002); const m = Math.max(.5, view.core), d = Math.hypot(cam.ox, cam.oy); if (d > m) { cam.ox *= m / d; cam.oy *= m / d; } }
function settle(dt) { // the core drifts back to the middle while it fits on the screen; the map drifts back to its best place
  const w = flat01(cam.pitch), o = offWant(), k = so(focus), m = lerp(Math.max(0, view.core - .42 * view.wp / view.hp), Math.max(0, cam.S / k - 1) * .6, w), dx = cam.ox - o[0], dy = cam.oy - o[1], d = Math.hypot(dx, dy), ease = r => calm.matches ? 1 : 1 - Math.exp(-dt * r); let busy = false;
  if (d > m + .001) { const q = lerp(d, m, ease(touching ? 2.2 : 6)) / d; cam.ox = o[0] + dx * q; cam.oy = o[1] + dy * q; busy = true; }
  const r = Math.log(sWant(cam.H) / cam.S); if (Math.abs(r) > .002) { cam.S *= Math.exp(r * ease(6)); busy = true; }
  if (w > .9 && !touching && turnTo === focus && !geoBusy) { const y = bestYaw(focus, cam.yaw) - cam.yaw; if (k > topBest(focus).k * .8 || Math.abs(y) < .01) turnTo = -1; else { cam.yaw += y * ease(4); busy = true; } } return busy;
}
let turnTo = -1; // after opening a group by hand in the top view, the map turns to fill the screen
function zoomBy(f, P) { // zoom about a fixed point of the scene; seen from above, the map keeps up with the fingers
  let H = clamp(cam.H * f, HMIN, HMAX); const s0 = sWant(cam.H), w = flat01(cam.pitch); if (w > .5) { let lo = Math.log(HMIN), hi = Math.log(HMAX); for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; if (sWant(Math.exp(m)) * f > s0) lo = m; else hi = m; } H = Math.exp((lo + hi) / 2); }
  const S = cam.S * sWant(H) / s0;
  if (P) { const dx = (P[0] - cam.x) * cam.S, dy = (P[1] - cam.y) * cam.S, dz = (P[2] - cam.z) / cam.H; cam.ox = (P[0] - dx / S - ex[focus]) * S; cam.oy = (P[1] - dy / S - ey[focus]) * S; cam.ze = P[2] / H - dz; }
  if (H > cam.H) cam.ze = lerp(cam.ze, ZE, clamp(Math.log(H / cam.H) * 1.1, 0, 1)); cam.ze = lerp(cam.ze, -.12, w); cam.H = H; cam.S = S; limits(); setView();
}
function nearest(sx, sy, max) { // closest visible branch on screen
  let best = max, id = -1, P = null; const v = view, lim = v.core * 1.2; setView();
  for (let i = 1; i < N; i++) {
    if (vis[i] < .4) { if (!inside(focus, i)) i = last[i]; continue; } const p = par[i], stem = inside(focus, i); if (!stem && Math.max(extent(p) * v.sx, age[p] * v.sz * .5) * v.hp < 3) { i = last[i]; continue; } const q = i * V; let X = 0, Y = 0, E = -1;
    for (let j = 0; j < V; j += j === BEND ? 1 : 2) { project(gx[q + j], gy[q + j], gz[q + j]); const x = pr[0], y = pr[1], e = pr[2], far = Math.hypot(gx[q + j] - ex[focus], gy[q + j] - ey[focus]) * v.sx > lim; if (E > .3 && e > .3 && !far) { const dx = x - X, dy = y - Y, t = clamp(((sx - X) * dx + (sy - Y) * dy) / (dx * dx + dy * dy || 1), 0, 1), d = Math.hypot(sx - X - t * dx, sy - Y - t * dy) * (1 + .5 * Math.max(0, lerp(E, e, t) / v.d - 1)); if (d < best) { best = d; id = i; const j0 = j === BEND + 1 ? BEND : j - 2; P = [lerp(gx[q + j0], gx[q + j], t), lerp(gy[q + j0], gy[q + j], t), lerp(gz[q + j0], gz[q + j], t)]; } } X = x; Y = y; E = far ? -1 : e; }
  }
  return { id, P, d: best };
}
const tipNear = (x, y, c) => { let b = -1, m = 1e9; for (let i = c; i <= last[c]; i++) if (isTip(i)) { const d = Math.hypot(ex[i] - x, ey[i] - y); if (d < m) { m = d; b = i; } } return b; };
function anchor(sx, sy) { // what the fingers hold: a picture's group, else the nearest branch
  const h = hits.find(r => sx > r[0] - 8 && sx < r[2] + 8 && sy > r[1] - 8 && sy < r[3] + 8); if (h && !labels.has(h[4])) { const i = h[4]; if (!inside(focusTip, i)) focusTip = tipIn(i); return [ex[i], ey[i], -age[i]]; } if (h && cnt[h[4]]) { const i = h[4]; focusTip = tipIn(i); return [msx[i] / cnt[i], msy[i] / cnt[i], -TL]; }
  const n = nearest(sx, sy, 110); if (n.id > 0) { focusTip = tipNear(n.P[0], n.P[1], n.id); return n.P; } return null;
}

// ---------- touch, mouse, keys ----------
const fovFor = p => lerp(.44, .16, step01(1.1, 1.5, p));
function glide(f) { // a short smooth zoom step along the current lineage
  const s = state(), c = focus, k = clamp(cam.H * f, HMIN, HMAX); zoomBy(f, null); let q = focus; for (;;) { if (isTip(q)) { q = par[q]; break; } const d = inside(focusTip, kA[q]) ? kA[q] : kB[q]; if (!inside(focusTip, q) || isTip(d) || k > .97 * Math.sqrt(hOf[q] * hOf[d])) break; q = d; } while (q && k > 1.03 * Math.sqrt(hOf[q] * hOf[par[q]])) q = par[q];
  const to = { ...state(), f: q, S: sNatural(k), yaw: null, ze: f > 1 ? lerp(s.ze, ZE, .5) : s.ze }; Object.assign(cam, s); fly(to, focusTip, 480);
}
{
  const pts = new Map(); let g = null, tap = null, lastTap = null;
  const two = () => { const [a, b] = [...pts.values()]; return { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2, d: Math.max(20, Math.hypot(a.x - b.x, a.y - b.y)), a: Math.atan2(b.y - a.y, b.x - a.x) }; };
  const pan = (dx, dy) => { const v = view, a = -dx / v.hp, b = dy / v.hp, f = step01(.45, 1, cam.pitch); setView(); cam.ox += v.r[0] * a + v.u[0] * b * f; cam.oy += v.r[1] * a + v.u[1] * b * f; cam.ze += b * lerp(1 / Math.max(.6, v.u[2]), v.u[2], f); limits(); };
  ov.addEventListener('pointerdown', e => { const was = introOn; stop(); touching = pts.size + 1; try { ov.setPointerCapture(e.pointerId); } catch { } pts.set(e.pointerId, { x: e.clientX, y: e.clientY }); ov.focus({ preventScroll: true }); $('#colours').hidden = true; $('#bcol').setAttribute('aria-expanded', false); if (pts.size === 1) { tap = { x: e.clientX, y: e.clientY, t: e.timeStamp }; g = e.button === 2 || e.shiftKey || e.button === 1 ? { pan: 1 } : {}; if (was) tap = null; } else { tap = null; const t = two(); g = { ...t, P: anchor(t.x, t.y) }; } });
  ov.addEventListener('pointermove', e => {
    const p = pts.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse') { const h = hits.some(r => e.clientX > r[0] && e.clientX < r[2] && e.clientY > r[1] && e.clientY < r[3]); ov.classList.toggle('hit', h); } return; } const dx = e.clientX - p.x, dy = e.clientY - p.y; if (tap && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) < 9) return; if (tap) { tap = null; ov.classList.add('grab'); } p.x = e.clientX; p.y = e.clientY;
    if (pts.size === 1) { if (g.pan) pan(dx, dy); else { const s = 3.1 / Math.min(view.W, view.h); cam.yaw -= dx * s; cam.pitch += dy * s; cam.fov = fovFor(cam.pitch); const ms = Math.max(4, e.timeStamp - (g.t ?? e.timeStamp - 16)) / 1000, q = g.v ? .55 : 1; g.v = [lerp(g.v?.[0] ?? 0, -dx * s / ms, q), lerp(g.v?.[1] ?? 0, dy * s / ms, q)]; spin = [clamp(g.v[0], -4, 4), clamp(g.v[1], -3, 3)]; g.t = e.timeStamp; limits(); } }
    else { const t = two(); if (cam.pitch > .5) cam.yaw += wrapA(t.a - g.a) * Math.sin(cam.pitch); setView(); zoomBy(g.d / t.d, g.P); pan(t.x - g.x, t.y - g.y); Object.assign(g, t); } poke();
  });
  const up = e => {
    if (!pts.delete(e.pointerId)) return; touching = pts.size; ov.classList.remove('grab'); if (pts.size === 1) { const p = [...pts.values()][0]; g = {}; tap = null; spin = [0, 0]; return; } if (e.type === 'pointercancel') { tap = null; return; }
    if (tap && e.timeStamp - tap.t < 600) { const x = e.clientX, y = e.clientY; spin = [0, 0]; if (lastTap && e.timeStamp - lastTap.t < 330 && Math.hypot(x - lastTap.x, y - lastTap.y) < 34) { lastTap = null; doubleTap(x, y); } else { lastTap = { x, y, t: e.timeStamp }; singleTap(x, y); } } else if (!g?.t || e.timeStamp - g.t > 60 || calm.matches) spin = [0, 0]; tap = null; poke();
  };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up); ov.addEventListener('contextmenu', e => e.preventDefault());
  let wt = 0, wP = null; ov.addEventListener('wheel', e => { e.preventDefault(); stop(); if (e.timeStamp - wt > 260 || !wP) wP = anchor(e.clientX, e.clientY); wt = e.timeStamp; zoomBy(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -160, 160) * (e.ctrlKey ? .009 : .0021)), wP); poke(); }, { passive: false });
  const pick = (x, y) => { const h = hits.find(r => x > r[0] && x < r[2] && y > r[1] && y < r[3]); if (h) return { id: h[4], label: 1 }; const n = nearest(x, y, 26); if (n.id < 0) return null; const p = par[n.id]; project(ex[n.id], ey[n.id], -age[n.id]); if (Math.hypot(pr[0] - x, pr[1] - y) < 24) return n; if (p > 0) { project(ex[p], ey[p], -age[p]); if (Math.hypot(pr[0] - x, pr[1] - y) < 20) return { id: p }; } return n; };
  const singleTap = (x, y) => { const p = pick(x, y); if (!p) return; go(p.id, { fly: p.label && p.id !== focus }); };
  const doubleTap = (x, y) => { const p = pick(x, y); if (p) go(p.id, { fly: true }); else { glide(.5); } };
  ov.addEventListener('keydown', e => { const k = e.key, r = .12, c = null; let ok = true; if (k[0] === 'A' || k === '+' || k === '-') stop(); if (k === 'ArrowLeft') cam.yaw -= r; else if (k === 'ArrowRight') cam.yaw += r; else if (k === 'ArrowUp') cam.pitch += r; else if (k === 'ArrowDown') cam.pitch -= r; else if (k === '+' || k === '=') zoomBy(.8, c); else if (k === '-') zoomBy(1.25, c); else if (k === 'PageUp') setTime(T - cam.H * .02, true); else if (k === 'PageDown') setTime(T + cam.H * .02, true); else if (k === 'Home') go(0, { fly: true }); else if (k === 'Backspace') back(); else ok = false; if (ok) { e.preventDefault(); limits(); poke(); } });
}
