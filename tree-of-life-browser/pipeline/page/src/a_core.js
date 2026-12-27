'use strict';
// ---------- helpers ----------
const $ = s => document.querySelector(s);
const TAU = Math.PI * 2;
const clamp = (x, a, b) => x < a ? a : x > b ? b : x;
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = t => t * t * (3 - 2 * t);
const step01 = (a, b, x) => smooth(clamp((x - a) / (b - a), 0, 1));
const wrapA = a => { a = (a + Math.PI) % TAU; if (a < 0) a += TAU; return a - Math.PI; };
const hex = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const calm = matchMedia('(prefers-reduced-motion:reduce)');
function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  for (const k in props || {}) {
    const v = props[k];
    if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'style') for (const s in v) e.style.setProperty(s, v[s]);
    else if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const k of kids.flat()) if (k != null && k !== false) e.append(k);
  return e;
}

// ---------- the tree ----------
const D = window.TREE, ND = D.nodes, N = ND.length, SPN = D.sp.length;
const GROUPS = [['Vertebrates', '#338ced', 'Vertebrata'], ['Arthropods', '#e76624', 'Arthropoda'], ['Other animals', '#00a888', 'Metazoa'], ['Fungi', '#d28e05', 'Fungi'],
  ['Protists', '#e24d8b', 'Eukaryota'], ['Plants and algae', '#0aac23', 'Archaeplastida'], ['Archaea', '#9887ef', 'Archaea + Eukaryota'], ['Bacteria', '#eb6263', 'Bacteria'], ['Shared stems', '#a9b0a8', 'LUCA']];
const par = new Int32Array(N), kA = new Int32Array(N).fill(-1), kB = new Int32Array(N).fill(-1), last = new Int32Array(N), tips = new Int32Array(N), sib = new Int32Array(N);
const age = new Float64Array(N), len = new Float64Array(N), dist = new Float64Array(N), depth = new Int32Array(N), tipNode = new Int32Array(SPN), byName = new Map();
for (let i = 0; i < N; i++) {
  const o = ND[i]; par[i] = o.p; age[i] = o.a || 0; len[i] = o.L; byName.set(o.n, i); if (o.al && !ND.some(q => q.n === o.al)) byName.set(o.al, i); // a fork inside a wider, better-known group answers to that name too
  if (o.p >= 0) { if (kA[o.p] < 0) kA[o.p] = i; else kB[o.p] = i; dist[i] = dist[o.p] + o.L; depth[i] = depth[o.p] + 1; }
  if (o.s != null) tipNode[o.s] = i;
}
for (let i = N - 1; i >= 0; i--) { if (kA[i] < 0) { tips[i] = 1; last[i] = i; } else { tips[i] = tips[kA[i]] + tips[kB[i]]; last[i] = last[kB[i]]; } }
for (let i = 1; i < N; i++) sib[i] = kA[par[i]] === i ? kB[par[i]] : kA[par[i]];
const isTip = i => kA[i] < 0, inside = (i, c) => i >= c && i <= last[c];
const mrca = (a, b) => { while (!inside(b, a)) a = par[a]; return a; };
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const titleOf = i => cap(ND[i].c || ND[i].n);
const LAB = {
  Saccharomyceta: 'Yeasts, moulds, morels', Aparaglossata: 'Beetles, moths, flies', 'Rhinopithecus roxellana': 'Snub-nosed monkey', 'Ostreococcus tauri': 'Smallest green alga',
  LUCA: 'All life', Euarchonta: 'Primates, colugos, tree shrews', Hydrobacteria: 'Proteobacteria and kin', 'PVC + FCB': 'Chlamydiae and gut bacteria', 'Myxococcota + Pseudomonadota': 'Proteobacteria (broad sense)', 'Aquificota + Campylobacterota': 'Vent and stomach bacteria', 'Archaea + Eukaryota': 'Archaea and eukaryotes', Proteoarchaeota: 'Eukaryotes and nearest archaea',
  'Methanogens and relatives': 'Methanogens and haloarchaea', Holozoa: 'Animals and unicellular kin', Choanozoa: 'Choanoflagellates, animals', Myriazoa: 'Animals except comb jellies', 'Calcarea + Homoscleromorpha': 'Chalk sponges and kin', ParaHoxozoa: 'Jellyfish, worms, vertebrates', Planulozoa: 'Cnidarians and bilaterians',
  Nephrozoa: 'Insects, snails, vertebrates', Protostomia: 'Insects, molluscs, worms', Deuterostomia: 'Vertebrates, sea stars and kin', Catarrhini: 'Baboons, macaques, apes', Cryptovermes: 'Roundworms and arthropods', Euchelicerata: 'Spiders and horseshoe crabs', Polyneoptera: 'Locusts, cockroaches', Eumetabola: 'Bugs, beetles, flies and kin', Holometabola: 'Insects with a pupa', Panorpida: 'Butterflies, flies and kin', Lophotrochozoa: 'Flatworms, molluscs, worms',
  Trochozoa: 'Molluscs and segmented worms', Spiralia: 'Molluscs, worms and kin', Ambulacraria: 'Sea stars, acorn worms', Eleutherozoa: 'Sea stars and sea urchins', Otophysi: 'Carps, piranhas and kin', Euteleostei: 'Salmon, cod, tuna and kin', 'Carangaria to Eupercaria': 'Flatfish, clownfish, puffers',
  Atlantogenata: 'Elephants, sloths and kin', Xenarthra: 'Armadillos, sloths, anteaters', Afrotheria: 'Elephants, aardvark and kin', Afroinsectiphilia: 'Aardvark, tenrecs and kin', Boreoeutheria: 'Mice, humans, cats, whales', Laurasiatheria: 'Whales, cats, bats, shrews', Scrotifera: 'Bats, whales and carnivores', Artiodactyla: 'Cattle, pigs, camels, whales',
  'Perissodactyla + Ferae': 'Horses, cats, dogs, pangolins', Ferae: 'Pangolins and carnivores', Carnivora: 'Carnivores', Episquamata: 'Snakes, iguanas, wall lizards', 'Anguimorpha + Iguania': 'Chameleons, monitors', 'Columbaves to songbirds': 'Pigeons to songbirds', 'Elementaves + Telluraves': 'Water birds and land birds',
  Elementaves: 'Hummingbirds, cranes, penguins', Telluraves: 'Eagles, parrots, songbirds', Picocoraciae: 'Hornbills, woodpeckers', Diphoda: 'Plants, algae, protists', Discoba: 'Euglena, trypanosomes', Diaphoretickes: 'Plants, algae, diatoms', 'TSAR + Haptista': 'Diatoms, ciliates, haptophytes', SAR: 'Diatoms, ciliates, forams',
  Halvaria: 'Diatoms, kelps, ciliates', Stramenopiles: 'Diatoms, kelps, water moulds', Alveolata: 'Ciliates, malaria parasites', Myzozoa: 'Dinoflagellates, malaria parasites', 'Archaeplastida + Cryptista': 'Plants, red algae and kin', Streptophyta: 'Land plants and algal kin', Phragmoplastophyta: 'Stoneworts and land plants',
  Bryophytes: 'Mosses and liverworts', Mesangiospermae: 'Core flowering plants', Eudicotyledons: 'Poppies, roses, sunflowers', Eurosids: 'Beans, roses, oaks, cabbages', Gracilicutes: 'Proteobacteria, spirochaetes', Bacilli: 'Bacillus, lactic acid bacteria', Dicondylia: 'Insects', Thermoproteota: 'Heat-loving and sea archaea' };
