// ---------- framing: every group fills the core at its own time span and its own genetic magnification ----------
const ZE = -.285, hOf = new Float64Array(N), sOf = new Float64Array(N); let coreW = RHO[0] * 1.12, focusTip = tipNode[0];
for (let i = 0; i < N; i++) hOf[i] = Math.max(splitAge(i) * 1.66, 1.6);
let topScale = .76;
function setFrames(wp, hp) { const a = clamp(wp / hp, .3, 1.5), r = clamp(.41 * a, .1, .47); topScale = clamp(Math.min(.5 * wp - 62, .5 * hp - 62) / hp / 1.12 / r, .35, 1); for (let i = 0; i < N; i++) if (!isTip(i)) sOf[i] = r / RHO[i]; }
const topK = p => lerp(1, topScale, step01(.6, 1.2, p));
const HMIN = 1.2, HMAX = 8600;
function sNatural(H) { // sideways magnification for a height window, following the lineage under the fingers
  let c = par[focusTip]; if (H <= hOf[c]) return sOf[c] * hOf[c] / H; while (par[c] >= 0 && hOf[par[c]] < H) c = par[c]; const p = par[c]; if (p < 0) return sOf[c] * hOf[c] / H;
  const t = Math.log(H / hOf[c]) / Math.max(1e-6, Math.log(hOf[p] / hOf[c])); return Math.exp(lerp(Math.log(sOf[c]), Math.log(sOf[p]), clamp(t, 0, 1)));
}
const viewTop = H => -(cam.ze + .4) * H; // age at the top of the free area; negative while today is in view
const sWant = H => topK(cam.pitch) * sSide(H), sSide = H => { let c = par[focusTip]; while (par[c] >= 0 && hOf[c] < H * .999) c = par[c]; return c !== focus && inside(c, focus) && age[c] < viewTop(H) + .12 * H ? sOf[focus] * hOf[focus] / Math.min(H, hOf[focus]) : sNatural(H); };
let focusAt = 0;
function pickFocus(now) { // opens and closes groups while zooming by hand
  let f = focus; const H = cam.H, top = viewTop(H); if (!inside(focusTip, f)) f = mrca(f, focusTip);
  for (;;) { if (isTip(f)) { f = par[f]; break; } const d = inside(focusTip, kA[f]) ? kA[f] : kB[f]; if (isTip(d) || H > .97 * Math.sqrt(hOf[f] * hOf[d]) || age[d] < top + .1 * H) break; f = d; }
  while (f && (H > 1.03 * Math.sqrt(hOf[f] * hOf[par[f]]) || age[f] < top + .03 * H)) f = par[f];
  if (f !== focus && now - focusAt > 240) { focusAt = now; changeFocus(f); }
}
function changeFocus(c, snap) { const x = cam.x, y = cam.y; setFocus(c, snap); cam.ox = snap ? 0 : (x - ex[c]) * cam.S; cam.oy = snap ? 0 : (y - ey[c]) * cam.S; if (snap) coreW = RHO[c] * 1.12; }
const frameOf = (i, p = cam.pitch) => { const c = isTip(i) ? par[i] : i; return { f: c, H: hOf[c], S: sOf[c] * topK(p), ze: ZE, ox: 0, oy: 0 }; };
const bestYaw = (c, from) => { let a = ht[kA[c]] + .38 - Math.PI / 2, d = wrapA(a - from); if (Math.abs(d) > Math.PI / 2) d = wrapA(d + Math.PI); return from + d; }; // the two sides of the fork end up left and right

// ---------- what crosses a moment in time ----------
const crossX = new Float64Array(N), crossY = new Float64Array(N), crosses = new Uint8Array(N), labX = new Float64Array(N), labY = new Float64Array(N), labC = new Uint8Array(N); let alive = 0, TL = 0, crossKey = '';
function along(i, t, out) { const p = par[i], u = clamp((age[p] - t) / (age[p] - age[i]), 0, 1), j = u >= TURN ? BEND : Math.min(BEND - 1, u / TURN * BEND | 0), f = (u - uOf[j]) / (uOf[j + 1] - uOf[j]), q = i * V + j; out[0] = lerp(gx[q], gx[q + 1], f); out[1] = lerp(gy[q], gy[q + 1], f); }
const xy = [0, 0];
function crossing(t, X, Y, C) { let n = 0; for (let i = 1; i < N; i++) { C[i] = 0; const p = par[i]; if (!(age[p] > t && age[i] <= t)) continue; n++; if (vis[i] <= .02 && !vt[i]) continue; along(i, t, xy); X[i] = xy[0]; Y[i] = xy[1]; C[i] = 1; } return n; }
function setCross() { TL = Math.max(T, viewTop(cam.H) + .04 * cam.H); const k = T + '|' + TL + '|' + geoVer; if (k === crossKey) return; crossKey = k; alive = crossing(T, crossX, crossY, crosses); if (TL === T) { labX.set(crossX); labY.set(crossY); labC.set(crosses); } else crossing(TL, labX, labY, labC); }

