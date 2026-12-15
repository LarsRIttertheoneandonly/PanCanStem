#!/bin/sh
# Assemble the pyramid / 3D page: shell + tree data + scripts
cd "$(dirname "$0")"
T=src/tree.txt; [ -f "$T" ] || T=src/data.txt
{ cat src/pv-shell.html
  printf '<script type="text/plain" id="data">\n'; cat "$T"; printf '</script>\n<script>(()=>{\n'
  cat src/draw1.js src/draw2.js src/core.js src/pv-common.js src/pv-evid.js src/pv-pyr.js src/pv-3d.js src/pv-ui.js
  if [ -n "$TEST" ]; then cat src/pv-ui2.js; else grep -v "^window.__cf" src/pv-ui2.js; fi
  printf '})()</script>\n</body>\n</html>\n'; } > pyramid.html
echo "built pyramid.html from $T: $(wc -c < pyramid.html) bytes"
