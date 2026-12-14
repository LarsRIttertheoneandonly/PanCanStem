#!/bin/sh
# Assemble the single-file page: shell + tree data + scripts
cd "$(dirname "$0")"
T=src/tree.txt; [ -f "$T" ] || T=src/data.txt
{ cat src/shell.html
  printf '<script type="text/plain" id="data">\n'; cat "$T"; printf '</script>\n<script>(()=>{\n'
  cat src/draw1.js src/draw2.js src/core.js src/map.js; if [ -n "$TEST" ]; then cat src/ui.js; else grep -v "^window.__cf" src/ui.js; fi
  printf '})()</script>\n</body>\n</html>\n'; } > index.html
echo "built index.html from $T: $(wc -c < index.html) bytes"