const labelOf = i => { const o = ND[i]; if (LAB[o.n]) return LAB[o.n]; const c = o.c.replace(/ \(.*\)/, ''); return c && c.length <= 32 ? cap(c) : o.n; };
const splitAge = i => isTip(i) ? age[par[i]] : age[i];

// ---------- plane layout: one full-circle arrangement per fork, with exact branch lengths ----------
// Only the directions differ between arrangements, so opening a group fans it out and nothing else changes.
const b64 = s => { const t = atob(s), u = new Uint8Array(t.length); for (let i = 0; i < u.length; i++) u[i] = t.charCodeAt(i); return u; };
const LH = new Int16Array(b64(D.lay.h).buffer), LB = b64(D.lay.b), layAt = new Int32Array(N), RHO = new Float64Array(N);
{ let q = 0, j = 0; for (let i = 0; i < N; i++) if (!isTip(i)) { layAt[i] = q - i - 1; q += last[i] - i; RHO[i] = D.lay.rho[j++]; } }
const BEND = 14, V = BEND + 2, TURN = .45, SUB = 2;
const gx = new Float64Array(N * V), gy = new Float64Array(N * V), gz = new Float64Array(N * V), ex = new Float64Array(N), ey = new Float64Array(N);
const uOf = new Float64Array(V), eOf = new Float64Array(BEND * SUB); for (let j = 0; j <= BEND; j++) uOf[j] = TURN * j / BEND; uOf[V - 1] = 1; for (let s = 0; s < BEND * SUB; s++) eOf[s] = 1 - smooth((s + .5) / (BEND * SUB));
for (let i = 1; i < N; i++) for (let j = 0; j < V; j++) gz[i * V + j] = -lerp(age[par[i]], age[i], uOf[j]); // height is linear along a branch
const hd = new Float64Array(N), bd = new Float64Array(N), ht = new Float64Array(N), bt = new Float64Array(N), vis = new Float64Array(N), vt = new Float64Array(N);
const wx0 = new Float64Array(N), wx1 = new Float64Array(N), wy0 = new Float64Array(N), wy1 = new Float64Array(N);
let focus = 0, geoBusy = false, geoVer = 0, layTurn = 0;
function setFocus(c, snap) {
  const old = focus, s = snap ? -1 : inside(c, old) ? c : inside(old, c) ? old : -1, at = layAt[c]; let turn = 0;
  if (s >= 0) { let a = 0, b = 0, n = 0; for (let i = s; i <= last[s]; i++) if (isTip(i)) { a += hd[i]; b += LH[at + i] / 5000; n++; } turn = (a - b) / n; } // keep the shared part facing the same way
  layTurn = turn; for (let i = c + 1; i <= last[c]; i++) { ht[i] = turn + LH[at + i] / 5000; bt[i] = LB[at + i] / 255; if (snap || vis[i] < .02) { hd[i] = ht[i]; bd[i] = bt[i]; } }
  for (let i = 1; i < N; i++) { vt[i] = i > c && i <= last[c] || inside(c, i) ? 1 : 0; if (snap) vis[i] = vt[i]; }
  focus = c; geoBusy = true; if (snap) { geoBusy = false; integrate(); }
}
function integrate() {
  const du = TURN / (BEND * SUB);
  for (let i = 1; i < N; i++) {
    if (vis[i] <= 0 && vt[i] <= 0) { i = last[i]; continue; }
    const p = par[i], h = hd[i], d = p ? wrapA(h - hd[p]) * bd[i] : 0, L = len[i] * du; let x = ex[p], y = ey[p], q = i * V, s = 0; gx[q] = x; gy[q] = y;
    for (let j = 1; j <= BEND; j++) { for (let m = 0; m < SUB; m++) { const a = h - d * eOf[s++]; x += Math.cos(a) * L; y += Math.sin(a) * L; } gx[q + j] = x; gy[q + j] = y; }
    x += Math.cos(h) * len[i] * (1 - TURN); y += Math.sin(h) * len[i] * (1 - TURN); gx[q + V - 1] = x; gy[q + V - 1] = y; ex[i] = x; ey[i] = y;
  }
  for (let i = N - 1; i >= 0; i--) { // extent of every group in the plane
    if (i && vis[i] <= 0 && vt[i] <= 0) continue; const x = ex[i], y = ey[i];
    if (isTip(i)) { wx0[i] = wx1[i] = x; wy0[i] = wy1[i] = y; } else { const a = kA[i], b = kB[i]; wx0[i] = Math.min(x, wx0[a], wx0[b]); wx1[i] = Math.max(x, wx1[a], wx1[b]); wy0[i] = Math.min(y, wy0[a], wy0[b]); wy1[i] = Math.max(y, wy1[a], wy1[b]); }
  }
  geoVer++;
}
const reach = new Map(); // how far the arrangement of a fork reaches in 72 directions, for fitting it to the screen
function support(c) {
  let s = reach.get(c); if (s) return s; s = new Float64Array(72); reach.set(c, s); const n = last[c] - c + 1, X = new Float64Array(n), Y = new Float64Array(n), H = new Float64Array(n), at = layAt[c], du = TURN / (BEND * SUB);
  for (let i = c + 1; i <= last[c]; i++) { const p = par[i] - c, h = LH[at + i] / 5000, d = p ? wrapA(h - H[p]) * LB[at + i] / 255 : 0, L = len[i]; let x = X[p], y = Y[p]; for (const e of eOf) { x += Math.cos(h - d * e) * L * du; y += Math.sin(h - d * e) * L * du; } X[i - c] = x + Math.cos(h) * L * (1 - TURN); Y[i - c] = y + Math.sin(h) * L * (1 - TURN); H[i - c] = h; }
  for (let a = 0; a < 72; a++) { const u = Math.cos(a * TAU / 72), w = Math.sin(a * TAU / 72); let m = 0; for (let j = 0; j < n; j++) m = Math.max(m, X[j] * u + Y[j] * w); s[a] = m; } return s;
}
function relax(dt) { // every direction moves by the same fraction, so neighbours keep their order while a fan opens
  if (!geoBusy) return false; const q = calm.matches ? 1 : 1 - Math.exp(-dt * 6), w = calm.matches ? 1 : 1 - Math.exp(-dt * 10); let far = 0;
  for (let i = 1; i < N; i++) { const v = vt[i] - vis[i]; if (v) vis[i] = Math.abs(v) < .01 ? vt[i] : vis[i] + v * w; if (vis[i] <= 0) continue; const a = ht[i] - hd[i], b = bt[i] - bd[i]; hd[i] += a * q; bd[i] += b * q; far = Math.max(far, Math.abs(a), Math.abs(b), Math.abs(v)); }
  if (far < .002) { for (let i = 1; i < N; i++) { hd[i] = ht[i]; bd[i] = bt[i]; vis[i] = vt[i]; } geoBusy = false; } integrate(); return true;
}
const extent = i => Math.max(wx1[i] - wx0[i], wy1[i] - wy0[i]);

