#!/usr/bin/env node
/* Space-time layout for the 3D "body x time" view, computed at build time.
   Reads src/tree.txt (the fate tree) and src/st.txt (when and where each cell type first appears),
   writes src/st-pos.js: per node (in tree order) its time in days and its world position.
   x = anterior-posterior (head at -U), z = dorsal-ventral (back at -U, belly at +U), y = time (0 = fertilization). */
const fs = require('fs'), path = require('path'), D = path.join(__dirname, 'src');
const U = 2000, HT = 6000, BIRTH = 266;
/* time scale: milestones (days after fertilization) and their height as a fraction of HT; log-interpolated between */
const STOPS = [[0, 0], [1, .04], [3, .08], [5, .105], [8, .135], [14, .18], [21, .225], [28, .27], [42, .34], [56, .4], [84, .5],
  [140, .64], [BIRTH, .76], [BIRTH + 365.25, .83], [BIRTH + 365.25 * 12, .935], [BIRTH + 365.25 * 25, 1]];
const frac = t => { if (t <= 0) return 0; for (let i = 1; i < STOPS.length; i++) { const [a, fa] = STOPS[i - 1], [b, fb] = STOPS[i];
  if (t <= b) return fa + (Math.log1p(t) - Math.log1p(a)) / (Math.log1p(b) - Math.log1p(a)) * (fb - fa) } return 1 };

/* ---- the tree, parsed as core.js does */
const nodes = [], stk = [];
for (const line of fs.readFileSync(path.join(D, 'tree.txt'), 'utf8').split('\n')) {
  if (!line.trim()) continue;
  const dep = line.match(/^ */)[0].length >> 1; let nm = line.trim().split('|')[0];
  const m = nm.match(/^@(\w) /); let tag = null; if (m) { tag = m[1]; nm = nm.slice(3) }
  if (nm[0] == '~') nm = nm.slice(1); if (nm[0] == '*') nm = nm.slice(1);
  const par = dep ? stk[dep - 1] : null, n = { i: nodes.length, nm, dep, par, kids: [], lin: tag || (par ? par.lin : 'r') };
  if (par) par.kids.push(n); stk[dep] = n; stk.length = dep + 1; nodes.push(n);
}
const byName = new Map(nodes.map(n => [n.nm, n]));

/* ---- annotations */
const toDays = s => { s = s.trim(); if (!s) return null; const m = s.match(/^([\d.]+)\s*([dwmy]?)$/); if (!m) throw Error('bad time ' + s);
  const v = +m[1]; return m[2] == 'w' ? v * 7 : m[2] == 'm' ? BIRTH + v * 30.44 : m[2] == 'y' ? BIRTH + v * 365.25 : v };
const warn = [];
for (const line of fs.readFileSync(path.join(D, 'st.txt'), 'utf8').split('\n')) {
  if (!line.trim() || line[0] == '#') continue;
  const [nm, t, p, lt] = line.split('|'), n = byName.get(nm.trim());
  if (!n) { warn.push('unknown name: ' + nm); continue }
  n.te = toDays(t || ''); n.lt = toDays(lt || '');
  if (p && p.trim()) { const [a, d] = p.trim().split(/\s+/).map(Number); n.ap = a; n.dv = d }
}

/* ---- times: explicit, else the nearest ancestor's leaf default, else halfway to the earliest annotated descendant */
const ltOf = n => { for (let p = n.par; p; p = p.par) if (p.lt != null) return p.lt; return null };
const minDesc = n => { let m = Infinity; for (const k of n.kids) m = Math.min(m, k.te ?? (k.kids.length ? minDesc(k) : ltOf(k) ?? Infinity)); return m };
for (const n of nodes) {
  const pt = n.par ? n.par.t : 0; let t = n.te;
  if (t == null) {
    if (!n.kids.length) { t = ltOf(n) ?? pt * 1.25 + 2; warn.push(`no time (leaf, ${t.toFixed(0)} d): ${n.nm}`) }
    else { const md = minDesc(n); t = isFinite(md) ? pt + (md - pt) * .5 : pt * 1.25 + 2; warn.push(`no time (branch, ${t.toFixed(0)} d): ${n.nm}`) }
  }
  if (n.par && t < pt) { warn.push(`earlier than its parent (${t.toFixed(1)} < ${pt.toFixed(1)} d): ${n.nm}`); t = pt }
  n.t = t; n.y = frac(t) * HT;
}
/* a child is never drawn level with its parent: keep a small rise along every edge */
for (const n of nodes) if (n.par && n.y < n.par.y + 14) n.y = n.par.y + 14;

