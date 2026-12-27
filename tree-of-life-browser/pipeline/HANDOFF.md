# 3D time tree: handoff

`tree-3d.html` is a zoomable 3D tree of life in one file (4.9 MB). Height is geological time, sideways length is genetic distance.
It holds 317 living species and 316 forks. Everything needed to change and rebuild it is in this folder.

The same page runs on claude.ai: https://claude.ai/artifact/KNVbfXeGyUxsR5MDjDC1Us (private to its owner).

## Continue the work

```
python3 tree-of-life-browser/pipeline/setup.py /path/to/new-folder   # recreates the working folder from this repository
cd /path/to/new-folder
#   edit src/*.txt (names, traits, disputes) or page/src/* (the page)
python3 src/gaps.py        # only if ages changed
python3 src/export.py      # data -> work/out/data.json
python3 page/build.py      # -> work/out/tree-3d.html and work/out/site/ (the claude.ai version)
for k in a b c d; do node src/flows.js $k; done    # 34 checks
bash save.sh html          # copies everything back into the repository
```

Needs Python 3 with numpy, and Node with Playwright and Chromium for the tests. A rebuild from an empty folder was tested: page, data and ages came out byte-identical.

**Update the claude.ai page:** publish `work/out/site/index.html` and `tree.json` to slug `94c4bd2e-0de3-4a43-880b-b76dfd6e5008`. The photos stay as they are.
If photos change, first run `photo_get.py`, `photo_tiles.py`, `draw.py`, `node src/drawshot.js`, `atlas.py` (about 35 seconds, also tested), then `build.py`, and publish the changed packs too.

| To change | Edit |
|---|---|
| Species, order of forks, plain names | `src/tree.txt` (indentation is depth; a new species also needs new gene work, see below) |
| Exact group names and "split off earlier" notes | `src/rename.txt` |
| Yes/no questions | `src/traits.txt` (`<fork number> <child that answers yes> <type> <text>`) |
| Disputed forks and their papers | `src/debated.txt` |
| Links of the dating studies | `src/links.txt` |
| Look and behaviour | `page/src/`: `a_core` geometry, `b_gl` graphics, `c_scene` names and pictures, `d_ui` ruler and touch, `e_panel` side panel, `f_main` About text and start |

## What was asked for

- A clearer and more attractive 3D view: vertical axis geological time, other axes genetic distance, fork points placed by both.
- Zoomable, good on a Samsung Galaxy Z Fold7, with a movable time slider.
- Attractive and scientifically accurate.
- From earlier requests: keep the pictures, traits as yes/no decision questions, branches that do not touch, endless zoom.

## How the picture works

- The tree stands in a glass drill core. The wall shows the geological layers in their official colours at true height; the ruler is the same wall unrolled.
- Sideways length along a branch is exact. Compass direction means nothing; it only keeps branches from crossing.
- Every fork has its own full-circle layout. Opening a group moves its fork to the axis and fans out its branches. Lengths and ages never change.
- The sideways scale grows with zoom, because close relatives differ by less than 1 change in 100. The bar at the lower left gives the scale.
- Straight gaps between branch ends follow the true distances with a correlation of 0.993 for the whole tree and typically 0.91 inside groups. There are no crossings in any of the 316 layouts.

## Where the numbers come from

**Genetic distance.** 161 genes shared across life (50,905 aligned positions) from public NCBI databases, 38 of them also in bacteria and archaea. Aligned with MAFFT or FAMSA, trimmed with trimAl, branch lengths fitted with RAxML-NG (LG+G4, one rate per gene) on the fixed tree.
Two independent halves of the genes correlate at 0.98; a branch typically differs by 12%.
`compare.py` checks the distances against two published trees: Moody et al. 2024 (all life, 22 shared species: r 0.995, ranks 0.96; within eukaryotes 0.86) and Title et al. 2024 (9 lizards, snakes and tuatara: r 0.95, ranks 0.98). Run it after branch lengths change, then `export.py`.
Six species have only chloroplast or mitochondrial genes, rescaled with their relatives: tuatara, ginkgo, sago cycad, welwitschia, field horsetail, field hornwort.

**Ages.** 307 forks are weighted medians of published estimates from 113 studies (`data/est.json`, `data/est_extra.json`, result in `data/dates.json`). 55 of them rest on one study. The other 9 are interpolated from the genetic distances and marked in the app.
`finaldates.py` holds the weights and hand-entered studies; `gaps.py` then shifts ages as little as possible (in log time) until every fork is at least 1.2% older than the next and keeps at least 85% of the gap that studies dating both forks find. Ten forks end up slightly outside their published values.
Tested with a fifth of the ages left out: mean error 12.1%, against 12.5% for plain medians (`python3 src/gaps.py cv`).

**Geological layers.** International Chronostratigraphic Chart 2026-06 (https://github.com/i-c-stratigraphy/chart), read and checked by `ics.py`. One slip in the source is corrected: the Ludlow ends at 422.7 Ma.

**Disputed forks.** 30 forks say what is disputed and link one of 18 papers, checked against titles and abstracts in PubMed.

**Photos.** 295 pictures: 294 from iNaturalist and one gorilla from Smithsonian Open Access, all openly licensed (mostly CC BY-NC) with visible credits. 33 show a close relative and say so. 22 species have schematic drawings made for this page.
Rules used: no private people or bodies, no licence that forbids changes.

## Tests (working folder, `src/`)

| Script | Checks |
|---|---|
| `flows.js a` to `d` | search, comparison, back, keys, map, colours, playback, About, bottom sheet, links, folding and unfolding |
| `touch.js w h dpr a`, `b` or `c` | one- and two-finger gestures, ruler, taps |
| `sitetest.js` | the claude.ai version in a sandboxed frame with a strict content policy |
| `labelcheck.js` | names that would be cut |
| `perf.js w h dpr "code"` | script time per frame (about 2 ms) |
| `shots.js w h dpr name="code;;code"` | pictures into `work/shots/` |

Screen sizes used for the Fold7: inner 984×1092 and 750×832, cover 411×960 and 360×840, landscape, and half folded both ways.

## Limits and open points

- Tested only in an emulated browser with software graphics. The Fold7 sizes come from one third-party table and my assumptions; the real frame rate is unknown.
- The distances are a separate analysis and not peer reviewed. The comparison with published trees covers 31 species, none of them insects, birds or fishes.
- The root lies on the branch between bacteria and archaea; its exact place on that branch is an assumption.
- The yes/no traits and the "split off earlier" notes are textbook knowledge, proof-read but without a source each.
- A new species needs its genes: `want*.py` and `extract_blast.go` (NCBI BLAST databases on Amazon S3), `orth2.py` (choice of gene copy), `align.py`, `concat2.py`, RAxML-NG, `mergebl.py`, `sublayouts.py`. The intermediate files (several GB) are not in the repository, so this part starts from the downloads.
- `index.html` is the list browser and `zoom.html` the older zoomable tree that this page replaces. The ages in `zoom.html` have no source and say so.