// ---------- which groups are shown as one: the budget of pictures is spent on the largest groups first ----------
const cx0 = new Float64Array(N), cx1 = new Float64Array(N), cy0 = new Float64Array(N), cy1 = new Float64Array(N), msx = new Float64Array(N), msy = new Float64Array(N), cnt = new Int32Array(N), wasCut = new Uint8Array(N); let units = [], cuts = []; const shown = new Set(), rank = i => FAME(i) * (labels.has(i) ? 1.15 : 1) + (i === sel ? 1e6 : 0) + (isTip(i) && tips[focus] < 30 ? 1 : 0);
let sel = 0, ref = byName.get('Homo sapiens'), colourBy = 'group', cmpOn = false, dimmed = 0;
function pickUnits() {
  const v = view, lo = focus, hi = last[focus]; cnt.fill(0, lo, hi + 1); units = []; cuts = [];
  if (TL >= age[focus]) { let i = focus; while (i > 0 && !labC[i]) i = par[i]; if (i) { cnt[i] = 1; msx[i] = labX[i]; msy[i] = labY[i]; units.push(i); shown.clear(); shown.add(i); } return; }
  for (let i = hi; i > lo; i--) {
    if (labC[i]) { cx0[i] = cx1[i] = msx[i] = labX[i]; cy0[i] = cy1[i] = msy[i] = labY[i]; cnt[i] = 1; } if (!cnt[i] || labC[par[i]]) continue; const p = par[i];
    if (!cnt[p]) { cx0[p] = cx0[i]; cx1[p] = cx1[i]; cy0[p] = cy0[i]; cy1[p] = cy1[i]; msx[p] = msx[i]; msy[p] = msy[i]; cnt[p] = cnt[i]; } else { cx0[p] = Math.min(cx0[p], cx0[i]); cx1[p] = Math.max(cx1[p], cx1[i]); cy0[p] = Math.min(cy0[p], cy0[i]); cy1[p] = Math.max(cy1[p], cy1[i]); msx[p] += msx[i]; msy[p] += msy[i]; cnt[p] += cnt[i]; }
  }
  const px = i => Math.max(cx1[i] - cx0[i], cy1[i] - cy0[i]) * cam.S * v.hp, B = picBudget(), forced = i => sel !== i && inside(sel, i) && sel > focus, seen = i => { project(msx[i] / cnt[i], msy[i] / cnt[i], -TL); return pr[0] > v.x0 - 70 && pr[0] < v.x1 + 70 && pr[1] > v.y0 - 120 && pr[1] < v.y1 + 90; };
  let U = [focus]; const most = Math.round(B * 2.3); // familiar groups stay whole as long as they are small on screen; the backbone between them is split first
  for (let g = 0; g < 70; g++) {
    let b = -1, m = 0; U.forEach((i, j) => { if (labC[i] || cnt[i] < 2) return; const w = px(i), f = forced(i), k = known.has(ND[i].n), h = wasCut[i] ? .8 : 1; if (!f && i !== focus && w < (k ? 54 : 15) * h) return; if (!f && U.length >= most + (wasCut[i] ? 1 : 0)) return; const s = (w + 10) * Math.sqrt(tips[i]) * (k ? step01(60, 200, w) * .7 + .1 : 2) / h * (f ? 1e6 : 1) * (seen(i) ? 1 : 1e-3); if (s > m) { m = s; b = j; } });
    if (b < 0) break; const i = U[b]; cuts.push(i); U.splice(b, 1, ...[kA[i], kB[i]].filter(c => cnt[c]));
  }
  shown.clear(); [...U].sort((a, b) => rank(b) - rank(a)).slice(0, B).forEach(i => shown.add(i)); if (sel > focus) for (const i of U) if (i === sel || inside(sel, i)) shown.add(i);
  wasCut.fill(0); for (const i of cuts) wasCut[i] = 1; units = U;
}