/* ---- positions: anchored nodes go where st.txt says; a branch without an anchor sits partway between its parent
   and the centre of its anchored descendants; everything else rings around its parent */
const tgt = n => { if (n.tg !== undefined) return n.tg; let sx = 0, sz = 0, w = 0;
  for (const k of n.kids) { const g = tgt(k); if (g) { const kw = k.kids.length ? 2 : 1; sx += g[0] * kw; sz += g[1] * kw; w += kw } }
  return n.tg = n.ap != null ? [n.ap, n.dv] : w ? [sx / w, sz / w] : null };
nodes.forEach(tgt);
const hsh = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.codePointAt(0), 16777619); return (h >>> 0) / 4294967296 };
for (const n of nodes) {
  const p = n.par;
  if (n.ap != null) { n.x = n.ap; n.z = n.dv; n.k = .2; continue }
  if (!p) { n.x = 0; n.z = 0; n.k = .2; continue }
  if (n.tg) { const f = .5; n.x = p.x + (n.tg[0] - p.x) * f; n.z = p.z + (n.tg[1] - p.z) * f; n.k = .08; continue }
  /* free: share a ring around the parent with the other free siblings */
  const free = p.kids.filter(k => k.ap == null && !k.tg), i = free.indexOf(n), m = free.length,
    r = Math.max(.04, .013 * m), a = hsh(p.nm) * 6.283 + i / m * 6.283;
  n.x = p.x + Math.cos(a) * r; n.z = p.z + Math.sin(a) * r; n.k = .05;
}
/* to world units, then push apart cells that would overlap (same height band, too close sideways) */
for (const n of nodes) { n.x *= U; n.z *= U; n.ax = n.x; n.az = n.z; n.r = n.dep <= 4 ? 62 : 30 }
const linked = (a, b) => a.par === b || b.par === a;
for (let it = 0; it < 160; it++) {
  let moved = 0;
  for (let i = 0; i < nodes.length; i++) { const a = nodes[i];
    for (let j = i + 1; j < nodes.length; j++) { const b = nodes[j], rr = a.r + b.r;
      if (Math.abs(a.y - b.y) > rr * 1.05 || linked(a, b)) continue;
      let dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); const want = rr * 1.3;
      if (d >= want) continue;
      if (d < 1e-3) { const g = hsh(a.nm + b.nm) * 6.283; dx = Math.cos(g); dz = Math.sin(g); d = 1 } else { dx /= d; dz /= d }
      const push = (want - d) / 2; a.x -= dx * push; a.z -= dz * push; b.x += dx * push; b.z += dz * push; moved++ } }
  for (const n of nodes) { n.x += (n.ax - n.x) * n.k * .5; n.z += (n.az - n.z) * n.k * .5 }
  if (!moved) break;
}
let worst = 0;
for (let i = 0; i < nodes.length; i++) for (let j = i + 1; j < nodes.length; j++) { const a = nodes[i], b = nodes[j];
  if (linked(a, b) || Math.abs(a.y - b.y) > a.r + b.r) continue; const d = Math.hypot(a.x - b.x, a.z - b.z); if (d < a.r + b.r) worst++ }

const R = a => '[' + a.map(v => Math.round(v)).join(',') + ']';
fs.writeFileSync(path.join(D, 'st-pos.js'),
  '/* generated by st-layout.js from tree.txt and st.txt: do not edit */\n' +
  `const STU=${U},STH=${HT},STB=${BIRTH},STS=${JSON.stringify(STOPS.map(([t, f]) => [+t.toFixed(2), f]))};\n` +
  `const STT=${R(nodes.map(n => n.t * 10))},STX=${R(nodes.map(n => n.x))},STY=${R(nodes.map(n => n.y))},STZ=${R(nodes.map(n => n.z))};\n`);
if (process.argv.includes('-v')) for (const w of warn) console.log('  ' + w);
console.log(`st-layout: ${nodes.length} cells, ${nodes.filter(n => n.te != null).length} with a time, ` +
  `${nodes.filter(n => n.ap != null).length} anchored, ${warn.length} notes, ${worst} overlapping pairs left`);
