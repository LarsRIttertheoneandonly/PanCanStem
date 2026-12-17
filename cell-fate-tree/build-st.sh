#!/bin/sh
# Assemble the cell fate map (3D body x time and cone, pyramid, list): shell + tree data + scripts -> spacetime.html.
# The previous build, pyramid.html, is kept as it was published (sources: commit aa9e0f3).
cd "$(dirname "$0")"
T=src/tree.txt; [ -f "$T" ] || T=src/data.txt
node st-layout.js || exit 1
{ cat src/pv-shell.html
  printf '<script type="text/plain" id="data">\n'; cat "$T"; printf '</script>\n<script>(()=>{\n'
  cat src/st-pos.js src/draw1.js src/draw2.js src/core.js src/pv-common.js src/pv-evid.js src/pv-pyr.js src/pv-3d.js src/pv-body.js src/pv-ui.js
  if [ -n "$TEST" ]; then cat src/pv-ui2.js; else grep -v "^window.__cf" src/pv-ui2.js; fi
  printf '})()</script>\n</body>\n</html>\n'; } > spacetime.html
echo "built spacetime.html from $T: $(wc -c < spacetime.html) bytes"
