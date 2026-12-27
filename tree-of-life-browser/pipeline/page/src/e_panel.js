// ---------- choosing a group or species ----------
const CHIPS = [['All life', 'LUCA'], ...GROUPS.slice(0, 8).map(g => [g[0], g[2], g[1]]), ['Mammals', 'Mammalia'], ['Birds', 'Aves'], ['Primates', 'Primates'], ['Insects', 'Insecta'], ['Flowering plants', 'Magnoliopsida'], ['Humans and apes', 'Hominoidea']];
const chipIds = CHIPS.map(c => byName.get(c[1])), chipE = CHIPS.map(([t, , col], j) => el('button', { type: 'button', style: { '--g': col || GROUPS[ND[chipIds[j]].g][1] }, onclick: () => go(chipIds[j], { fly: true }) }, j ? el('i') : null, t)); $('#chips').append(...chipE);
function go(i, o = {}) {
  stop(); if (!o.keep) { pastStack.push({ sel, cam: state(), focusTip, T: rush ? 0 : T }); if (pastStack.length > 60) pastStack.shift(); }
  sel = i; autoSel = false; cmpOn = !!o.cmp; setPath(); if (T > splitAge(i) * .98 && i && o.fly) setTime(0);
  if (o.fly) { const f = frameOf(i); if (cam.pitch < .05) f.pitch = .27; fly(f, isTip(i) ? i : tipIn(i)); }
  render_panel(); mark(); poke(); try { history.replaceState(null, '', i ? '#' + slug(ND[i].n) : location.pathname + location.search); } catch { }
}
function back() { const s = pastStack.pop(); if (!s) return; stop(); sel = s.sel; cmpOn = false; setPath(); setTime(s.T); fly(s.cam, s.focusTip); render_panel(); mark(); }
let followed = 0, panelAt = 0, autoSel = true; // after zooming by hand the panel follows the group in view; a species or branch tapped on purpose stays selected
function follow(now) { if (flight) return; if (focus === followed) { if (sel === focus) autoSel = true; return; } if (sel !== focus && (autoSel || !(sel > focus && inside(sel, focus)))) { if (now - panelAt < 200) { poke(); return; } panelAt = now; sel = focus; autoSel = true; setPath(); render_panel(); mark(); } followed = focus; }
const slug = s => encodeURIComponent(s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''));
function mark() { $('#bback').disabled = !pastStack.length; let b = -1; for (const [j, c] of chipIds.entries()) if (inside(sel, c) && (b < 0 || depth[c] >= depth[chipIds[b]])) b = j; chipE.forEach((e, j) => e.setAttribute('aria-current', j === b)); }