// ---------- geological time ----------
const NOW = 0, OLD = 4567;
const ICS = D.ics.map(r => ({ rank: r[0], n: r[1].replace(/^(Lower|Middle|Upper)([A-Z])/, (m, a, b) => ({ Lower: 'Early', Upper: 'Late' }[a] ?? a) + ' ' + b).replace('Series 2', 'Epoch 2'), a: +r[2], b: +r[3], c: hex(r[4]), h: r[4] })).filter(r => r.a > r.b).sort((p, q) => p.b - q.b);
function layer(ranks) { // finest listed rank wins at every moment
  const cuts = [...new Set(ICS.flatMap(r => [r.a, r.b]))].sort((p, q) => p - q), out = [];
  for (let i = 0; i + 1 < cuts.length; i++) {
    const m = (cuts[i] + cuts[i + 1]) / 2; let best = null;
    for (const k of ranks) { best = ICS.find(r => r.rank === k && r.b <= m && r.a > m); if (best) break; }
    if (best && out.at(-1)?.r !== best) out.push({ r: best, b: best.b, a: best.a });
  }
  return out;
}
const PERIODS = layer(['Period', 'Era', 'Eon']), EPOCHS = layer(['Epoch', 'Period', 'Era', 'Eon']);
const bandAt = (L, t) => { let a = 0, b = L.length - 1; while (a < b) { const m = (a + b) >> 1; if (L[m].a <= t) a = m + 1; else b = m; } return L[a].r; };
const fmtAge = t => t >= 1000 ? (t / 1000).toFixed(t >= 1995 ? 1 : 2).replace(/0$/, '').replace(/\.$/, '') + ' billion years' : (t >= 20 ? Math.round(t) : t >= 1 ? t.toFixed(1).replace(/\.0$/, '') : t.toFixed(2)) + ' million years';
const fmtMa = t => (t >= 20 ? Math.round(t).toLocaleString('en') : t >= 1 ? t.toFixed(1) : t.toFixed(2)) + ' Ma';