// ---------- veils: each group's outline followed through time ----------
const veilA = new Map(), vCos = new Float64Array(VA), vSin = new Float64Array(VA), hb = new Float64Array(VA * VS), hx = new Float64Array(VA * VS), hy = new Float64Array(VA * VS), isles = []; let veilKey = '';
for (let a = 0; a < VA; a++) { vCos[a] = Math.cos(a / VA * TAU); vSin[a] = Math.sin(a / VA * TAU); }
function buildVeils(dt) {
  let moving = false; const want = new Set(units.filter(i => !crosses[i] && !isTip(i) && age[i] > T && tips[i] > 1)); for (const i of want) if (!veilA.has(i)) veilA.set(i, calm.matches ? 1 : 0);
  for (const [i, a] of veilA) { const to = want.has(i) && vt[i] ? 1 : 0, b = calm.matches ? to : clamp(a + Math.sign(to - a) * dt * 3.2, 0, 1); if (b !== a) moving = true; if (b <= 0 && !to) veilA.delete(i); else veilA.set(i, b); }
  const key = [...veilA].map(e => e[0] + ':' + e[1].toFixed(2)).join() + '|' + T + '|' + geoVer + '|' + sel; if (key === veilKey) return moving; veilKey = key; let n = 0; isles.length = 0; const c = colGroup, x0 = ex[focus], y0 = ey[focus];
  for (const [u, al] of veilA) {
    if (n >= MAXU) break; if (T >= age[u]) continue; const A = age[u] - T, K = VS - 1; hb.fill(-1e9);
    for (let i = u + 1; i <= last[u]; i++) {
      const s0 = Math.max(0, Math.ceil((age[i] - T) / A * K - 1e-9)), s1 = Math.min(K, Math.ceil((age[par[i]] - T) / A * K - 1e-9) - 1);
      for (let s = s0; s <= s1; s++) { along(i, T + A * s / K, xy); const X = xy[0], Y = xy[1]; for (let a = 0, q = s * VA; a < VA; a++, q++) { const d = X * vCos[a] + Y * vSin[a]; if (d > hb[q]) { hb[q] = d; hx[q] = X; hy[q] = Y; } } }
    }
    const on = (!sel || inside(u, sel) || inside(sel, u) ? 1 : .35) * al, isle = { u, on, p: [] };
    for (let s = 0; s < VS; s++) for (let a = 0; a < VA; a++) { const q = s * VA + a, o = (n * VA * VS + q) * 5, X = hb[q] > -1e8 ? hx[q] : ex[u], Y = hb[q] > -1e8 ? hy[q] : ey[u]; veil[o] = X - x0; veil[o + 1] = Y - y0; veil[o + 2] = -(T + A * s / K); veil[o + 3] = a / VA * TAU; const b = o * 4 + 16; veilB[b] = c[u * 3]; veilB[b + 1] = c[u * 3 + 1]; veilB[b + 2] = c[u * 3 + 2]; veilB[b + 3] = 46 * on * (1 - s / K) ** .7; if (!s) isle.p.push(X, Y); }
    isles.push(isle); n++;
  }
  nVeil = n; veilDirty = true; return moving;
}