// ---------- panel ----------
const sci = n => /^[A-Z][a-z-]+ [a-z.]/.test(n) ? el('i', { class: 'sp' }, n.replace(/ sp\. .*/, ' sp.')) : n;
const pic = i => el('span', { class: 'pic', style: { ...picStyle(ND[i].r), '--g': GROUPS[ND[i].g][1] }, 'aria-hidden': 'true' });
const sig = (x, n = 2) => { const v = +x.toPrecision(n); return v >= 100 ? Math.round(v).toLocaleString('en') : String(v); };
const per100 = x => { const v = x * 100; return v >= 10 ? v.toFixed(0) : v >= 1 ? v.toFixed(1) : v.toFixed(2); };
const million = t => t >= 1000 ? Math.round(t).toLocaleString('en') : t >= 20 ? String(Math.round(t)) : t >= 1 ? t.toFixed(1).replace(/\.0$/, '') : t.toFixed(2);
const meanDepth = new Float64Array(N); for (let i = N - 1; i >= 0; i--) if (!isTip(i)) meanDepth[i] = ((len[kA[i]] + meanDepth[kA[i]]) * tips[kA[i]] + (len[kB[i]] + meanDepth[kB[i]]) * tips[kB[i]]) / tips[i];
const across = i => len[kA[i]] + meanDepth[kA[i]] + len[kB[i]] + meanDepth[kB[i]];
const HALF = ND[1].e ? [0, 1].map(h => { const d = new Float64Array(N); for (let i = 1; i < N; i++) d[i] = d[par[i]] + ND[i].e[h]; return d; }) : null;
const IDN = (() => { const s = atob(D.idn), a = new Uint16Array(s.length / 2); for (let i = 0; i < a.length; i++) a[i] = s.charCodeAt(i * 2) | s.charCodeAt(i * 2 + 1) << 8; return a; })();
const ident = (a, b) => { if (a === b) return 100; if (a > b) [a, b] = [b, a]; const v = IDN[a * (2 * SPN - a - 1) / 2 + b - a - 1]; return v === 65535 ? null : v / 100; };
const lic = l => l.replace('CC-BY', 'CC BY').replace('BY-', 'BY-'), licURL = l => l === 'CC0' ? 'https://creativecommons.org/publicdomain/zero/1.0/' : `https://creativecommons.org/licenses/${l.replace(/^CC-/, '').toLowerCase()}/4.0/`;
const ext = (u, t) => el('a', { href: u, target: '_blank', rel: 'noopener' }, t);
function credit(s) {
  const p = D.sp[s], n = ND[tipNode[s]]; if (p.d) return ['Schematic drawing made for this page, not to scale.'];
  const what = p.k ? `Shows a relative or its habitat (${p.k}), not this species. ` : ''; return [what, 'Photo: ', ext(p.u || `https://www.inaturalist.org/photos/${p.i}`, p.b), ', ', ext(licURL(p.l), lic(p.l)), p.u ? '.' : ', via iNaturalist.'];
}
const packs = new Map(); // on claude.ai the photos lie beside the page in packs of neighbours in the tree; the single file asks iNaturalist's open data store
async function photoURL(s) {
  const p = D.sp[s], n = window.PACK; if (!n) return p.i ? `https://inaturalist-open-data.s3.amazonaws.com/photos/${p.i}/medium.${p.e}` : null; const k = s / n | 0;
  if (!packs.has(k)) packs.set(k, fetch(`photos/${k}.json`).then(r => r.ok ? r.json() : null).catch(() => null)); const L = await packs.get(k); if (!L) packs.delete(k); return L && L[s % n];
}
function photo(s) {
  const tile = () => el('div', { class: 'big', role: 'img', 'aria-label': titleOf(tipNode[s]), style: picStyle(s) }), f = el('figure', { class: 'photo' }); let shown = tile(); f.append(shown, el('figcaption', null, credit(s)));
  photoURL(s).then(u => { if (!u) return; const im = new Image(); im.alt = titleOf(tipNode[s]); im.onload = () => { if (im.naturalWidth > 200) shown.replaceWith(im); }; im.src = u; }); return f;
}
const srcLink = r => r.d ? ext('https://doi.org/' + r.d, r.c) : r.p ? ext(`https://pubmed.ncbi.nlm.nih.gov/${r.p}/`, r.c) : r.c;
const goBtn = (i, t, o) => el('button', { type: 'button', onclick: () => go(i, { fly: true, ...o }) }, t ?? labelOf(i));
function crumbs(i) {
  const all = []; for (let j = par[i]; j > 0; j = par[j]) all.push(j); const key = all.filter(j => chipIds.includes(j)), near = all.slice(0, 2), show = [...new Set([...key, ...near])].sort((a, b) => a - b).slice(-4); return el('nav', { class: 'crumbs', 'aria-label': 'Where this sits' }, goBtn(0, 'All life'), show.map(j => goBtn(j)));
}
function way(i, w) { return el('button', { type: 'button', class: 'way', onclick: () => go(i, { fly: true }) }, pic(i), el('span', null, el('b', null, titleOf(i)), el('small', null, isTip(i) ? sci(ND[i].n) : [ND[i].n, ` · ${tips[i]} species`])), w ? el('strong', null, w) : null); }
const TNOTE = { A: 'A new trait of the “yes” branch.', d: 'A handy difference, not a defining trait of the whole group.' };
function askBlock(i) {
  const [y, k, q] = ND[i].t, a = kA[i], b = kB[i], yes = y ? b : a, no = y ? a : b;
  if (k === 'g') return [el('p', { class: 'ask' }, 'No visible trait separates these two', el('small', null, 'Only DNA comparisons place this fork.')), el('div', { class: 'ways' }, way(a), way(b))];
  return [el('p', { class: 'ask' }, cap(q) + '?', el('small', null, TNOTE[k])), el('div', { class: 'ways' }, way(yes, 'Yes'), way(no, 'No'))];
}
function ageBlock(i) {
  const o = ND[i], out = [el('h3', null, 'When the two branches split')], lo = o.lo, hi = o.hi, A = age[i];
  if (o.m === 'i') return [...out, el('p', null, `About ${million(A)} million years ago. No study in this collection dates this fork directly, so the age is estimated from its genetic distances. It must lie between ${million(lo)} and ${million(hi)} million years.`)];
  const S = o.S, a = lo - (hi - lo) * .08 - 1e-3, b = hi + (hi - lo) * .08 + 1e-3, X = t => (1 - (t - a) / (b - a)) * 100 + '%';
  out.push(el('p', null, el('b', null, `About ${million(A)} million years ago`), S.length > 1 ? `. The studies used here range from ${million(lo)} to ${million(hi)}.` : o.m === 'a' ? `. The one study that dates this fork gives ${million(S[0][1])}.` : hi > lo * 1.002 ? `. One study dates this fork, with a range of ${million(lo)} to ${million(hi)}.` : '. Only one of the studies used here dates this fork.'));
  if (hi > lo * 1.002) out.push(el('div', { class: 'bar', 'aria-hidden': 'true' }, el('i', { style: { left: X(hi), right: `calc(100% - ${X(lo)})` } }), S.map(s => el('u', { style: { left: X(s[1]) } })), el('b', { style: { left: X(A) } })), el('div', { class: 'barl', 'aria-hidden': 'true' }, el('span', null, `${million(hi)} million years`), el('span', null, million(lo))));
  if (o.m === 'a') out.push(el('p', { class: 'note' }, 'Shifted slightly beyond the published values, so that no group is older than the group that contains it.'));
  const srcs = el('details', null, el('summary', null, S.length === 1 ? '1 study' : `${S.length} studies`), el('ul', { class: 'src' }, S.map(s => { const r = D.src[s[0]]; return el('li', null, srcLink(r), el('span', null, million(s[1]) + (s[2] != null && s[3] != null && s[3] > s[2] ? ` (${million(s[2])}–${million(s[3])})` : '') + (s[4] ? ' *' : ''))); })), S.some(s => s[4]) ? el('p', { class: 'note' }, '* The paper gives a range only; the middle of it is used here.') : null); out.push(srcs); return out;
}
function distBlock(i) {
  const d = across(i), h = HALF && HALF.map(H => { const m = k => { let s = 0; for (let j = k; j <= last[k]; j++) if (isTip(j)) s += H[j]; return s / tips[k] - H[i]; }; return m(kA[i]) + m(kB[i]); });
  return [el('h3', null, 'Genetic distance across this fork'), el('p', null, el('b', null, `${per100(d)} changes per 100 amino acids`), h ? `. Two independent halves of the genes give ${per100(Math.min(...h))} and ${per100(Math.max(...h))}.` : '.')];
}
function trail(i) {
  const L = []; for (let j = i; j > 0; j = par[j]) { const p = par[j], [y, k, q] = ND[p].t; if (k === 'A' && (y ? kB[p] : kA[p]) === j) L.push([j, p, q]); }
  if (!L.length) return []; const row = ([j, p, q]) => el('li', null, el('button', { type: 'button', onclick: () => go(p, { fly: true }), 'aria-label': `Go to the fork ${fmtAge(age[p])} ago` }, fmtMa(age[p])), el('span', null, cap(q))); const list = el('ul', { class: 'trail' }, L.slice(0, 6).map(row));
  return [el('h3', null, 'Traits gained on the way here'), el('p', { class: 'note' }, 'Each arose on the branch that starts at the fork of that age.'), list, L.length > 6 ? el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', onclick: e => { list.append(...L.slice(6).map(row)); e.target.remove(); } }, `Show ${L.length - 6} older ones`)) : null];
}
function compare(i) {
  if (i === ref) return el('p', { class: 'note' }, `Other species are compared with the ${ND[ref].c}. Choose any species and tap “Compare from here” to change that.`);
  const m = mrca(i, ref), d = dist[i] + dist[ref] - 2 * dist[m], id = ident(ND[i].s, ND[ref].s), h = HALF && HALF.map(H => H[i] + H[ref] - 2 * H[m]);
  return el('div', { class: 'cmp' }, el('p', null, `Compared with ${/^[A-Z]/.test(ND[ref].c) ? '' : 'the '}${ND[ref].c}`), id != null ? el('p', null, el('span', { class: 'n' }, id.toFixed(id > 99 ? 2 : 1) + '%'), ' identical amino acids in shared genes') : el('p', { class: 'note' }, 'Only mitochondrial or chloroplast genes were available for one of the two, so there is no fair percentage.'),
    el('dl', { class: 'facts' }, el('dt', null, 'Distance'), el('dd', null, `${per100(d)} changes per 100 amino acids`, h ? el('span', { class: 'sub' }, ` (halves: ${per100(Math.min(...h))}, ${per100(Math.max(...h))})`) : null), el('dt', null, 'Last shared ancestor'), el('dd', null, `${million(age[m])} million years ago`)),
    el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', onclick: () => { cmpOn = !cmpOn; setPath(); if (cmpOn) { const f = frameOf(m); fly(f, i); } else go(i, { fly: true, keep: true }); render_panel(); poke(); } }, cmpOn ? 'Hide the path' : 'Show the path'), el('button', { type: 'button', class: 'btn', onclick: () => go(m, { fly: true }) }, 'Go to that fork')));
}
function render_panel() {
  const i = sel, o = ND[i], out = [];
  if (!i) out.push(el('div', { class: 'head' }, el('div', null, el('h2', null, 'All life'), el('p', { class: 'sub' }, `${SPN} species, ${N - SPN} forks, ${fmtAge(age[0])}`))),
    el('p', null, 'The tree stands in a drill core of geological time: the deeper, the older. Every fork is the last shared ancestor of two groups, and every branch climbs to a species alive today. Sideways is genetic distance: the further a branch runs sideways, the more its proteins have changed.'),
    el('ul', { class: 'legend', 'aria-label': 'Branch colours' }, GROUPS.slice(0, 8).map((g, j) => el('li', null, el('button', { type: 'button', style: { '--g': g[1] }, onclick: () => go(byName.get(g[2]), { fly: true }) }, el('i'), el('span', null, g[0], ' ', el('small', null, String(D.sp.reduce((n, _, s) => n + (ND[tipNode[s]].g === j), 0)))))))), askBlock(0), ageBlock(0), distBlock(0), el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', onclick: about }, 'How this was made')));
  else if (isTip(i)) { const p = par[i], s = sib[i]; out.push(el('div', { class: 'head' }, pic(i), el('div', null, el('h2', null, titleOf(i)), el('p', { class: 'sub' }, sci(o.n)))), crumbs(i), photo(o.s), el('h3', null, 'Closest relative here'), el('p', null, goLink(s), ` split off about ${million(age[p])} million years ago.`), el('div', { class: 'ways' }, way(s)), compare(i), i !== ref ? el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn', onclick: () => { ref = i; cmpOn = false; setPath(); render_panel(); poke(); } }, 'Compare from here')) : null, trail(i), el('p', { class: 'note', style: { 'margin-top': '16px' } }, D.sp[o.s].x ? `Measured from ${D.sp[o.s].x.toLocaleString('en')} amino-acid positions.` : 'No nuclear genes were available. Its branch length comes from mitochondrial or chloroplast genes, rescaled with its relatives, so it is less certain.')); }
  else out.push(el('div', { class: 'head' }, pic(i), el('div', null, el('h2', null, titleOf(i)), el('p', { class: 'sub' }, `${o.n}${o.al ? `, part of ${o.al}` : ''} · ${tips[i]} species`))), crumbs(i), o.w ? el('p', { class: 'note' }, o.w) : null, askBlock(i), o.q ? el('p', { class: 'note' }, 'Order still debated. ', o.q[0], ' See ', srcLink(D.deb[o.q[1]]), '.') : null, ageBlock(i), distBlock(i), trail(i), el('h3', null, 'Picture'), el('p', { class: 'note' }, titleOf(tipNode[o.r]), '. ', credit(o.r)));
  body.replaceChildren(...out.flat(3).filter(Boolean)); body.scrollTop = 0;
}
const goLink = i => { const b = goBtn(i, titleOf(i)); b.style.cssText = 'text-decoration:underline;text-underline-offset:.18em;font-weight:700'; return b; };
{ // the sheet: tap or drag the grip
  const grip = $('#grip'); let y0 = 0, h0 = 0, moved = false, on = false; const set = s => { sheet = s; grip.setAttribute('aria-expanded', s !== 'peek'); layout(); };
  grip.addEventListener('pointerdown', e => { on = true; moved = false; y0 = e.clientY; h0 = panel.getBoundingClientRect().height; grip.setPointerCapture(e.pointerId); });
  grip.addEventListener('pointermove', e => { if (!on) return; const d = y0 - e.clientY; if (Math.abs(d) > 6) moved = true; if (moved) { panel.classList.add('drag'); document.documentElement.style.setProperty('--sheet', clamp(h0 + d, 80, innerHeight * .9) + 'px'); } });
  const end = e => { if (!on) return; on = false; panel.classList.remove('drag'); if (!moved) return; const f = panel.getBoundingClientRect().height / innerHeight, up = y0 - e.clientY > 0; set(f > .62 ? 'full' : f > (up ? .16 : .36) ? 'mid' : 'peek'); }; grip.addEventListener('pointerup', end); grip.addEventListener('pointercancel', end);
  grip.addEventListener('click', () => { if (moved) { moved = false; return; } set(sheet === 'peek' ? 'mid' : 'peek'); });
  body.addEventListener('click', e => { if (sheet === 'peek' && !e.target.closest('button,a')) set('mid'); });
}

// ---------- search ----------
{
  const q = $('#q'), list = $('#hits'), x = $('#qx'); let cur = -1, res = []; const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''), IDX = ND.map((o, i) => [norm(o.n), norm(o.c), i, norm(o.al || '')]);
  const close = () => { list.hidden = true; q.setAttribute('aria-expanded', false); q.removeAttribute('aria-activedescendant'); cur = -1; };
  const paint = () => { [...list.querySelectorAll('li')].forEach((l, j) => l.setAttribute('aria-selected', j === cur)); if (cur >= 0) { q.setAttribute('aria-activedescendant', 'h' + cur); $('#h' + cur).scrollIntoView({ block: 'nearest' }); } };
  const take = i => { close(); q.value = ''; x.hidden = true; q.blur(); go(i, { fly: true }); };
  const find = () => { const s = norm(q.value.trim()); x.hidden = !q.value; if (!s) return close(); res = IDX.map(([a, b, i, c]) => { const w = t => t === s ? 5 : t.startsWith(s) ? 4 : (' ' + t).includes(' ' + s) ? 3 : s.length > 2 && t.includes(s) ? 1 : 0, k = Math.max(w(a), c ? w(c) : 0, w(b) + .5 * (w(b) > 0)); return [k, tips[i], i]; }).filter(r => r[0]).sort((a, b) => b[0] - a[0] || b[1] - a[1]).slice(0, 12).map(r => r[2]); cur = res.length ? 0 : -1;
    list.replaceChildren(...(res.length ? res.map((i, j) => el('li', { role: 'option', id: 'h' + j, onpointerdown: e => e.preventDefault(), onclick: () => take(i) }, pic(i), el('span', null, el('b', null, titleOf(i)), el('small', null, isTip(i) ? sci(ND[i].n) : `${ND[i].n} · ${tips[i]} species`)))) : [el('p', null, `Nothing here matches “${q.value.trim()}”. This tree holds ${SPN} chosen species, not every one. Try a wider group, such as “beetles”.`)])); list.hidden = false; q.setAttribute('aria-expanded', true); paint(); };
  q.addEventListener('input', find); q.addEventListener('focus', () => q.value && find()); q.addEventListener('blur', () => setTimeout(close, 120));
  q.addEventListener('keydown', e => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { if (!res.length) return; e.preventDefault(); cur = (cur + (e.key === 'ArrowDown' ? 1 : -1) + res.length) % res.length; paint(); } else if (e.key === 'Enter') { if (cur >= 0 && !list.hidden) take(res[cur]); } else if (e.key === 'Escape') { close(); q.blur(); } });
  x.addEventListener('click', () => { q.value = ''; find(); q.focus(); });
}
