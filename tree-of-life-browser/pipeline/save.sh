#!/bin/bash
# copy scripts, data and page sources from the working folder into the repository (paths become placeholders);
# "bash save.sh html" also copies the built page
S=@WORK@; R=@REPO@; P=$R/pipeline
mkdir -p $P/scripts $P/data $P/page/src
put() { sed -e "s#$S#@WORK@#g" -e "s#$R#@REPO@#g" "$1" > "$2"; }
for f in $S/src/*.py $S/src/*.js $S/src/*.sh $S/src/*.go; do n=$(basename $f); case $n in biascv.py|studybias.py|setup.py|'*'*) ;; *) put $f $P/scripts/$n;; esac; done
put $S/src/setup.py $P/setup.py; put $S/save.sh $P/save.sh
for f in tree traits rename links debated; do cp $S/src/$f.txt $P/data/; done
for f in compare dates est est_extra bl_final sublayouts events ics cites photo_final observers chosen prok_sel; do cp $S/work/$f.json $P/data/; done
cp $S/work/picked.json $P/species_sources.json; cp $S/work/ml2/nuc_sites.json $P/data/; cp $S/work/out/data.json $P/data/page_data.json
cp $S/page/build.py $P/page/; cp $S/page/src/* $P/page/src/
[ "$1" = html ] && cp $S/work/out/tree-3d.html $R/tree-3d.html
cd $R && git status --short . | wc -l