// ---------- branch geometry for this view ----------
const path = new Uint8Array(N);
function setPath() { path.fill(0); if (isTip(sel)) { const m = cmpOn && sel !== ref ? mrca(sel, ref) : focus; for (const s of cmpOn && sel !== ref ? [sel, ref] : [sel]) for (let i = s; i > 0 && i !== m; i = par[i]) path[i] = 1; } }
function buildScene() {
  const v = view, s = v.res, sx = v.sx, sz = v.sz, px = v.hp, cx = cam.x, cy = cam.y, cz = cam.z, part = sel > 0 && sel !== focus && inside(sel, focus); let n = 0;
  const cols = colourBy === 'rate' ? colRate : colGroup, thick = clamp(v.hp / 780, .75, 1.25);
  const put = (x0, y0, z0, w0, x1, y1, z1, w1, r, g, b, a) => { if (n >= MAXI) return; const o = n * FL; inst[o] = x0; inst[o + 1] = y0; inst[o + 2] = z0; inst[o + 3] = w0; inst[o + 4] = x1; inst[o + 5] = y1; inst[o + 6] = z1; inst[o + 7] = w1; const q = o * 4 + 32; instB[q] = r; instB[q + 1] = g; instB[q + 2] = b; instB[q + 3] = a; n++; };
  const wOf = i => .7 + .43 * Math.log2(1 + tips[i]), lx = view.core * 1.35;
  for (let i = 1; i < N; i++) {
    const p = par[i], stem = !(i > focus && i <= last[focus]) && inside(focus, i); if (vis[i] <= .01) { if (!inside(focus, i)) i = last[i]; continue; }
    const S = stem ? 1e3 : Math.max(extent(p) * sx, (age[p] - T > 0 ? age[p] : 0) * sz * .5) * px; if (S < 1.2) { i = last[i]; continue; } // smaller than a pixel: skip the whole group
    if ((-age[p] - cz) * sz > 1.4 || (-age[i] - cz) * sz < -1.9) continue; const q = i * V; if (!stem && Math.hypot(gx[q] - ex[focus], gy[q] - ey[focus]) * sx > lx && Math.hypot(ex[i] - ex[focus], ey[i] - ey[focus]) * sx > lx) continue;
    const lim = stem ? 9 : .3 * extent(p) * sx * px / Math.sqrt(tips[p]) + .5, on = !part || inside(i, sel) || path[i]; let w = Math.min(wOf(i), lim) * thick, wa = Math.max(w, Math.min(wOf(p) * .78, lim, w * 1.6) * thick), em = 255 * vis[i] * (on ? 1 : lerp(1, .42, dimmed)); if (path[i]) { w = Math.max(w * 1.8, 2.1); wa = w; }
    w *= s; wa *= s; const c = i * 3, cp = (i === focus || p === 0 ? i : p) * 3, R = cols[c], G = cols[c + 1], B = cols[c + 2], R0 = cols[cp], G0 = cols[cp + 1], B0 = cols[cp + 2]; let ax = (gx[q] - cx) * sx, ay = (gy[q] - cy) * sx, az = (gz[q] - cz) * sz;
    const step = S < 34 ? 7 : S < 130 ? 2 : 1;
    for (let j = step; ; j += step) { if (j > V - 1) j = V - 1; else if (j > BEND - step && j < V - 1) j = BEND; const bx = (gx[q + j] - cx) * sx, by = (gy[q + j] - cy) * sx, bz = (gz[q + j] - cz) * sz, f = Math.min(1, uOf[j] / TURN), e = Math.min(1, uOf[Math.max(0, j - step)] / TURN), k = path[i] ? .55 : 0, r = lerp(lerp(R0, R, e), 237, k), g = lerp(lerp(G0, G, e), 234, k), b = lerp(lerp(B0, B, e), 225, k); put(ax, ay, az, lerp(wa, w, e), bx, by, bz, lerp(wa, w, f), r, g, b, em); if (j >= V - 1) break; ax = bx; ay = by; az = bz; }
    if (!isTip(i) && !stem && extent(i) * sx * px > 18) { const X = (ex[i] - cx) * sx, Y = (ey[i] - cy) * sx, Z = (-age[i] - cz) * sz, r = Math.min(3.7, 1.7 + extent(i) * sx * px / 170) * s * thick; put(X, Y, Z, r, X, Y, Z, r, 237, 234, 225, em); }
  }
  { const i = focus, X = (ex[i] - cx) * sx, Y = (ey[i] - cy) * sx, Z = (-age[i] - cz) * sz; put(X, Y, Z, 4.4 * s, X, Y, Z, 4.4 * s, 237, 234, 225, 255); }
  if (sel >= focus && !isTip(sel) && ND[sel].hi > ND[sel].lo && (sel || !introOn)) { const X = (ex[sel] - cx) * sx, Y = (ey[sel] - cy) * sx, a = (-ND[sel].hi - cz) * sz, b = (-ND[sel].lo - cz) * sz; put(X, Y, a, .8 * s, X, Y, b, .8 * s, 237, 234, 225, 255); for (const z of [a, b]) put(X, Y, z, 2.2 * s, X, Y, z, 2.2 * s, 237, 234, 225, 255); }
  const zp = (-T - cz) * sz, eps = 5 / v.hp; for (const o of isles) { const c = o.u * 3, P = o.p; for (let a = 0; a < VA; a++) { const b = (a + 1) % VA; put((P[a * 2] - cx) * sx + vCos[a] * eps, (P[a * 2 + 1] - cy) * sx + vSin[a] * eps, zp, .75 * s, (P[b * 2] - cx) * sx + vCos[b] * eps, (P[b * 2 + 1] - cy) * sx + vSin[b] * eps, zp, .75 * s, lerp(colGroup[c], 255, .2), lerp(colGroup[c + 1], 255, .2), lerp(colGroup[c + 2], 255, .2), 215 * o.on); } }
  nInst = n; let m = 0; const big = clamp(5 + 24 / Math.sqrt(Math.max(4, alive)), 6, 12) * s;
  if (T > .02) for (let i = 1; i < N && m < SPN; i++) if (crosses[i]) { const o = m * 5, c = i * 3; spark[o] = (crossX[i] - cx) * sx; spark[o + 1] = (crossY[i] - cy) * sx; spark[o + 2] = zp; spark[o + 3] = Math.min(big, (2.2 + extent(par[i]) * sx * px * .25) * s); const on = !part || inside(i, sel) || path[i]; sparkB.set([lerp(colGroup[c], 255, .35), lerp(colGroup[c + 1], 255, .35), lerp(colGroup[c + 2], 255, .35), (on ? 225 : 80) * vis[i]], o * 4 + 16); m++; }
  nSpark = m;
}

