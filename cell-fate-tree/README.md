# Human cell fate tree

Interactive maps of human cell fate decisions, from the totipotent zygote to
471 adult and 25 extraembryonic cell types (783 nodes, 335 decisions). Each
step lists the genes switched on and off and the signals that drive it.

## Two builds, one data set

| Build | Output | Views |
|---|---|---|
| `./build.sh` | `index.html` | Radial zoomable tree, list |
| `./build-pyramid.sh` | `pyramid.html` | Pyramid (zygote at top, adult cells along the base), 3D cone, list |

Both builds read `src/tree.txt`. Rebuild it with `python3 src/surgery.py`,
which applies the edits in `src/ops/` to `src/data.txt`.

Tree format: one cell per line, indented 2 spaces per level:
`name|genes on|genes off|signals|note`. Prefixes: `@x ` lineage tag
(r early, x extraembryonic, g germ, e ectoderm, n neural crest, d endoderm,
m mesoderm), `~` fetal or transient, `*` a branch point that is also a lasting
cell type.

## Sources

| File | What it holds |
|---|---|
| `src/draw1.js`, `src/draw2.js` | Cell drawings, all to one µm scale |
| `src/core.js` | Parser, lineages, cell sizes |
| `src/map.js`, `src/ui.js`, `src/shell.html` | Radial tree app (`index.html`) |
| `src/pv-common.js` | Shared state, sprite cache, frame loop (pyramid build) |
| `src/pv-pyr.js` | 2D pyramid layout and view |
| `src/pv-3d.js` | 3D cone: orbit camera, projection, depth-sorted drawing |
| `src/pv-evid.js` | Literature notes, e.g. the neuromesodermal progenitor (NMP) evidence |
| `src/pv-ui.js`, `src/pv-ui2.js` | Sheet, search, fate journeys, view switching |

Run `TEST=1 ./build-pyramid.sh` to keep the `window.__cf` test hook in the page.

## Open question: NMPs

The neuromesodermal progenitor branch (spinal cord plus paraxial mesoderm from
one bipotent cell) is well supported in mouse and chick lineage tracing. In
humans the evidence comes from in vitro models and embryo transcriptomes, not
direct lineage tracing. The branch is kept for now. The evidence panel in
`pyramid.html` lists the sources. A later version may model the trunk with two
origins (cross-links) instead of a single NMP node.
