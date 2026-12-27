# 3D time tree: pipeline and handoff

Goal: a 3D tree of life. Height = geological time, sideways distance along a branch = genetic change.
Zoomable, works on a phone (Galaxy Z Fold7), time slider, photos kept from the older versions.

Status: data stage. The 3D page is not built yet.

## Files
- `tree.txt`: species tree, 317 species and 316 two-way forks. Indentation is depth.
  `N` fork, `N?` fork whose order is still debated, `S` species. Source letter: `r` RefSeq, `n` nr, `t` TSA,
  `o` only mitochondrial/plastid proteins available.
- `species_sources.json`: NCBI taxid used for each species.
- `extract_blast.go`: streams chosen proteins out of NCBI's public BLAST databases (S3 bucket `ncbi-blast-databases`).
- `want*.py`, `pick.py`: decide which proteins to request. `refdb.py`, `refsmall.py`: marker-gene reference.
- `ages.py`, `chron.py`, `ct.py`: read fork ages from published dated trees (DateLife compilation).
- `tq.py`: offline NCBI taxonomy. `stree.py`: reads `tree.txt`. `pmc.sh`: downloads open-access papers.
Scripts use a scratch folder with `src/`, `work/` and `dl/`; the path is set at the top of each file.

## Method
1. Genetic distance: 320 curated eukaryote genes (Strassert et al. 2021, supplementary data) plus universal genes,
   aligned and fitted as branch lengths (substitutions per site) on the fixed tree.
2. Time: published dated trees; median and range per fork, with sources. No ages from memory.
3. Photos: iNaturalist Open Data, open licences, credit shown on screen.