// ---------- pictures ----------
const atlas = [], picC = new Map(), ATL = window.ATLAS;
ATL.forEach((src, i) => { const im = new Image(); im.decoding = 'async'; im.onload = () => { atlas[i] = im; picC.clear(); poke(); }; im.src = src; });
const picPos = s => `${(s % 64 % 8) / 7 * 100}% ${((s % 64) >> 3) / 7 * 100}%`, picStyle = s => ({ 'background-image': `url("${ATL[s >> 6]}")`, 'background-position': picPos(s) });
function roundPic(s) { // cached round thumbnail
  let c = picC.get(s); if (c) return c; const im = atlas[s >> 6], d = Math.round(60 * view.dpr); if (!im) return null; c = document.createElement('canvas'); c.width = c.height = d; const g = c.getContext('2d'); g.beginPath(); g.arc(d / 2, d / 2, d / 2 - .5, 0, TAU); g.clip(); g.imageSmoothingQuality = 'high'; const q = s % 64; g.drawImage(im, (q % 8) * 256 + 3, (q >> 3) * 256 + 3, 250, 250, 0, 0, d, d); if (picC.size > 200) picC.clear(); picC.set(s, c); return c;
}

const known = new Set('Bacteria|Eukaryota|Metazoa|Bilateria|Fungi|Viridiplantae|Embryophyta|Spermatophyta|Magnoliopsida|Vertebrata|Gnathostomata|Osteichthyes|Tetrapoda|Amniota|Mammalia|Placentalia|Primates|Hominidae|Homininae|Hominini|Rodentia|Carnivora|Cetacea|Chiroptera|Marsupialia|Sauropsida|Squamata|Serpentes|Archosauria|Aves|Neoaves|Passeriformes|Amphibia|Anura|Actinopterygii|Teleostei|Chondrichthyes|Arthropoda|Insecta|Pterygota|Holometabola|Coleoptera|Diptera|Lepidoptera|Hymenoptera|Mollusca|Cephalopoda|Cnidaria|Porifera|Echinodermata|Chordata|Ascomycota|Basidiomycota|Dikarya|Opisthokonta|Liliopsida|Poaceae|Asterids|Rosids|Tracheophyta|Arachnida|Pancrustacea|Decapoda|Cyanobacteriota|Simiiformes|Laurasiatheria|Artiodactyla|Felidae|Nematoda|Protostomia|Deuterostomia|Archaeplastida|Alveolata|Crocodylia|Testudines|Elasmobranchii|Discoba|SAR|Amoebozoa|Rhodophyta|Chlorophyta|Annelida|Tardigrada|Choanoflagellata|Ctenophora|Myriapoda|Chelicerata|Multicrustacea|Hemiptera|Acercaria|Polyneoptera|Lagomorpha|Glires|Eulipotyphla|Perissodactyla|Xenarthra|Afrotheria|Monotremata|Strepsirrhini|Platyrrhini|Cercopithecidae|Hominoidea|Pecora|Whippomorpha|Feliformia|Caniformia|Galloanserae|Palaeognathae|Elementaves|Afroaves|Psittaciformes|Lepidosauria|Iguania|Otocephala|Percomorpha|Euteleostei|Bryophytes|Lycopodiopsida|Polypodiopsida|Acrogymnospermae|Terrabacteria|Gracilicutes|Spirochaetota|Pseudomonadota|Euryarchaeota|Thermoproteota|Agaricomycotina|Mucoromycota|Pezizomycotina|Gastropoda|Bivalvia|Commelinids|Superasterids|Malvids|Fabids|Aculeata'.split('|')), FAME = i => Math.sqrt(tips[i]) * (known.has(ND[i].n) ? 3 : 1);
// ---------- labels: a picture floats over each group's place on the time plane ----------
const ov = $('#ov'), g2 = ov.getContext('2d'); let labels = new Map(), hits = [], textW = new Map(), fading = false;
const SANS = '"Alegreya Sans","Segoe UI",Roboto,sans-serif', measure = (f, t) => { const k = f + t; let w = textW.get(k); if (w == null) { g2.font = f; w = g2.measureText(t).width; textW.set(k, w); } return w; };
function wrapText(f, t, max) { const w = t.split(' '), out = []; let l = ''; for (const x of w) { const n = l ? l + ' ' + x : x; if (l && measure(f, n) > max) { out.push(l); l = x; } else l = n; } out.push(l); if (out.length > 2) { out.length = 2; out[1] = out[1].replace(/[ ,]*(and|of|a)?$/, '') + '…'; } return out; }
const overlap = (a, b) => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];
const fName = `700 15px ${SANS}`, fAge = `500 14px ${SANS}`, picR = () => clamp(view.wp * .046, 20, 27), isFlat = () => cam.pitch > .85;
const ringAt = () => { const v = view, c = v.core * v.hp, R = picR(); return [Math.min(c + R + 14, v.wp / 2 - 50), Math.min(c + R + 34, v.hp / 2 - 52)]; };
function picBudget() { // as many pictures as fit in tidy rows above the crown, or in a ring around the map
  const v = view, R = picR(); if (isFlat()) { const [a, b] = ringAt(); return Math.round(clamp(Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b))) / 98, 5, 18)); }
  const s = Math.min(v.core, .55 * v.wp / v.hp), y = projV(-cam.ox - Math.cos(cam.yaw) * s, -cam.oy - Math.sin(cam.yaw) * s, (-TL - cam.z) * v.sz)[1]; return Math.max(4, Math.round(clamp(Math.floor((y - v.y0) / (2 * R + 38)), 1, 3) * Math.floor(v.wp / 98) * .92));
}
function placeRows(list) { // side view: rows ordered like the branches below them, so the leader lines do not cross
  const v = view, R = picR(), base = Math.min(...list.map(c => c.y)) - 9, H = 2 * R + 38, n = clamp(Math.floor((base - v.y0 + 14) / H), 1, 4), end = Array(n).fill(-1e9), rows = Array.from({ length: n }, () => []);
  for (const c of [...list].sort((a, b) => a.x - b.x)) { let best = 0, m = 1e9; for (let r = 0; r < n; r++) { const k = Math.max(0, end[r] + 5 - c.x + c.w) + r * 11 - (c.old && c.old.k === r ? 12 : 0); if (k < m) { m = k; best = r; } } end[best] = Math.max(c.x - c.w, end[best] + 5) + 2 * c.w; c.k = best; rows[best].push(c); }
  let y = base; for (const row of rows) {
    if (!row.length) continue; let sum = row.reduce((s, c) => s + 2 * c.w + 5, -5); while (sum > v.x1 - v.x0 + 10 && row.length > 1) { let j = 0; row.forEach((c, q) => { if (tips[c.i] < tips[row[j].i]) j = q; }); sum -= 2 * row[j].w + 5; row.splice(j, 1)[0].drop = 1; }
    const off = []; let o = 0; row.forEach((c, j) => { if (j) o += row[j - 1].w + c.w + 5; off.push(o); }); const pool = []; row.forEach((c, j) => { let b = [c.x - off[j], 1]; while (pool.length && pool.at(-1)[0] > b[0]) { const p = pool.pop(); b = [(b[0] * b[1] + p[0] * p[1]) / (b[1] + p[1]), b[1] + p[1]]; } pool.push(b); });
    const lo = v.x0 - 5 + row[0].w, hi = v.x1 + 5 - row.at(-1).w - o, hT = Math.max(...row.map(c => c.hT)); let j = 0; for (const [z, m] of pool) for (let q = 0; q < m; q++, j++) { row[j].px = clamp(z, lo, Math.max(lo, hi)) + off[j]; row[j].py = Math.max(v.y0 + R + 2, y - hT - R); } y -= 2 * R + hT + 7;
  }
}
function placeRing(list, ax, ay) { // top view: around the map, in the same order as the branches; the ring stretches upwards if it gets crowded
  const v = view, [ra, r1] = ringAt(), mx = (v.x0 + v.x1) / 2, my = (v.y0 + v.y1) / 2 - 8, L = [...list].sort((a, b) => a.th - b.th), top = v.hp / 2 - 52, n = L.length; for (const c of L) c.t = c.th;
  for (let rb = r1; ; rb += 22) {
    const at = c => { c.px = clamp(mx + ra * Math.cos(c.t), v.x0 - 4 + c.w, v.x1 + 4 - c.w); c.py = clamp(my + rb * Math.sin(c.t), v.y0 + c.R + 2, v.y1 - c.R - c.hT); return [c.px - c.w - 2, c.py - c.R - 3, c.px + c.w + 2, c.py + c.R + c.hT + 2]; }; let hit = true;
    for (let g = 0; g < 60 && hit; g++) { hit = false; for (let j = 0; j < n && n > 1; j++) { const a = L[j], b = L[(j + 1) % n]; if (overlap(at(a), at(b))) { a.t -= .025; b.t += .025; hit = true; } } } L.forEach(at); if (!hit || rb + 22 > top) break;
  }
}
function layoutLabels(dt) {
  const v = view, flat = isFlat(), part = sel > 0 && sel !== focus && inside(sel, focus), list = [], placed = [], seen = new Set(), free = r => r[0] > v.x0 - 4 && r[2] < v.x1 + 6 && r[1] > v.y0 && r[3] < v.y1 && !placed.some(p => overlap(r, p)) && !v.keep.some(p => overlap(r, p));
  hits = []; projV(-cam.ox, -cam.oy, (-TL - cam.z) * v.sz); const ax = pr[0], ay = pr[1];
  for (const i of units) { if (!shown.has(i)) continue; project(msx[i] / cnt[i], msy[i] / cnt[i], -TL); const e = pr[2]; if (e < v.d * .3 || pr[0] < v.x0 - 50 || pr[0] > v.x1 + 50 || pr[1] < v.y0 - 60 || pr[1] > v.y1 + 40) continue; const R = clamp(picR() * (v.d / e) ** .6, 17, 30), lines = wrapText(fName, labelOf(i), 112); list.push({ i, x: pr[0], y: pr[1], e, R, lines, hT: lines.length * 16 + 3, w: Math.max(R + 4, ...lines.map(l => measure(fName, l) / 2 + 3)), th: Math.atan2(pr[1] - ay, pr[0] - ax), old: labels.get(i), on: !part || inside(i, sel) || inside(sel, i) }); }
  if (list.length) if (flat) placeRing(list, ax, ay); else placeRows(list);
  for (const c of list) {
    if (c.drop) continue; const r = [c.px - c.w, c.py - c.R - 2, c.px + c.w, c.py + c.R + c.hT], dx = c.px - c.x, dy = c.py - c.y, o = c.old || { a: 0, dx, dy }, m = calm.matches ? 1 : 1 - Math.exp(-dt * 10); if (!flat || !v.keep.some(p => overlap(r, p))) { placed.push(r); seen.add(c.i); hits.push([...r, c.i]); }
    o.dx += (dx - o.dx) * m; o.dy += (dy - o.dy) * m; o.go = Math.abs(dx - o.dx) + Math.abs(dy - o.dy) > .5; Object.assign(o, { k: c.k ?? 0, ax: c.x, ay: c.y, x: c.x + o.dx, y: c.y + o.dy, lines: c.lines, R: c.R, e: c.e, on: c.on, f: 0 }); labels.set(c.i, o);
  }
  const spots = [], fork = i => { // a fork's own name and age
    project(ex[i], ey[i], -age[i]); const X = pr[0], Y = pr[1]; if (spots.some(p => Math.abs(p[1] - Y) < 23 && Math.abs(p[0] - X) < 90)) return; if (X < v.x0 || X > v.x1 || Y < v.y0 || Y > v.y1 || pr[2] < v.d * .4) return; const t = labelOf(i), a = fmtMa(age[i]), w = Math.max(measure(fName, t), measure(fAge, a)) + 5, old = labels.get(-i - 1);
    for (const s of old ? [old.k, -old.k] : X > ax ? [1, -1] : [-1, 1]) { const r = s > 0 ? [X + 7, Y - 17, X + 11 + w, Y + 18] : [X - 11 - w, Y - 17, X - 7, Y + 18]; if (!free(r)) continue; placed.push(r); spots.push([X, Y]); seen.add(-i - 1); const o = old || { a: 0 }; Object.assign(o, { k: s, x: X, y: Y, lines: [t, a], f: 1, on: 1 }); labels.set(-i - 1, o); hits.push([...r, i]); return; }
  };
  if (age[focus] > TL && !introOn) { fork(focus); let n = 0; const m = flat ? 0 : Math.round(clamp(v.hp / 130, 2, 7)); if (sel > focus && !isTip(sel) && inside(sel, focus)) fork(sel); for (const i of [...cuts].sort((a, b) => FAME(b) - FAME(a))) { if (i === focus || i === sel || n >= m) continue; if (extent(i) * cam.S * v.hp < 70) continue; const z = seen.size; fork(i); n += seen.size > z; } }
  fading = false; for (const [k, o] of labels) { const to = seen.has(k) ? 1 : 0; if (o.a !== to) { o.a = calm.matches ? to : clamp(o.a + (to ? dt / .2 : -dt / .13), 0, 1); fading = true; } if (o.go) fading = true; if (!to && o.a <= 0) labels.delete(k); }
}
function drawLabels() {
  const v = view, s = v.dpr, g = g2, w = Math.round(v.W * s), h = Math.round(v.h * s); if (ov.width !== w || ov.height !== h) { ov.width = w; ov.height = h; } g.setTransform(s, 0, 0, s, 0, 0); g.clearRect(0, 0, v.W, v.h); g.lineJoin = 'round'; g.textBaseline = 'alphabetic'; const say = (t, x, y, c) => { g.strokeText(t, x, y); g.fillStyle = c; g.fillText(t, x, y); };
  const all = [...labels].sort((a, b) => b[1].f - a[1].f || b[1].e - a[1].e); g.strokeStyle = 'rgba(11,17,19,.86)';
  if (cam.pitch > .9) { const n = Math.floor(v.core / v.sx / scaleStep + .001), z = (-T - cam.z) * v.sz; g.globalAlpha = step01(.9, 1.2, cam.pitch) * .95; g.font = fAge; g.textAlign = 'center'; g.lineWidth = 4; for (let i = 1; i <= n && n < 12; i++) { const r = i * scaleStep * v.sx; projV(-cam.ox + v.r[0] * r * .7 - v.u[0] * r * .714 / Math.max(.3, Math.sin(cam.pitch)), -cam.oy + v.r[1] * r * .7 - v.u[1] * r * .714 / Math.max(.3, Math.sin(cam.pitch)), z); if (pr[0] < v.x1 && pr[1] < v.y1) say(sig(i * scaleStep * 100), pr[0], pr[1] + 5, '#c3cbc6'); } }
  for (const [k, o] of all) if (!o.f) { g.globalAlpha = o.a * (o.on ? .7 : .3); const d = Math.hypot(o.dx, o.dy); if (d > o.R + 5) { g.lineWidth = 1.2; g.strokeStyle = '#edeae1'; g.beginPath(); g.moveTo(o.ax, o.ay); g.lineTo(o.x, o.y); g.stroke(); } g.fillStyle = '#edeae1'; g.beginPath(); g.arc(o.ax, o.ay, 2, 0, TAU); g.fill(); }
  for (const [k, o] of all) {
    g.globalAlpha = o.a * (o.on ? 1 : .4); g.strokeStyle = 'rgba(11,17,19,.86)'; g.lineWidth = 4.5;
    if (o.f) { const i = -k - 1, rt = o.k > 0, x = o.x + (rt ? 11 : -11); g.textAlign = rt ? 'left' : 'right'; g.font = fName; say(o.lines[0], x, o.y - 2, '#edeae1'); g.font = fAge; say(o.lines[1], x, o.y + 14, '#c3cbc6'); if (i === sel && i !== focus) { g.strokeStyle = '#edeae1'; g.lineWidth = 2; g.beginPath(); g.arc(o.x, o.y, 9, 0, TAU); g.stroke(); } continue; }
    const im = roundPic(ND[k].r), dim = clamp((o.e - v.d) / Math.max(v.core, .25) * .3, 0, .3); g.fillStyle = '#0b1113'; g.beginPath(); g.arc(o.x, o.y, o.R + 3.2, 0, TAU); g.fill(); if (im) g.drawImage(im, o.x - o.R, o.y - o.R, o.R * 2, o.R * 2); if (dim > .02) { const a = g.globalAlpha; g.globalAlpha = a * dim; g.beginPath(); g.arc(o.x, o.y, o.R, 0, TAU); g.fill(); g.globalAlpha = a; }
    g.strokeStyle = k === sel ? '#edeae1' : GROUPS[ND[k].g][1]; g.lineWidth = k === sel ? 3 : 2; g.beginPath(); g.arc(o.x, o.y, o.R + 1.6, 0, TAU); g.stroke();
    g.textAlign = 'center'; g.font = fName; g.strokeStyle = 'rgba(11,17,19,.86)'; g.lineWidth = 4.5; o.lines.forEach((l, j) => say(l, o.x, o.y + o.R + 16 + j * 16, '#edeae1'));
  }
  g.globalAlpha = 1;
}
