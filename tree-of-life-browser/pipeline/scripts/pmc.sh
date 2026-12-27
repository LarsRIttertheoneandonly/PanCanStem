#!/bin/bash
# usage: pmc.sh PMCID... -> text + file list
B=https://pmc-oa-opendata.s3.amazonaws.com
for id in "$@"; do
  ls=$(curl -s "$B/?list-type=2&prefix=$id.&max-keys=200"); v=$(echo "$ls" | grep -o "<Key>$id\.[0-9]*/" | sed 's/<Key>//' | sort -V | tail -1)
  [ -z "$v" ] && { echo "$id: not in open-access set"; continue; }
  echo "$ls" | grep -o "<Key>$v[^<]*" | sed "s/<Key>$id\.[0-9]*\///" | grep -viE '\.(jpg|gif|json|png|tif)$' > /tmp/claude-0/s/406107989777/scratchpad/dl/pmc/$id.files
  curl -s "$B/$v${v%/}.txt" -o /tmp/claude-0/s/406107989777/scratchpad/dl/pmc/$id.txt
  echo "$id $v $(wc -c < /tmp/claude-0/s/406107989777/scratchpad/dl/pmc/$id.txt) $(grep -vE '\.(xml|txt|pdf)$' /tmp/claude-0/s/406107989777/scratchpad/dl/pmc/$id.files | tr '\n' ' ' | cut -c1-160)"
done
