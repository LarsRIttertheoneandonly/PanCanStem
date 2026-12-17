# Handoff: space-time 3D layout

Read this first if a new session or context picks up this work.

## Request (user, summary)
Re-arrange the 3D view so space reflects biology instead of a cone:
- one axis = developmental time (zygote = 0 at the bottom, later cells higher)
- the other two = body axes (anterior-posterior, dorsal-ventral)
- "spare no expense"; write a handoff early; keep the current version safe.

## Versions
- Previous version (pyramid + 3D cone): artifact
  https://claude.ai/artifact/Vpg62xXuQwJTYNU1XZndhN (slug e967ed81-9f85-4cf0-b5fe-8ac78f89cc7d).
  Do NOT overwrite it. Its sources are commit aa9e0f3; `pyramid.html` in the repo is that build, frozen.
- New version (body × time): `spacetime.html`, built by `./build-st.sh`. Artifact
  https://claude.ai/artifact/WWpDR1iV7KxVsypLdJbaXT (slug ef02afe9-36d9-4ca9-b1d2-a60c4c4b12aa).
  Republish with publish_files (slug + base_version from get_artifact).

## How it works
1. `src/st.txt`: one line per cell, `name|time|ap dv|leaf-default-time`.
   - time: `d` days after fertilization, `w` weeks after fertilization,
     `m` months after birth, `y` years after birth (birth = 266 d).
   - ap: -1 head ... +1 tail; dv: -1 back ... +1 belly. Extraembryonic tissues sit
     outside the body on the ventral side (placenta, yolk sac) or dorsal (amnion).
   - A line may give only some fields; missing ones are inherited or interpolated.
2. `st-layout.js` (Node, run by the build): time -> height on a log-like scale with
   milestone stops; anchored cells at their (ap, dv); others between parent and anchored
   descendants or on a ring around the parent; overlap relaxation. Writes `src/st-pos.js`.
   `node st-layout.js -v` prints warnings (child earlier than parent, unknown names).
3. `src/pv-3d.js`: two arrangements (body, cone) with a morph; variable lens
   (CAM.fov; the Body plan and Timeline presets use a 9° long lens so they read flat);
   intro "film" with a camera that follows the growing embryo (`D3.followStart`).
4. `src/pv-body.js`: floor (embryo outline, amnion, yolk sac, cord, placenta, uterine wall,
   organ names), time axis with milestones, compass.
5. `src/pv-ui2.js`: time slider + play (`setTF`, `grow`), journeys grow the world with
   the marble, reduced-motion support.

## Status
- [x] st.txt annotations (783/783 cells timed, 307 anchored)
- [x] layout script
- [x] 3D layout switch + decorations
- [x] time slider, intro film, journeys in time
- [x] checks: desktop dark/light, iPhone 13, iPhone SE, deep link, journey, pyramid, list
- [x] new artifact created, committed, pushed
- [x] "How to read this map" panel (? button next to the time slider)

## Ideas for later
- NMP: the user doubts it; a later version may give spinal cord/somites two origins.
- Fetal liver haematopoiesis is not shown (the blood tree routes through bone marrow).
- Leaf-time jitter to break up rows of cells that share a time.
- An "organ census" (tap an organ, list its cells) needs an explicit organ field per cell:
  grouping by nearest floor label was checked and is too rough (e.g. back muscles fall
  under "Kidney"), so it was not built.
