# Human cell fate tree

Interactive maps of human cell fate decisions, from the totipotent zygote to
471 adult and 25 extraembryonic cell types (783 nodes, 335 decisions). Each
step lists the genes switched on and off and the signals that drive it.

## Builds, one data set

| Build | Output | Views |
|---|---|---|
| `./build.sh` | `index.html` | Radial zoomable tree, list |
| `./build-st.sh` | `spacetime.html` | 3D body × time (default) or lineage cone, pyramid, list |
| (frozen) | `pyramid.html` | Previous version: pyramid, 3D cone, list. Sources at commit `aa9e0f3` |

All builds read `src/tree.txt`. Rebuild it with `python3 src/surgery.py`,
which applies the edits in `src/ops/` to `src/data.txt`.

Tree format: one cell per line, indented 2 spaces per level:
`name|genes on|genes off|signals|note`. Prefixes: `@x ` lineage tag
(r early, x extraembryonic, g germ, e ectoderm, n neural crest, d endoderm,
m mesoderm), `~` fetal or transient, `*` a branch point that is also a lasting
cell type.

## Body × time

In the 3D view, up is developmental time: fertilization on the floor, adulthood at
the top, on a log-like scale with milestones (blastocyst, gastrulation, neural tube,
organogenesis, birth, puberty). The floor is the embryo seen from its left side:
head to tail runs left to right, back to belly runs away from and towards the
viewer. Each cell type sits where and when it first appears. Placenta and yolk sac
lie outside the body on the belly side; the amnion lies over the back.

- `src/st.txt`: `name|time|ap dv|leaf-default-time` per cell. Times use `d` (days after
  fertilization), `w` (weeks after fertilization), `m` (months after birth) and `y`
  (years after birth). ap runs from -1 (head) to +1 (tail), dv from -1 (back) to +1 (belly).
- `st-layout.js` turns these into positions (`src/st-pos.js`). `node st-layout.js -v`
  prints warnings.

Times and places are approximate, literature-based estimates for when and where each
cell type first appears. The body is drawn straightened, as one schematic embryo.

## Sources

| File | What it holds |
|---|---|
| `src/draw1.js`, `src/draw2.js` | Cell drawings, all to one µm scale |
| `src/core.js` | Parser, lineages, cell sizes |
| `src/map.js`, `src/ui.js`, `src/shell.html` | Radial tree app (`index.html`) |
| `src/pv-common.js` | Shared state, sprite cache, frame loop |
| `src/pv-pyr.js` | 2D pyramid layout and view |
| `src/pv-3d.js` | 3D: orbit camera with a variable lens, body × time and cone arrangements, morph |
| `src/pv-body.js` | Body × time floor, time axis, compass |
| `src/pv-evid.js` | Literature notes, e.g. the neuromesodermal progenitor (NMP) evidence |
| `src/pv-ui.js`, `src/pv-ui2.js` | Sheet, search, fate journeys, time slider, view switching |
| `src/pv-shell.html` | Page shell and styles |

Run `TEST=1 ./build-st.sh` to keep the `window.__cf` test hook in the page.

## Open question: NMPs

The neuromesodermal progenitor branch (spinal cord plus paraxial mesoderm from
one bipotent cell) is well supported in mouse and chick lineage tracing. In
humans the evidence comes from in vitro models and embryo transcriptomes, not
direct lineage tracing. The branch is kept for now. The evidence panel lists
the sources. A later version may model the trunk with two origins (cross-links)
instead of a single NMP node.