// ---------- colours ----------
function toHsl([r, g, b]) { r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2, d = M - m; let h = 0, s = 0; if (d) { s = d / (1 - Math.abs(2 * l - 1)); h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s, l]; }
function toRgb([h, s, l]) { const f = n => { const k = (n + h / 30) % 12, a = s * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
const colGroup = new Uint8Array(N * 3), colRate = new Uint8Array(N * 3), rate = new Float64Array(N);
{ // shades drift slightly inside each group so neighbours can be told apart; the legend hue stays
  const first = Array(9).fill(1e9), count = Array(9).fill(0), seen = Array(9).fill(0), ord = new Float64Array(N);
  for (let i = 0; i < N; i++) if (isTip(i)) count[ND[i].g]++;
  for (let i = 0; i < N; i++) if (isTip(i)) ord[i] = seen[ND[i].g]++;
  for (let i = N - 1; i >= 0; i--) if (!isTip(i)) { const a = kA[i], b = kB[i]; ord[i] = ND[a].g === ND[i].g && ND[b].g === ND[i].g ? (ord[a] * tips[a] + ord[b] * tips[b]) / tips[i] : ND[a].g === ND[i].g ? ord[a] : ND[b].g === ND[i].g ? ord[b] : 0; }
  for (let i = 0; i < N; i++) {
    const g = ND[i].g, t = count[g] > 1 ? ord[i] / (count[g] - 1) - .5 : 0, c = toHsl(hex(GROUPS[g][1]));
    colGroup.set(toRgb(g === 8 ? c : [(c[0] + t * 30 + 360) % 360, c[1], clamp(c[2] + .045 * Math.sin(ord[i] * 1.9) + .03, .3, .72)]), i * 3);
  }
  const all = []; for (let i = 1; i < N; i++) { rate[i] = len[i] / Math.max(.5, age[par[i]] - age[i]); if (len[i] > 1e-4) all.push(rate[i]); }
  all.sort((a, b) => a - b); const med = all[all.length >> 1]; rate.median = med;
  const lo = hex('#5b9ee0'), mid = hex('#8b979b'), hi = hex('#e8894f');
  for (let i = 1; i < N; i++) { const t = clamp(Math.log2(Math.max(rate[i], med / 64) / med) / 2.5, -1, 1), c = t < 0 ? lo : hi; for (let k = 0; k < 3; k++) colRate[i * 3 + k] = Math.round(lerp(mid[k], c[k], Math.abs(t))); }
}
