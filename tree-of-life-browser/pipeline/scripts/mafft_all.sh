cd /tmp/claude-0/s/406107989777/scratchpad/work/al2; export PATH=/tmp/claude-0/s/406107989777/scratchpad/mm/envs/phy/bin:$PATH
ls -S *.fa | xargs -P 4 -I{} sh -c 'f=$(basename {} .fa); mafft --quiet --thread 1 --anysymbol --retree 2 --maxiterate 30 $f.fa > $f.aln && trimal -in $f.aln -out $f.trim -gt 0.7 -st 0.0005 -fasta 2>/dev/null; echo $f >> done.txt'
echo ALLDONE >> done.txt
