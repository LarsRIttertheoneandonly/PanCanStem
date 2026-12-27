"""find organelle-encoded sequences among the chosen nuclear genes: diamond against all organelle-encoded RefSeq proteins of eukaryotes"""
import sys,json,pickle,glob,subprocess,collections; R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o
B=R+'mm/envs/phy/bin/'; W=R+'work/org/'; G=json.load(open(R+'work/chosen.json')); O=pickle.load(open(R+'work/orth2.pkl','rb')); euk={str(o.P[s]['taxid']) for s in O[G[0]]} | {str(o.P[s]['taxid']) for g in G for s in O.get(g,{})}
n=0
with open(W+'org.fa','w') as w:
    for f in glob.glob(R+'dl/faa_*/*.faa'):
        k=False
        for l in open(f):
            if l[0]=='>': a=l[1:].split('|',2); k=a[0] in euk and a[1].startswith('YP_'); h=a[1]; continue
            if k: w.write(f'>{h}\n{l}'); n+=1
with open(W+'q.fa','w') as w:
    for g in G:
        for s,(a,q) in O.get(g,{}).items(): w.write(f'>{g}|{s.replace(" ","_")}|{a}\n{q}\n')
subprocess.run(f'{B}diamond makedb --in {W}org.fa -d {W}org --quiet && {B}diamond blastp -q {W}q.fa -d {W}org -o {W}q.tsv --sensitive -k 1 --quiet --threads 4 --outfmt 6 qseqid sseqid pident qcovhsp evalue',shell=True,check=True)
F=[]
for l in open(W+'q.tsv'):
    q,s,i,c,e=l.split('\t')
    if float(i)>42 and float(c)>45: F.append((q,s,float(i),float(c)))
print('organelle proteins',n,'flagged',len(F)); c=collections.defaultdict(list)
for q,s,i,cv in F: g,sp,a=q.split('|'); c[sp].append((g,a,round(i)))
for s,v in sorted(c.items(),key=lambda x:-len(x[1])): print(s,len(v),v[:9])
json.dump({s.replace('_',' '):[g for g,_,_ in v] for s,v in c.items()},open(R+'work/organelle_drop.json','w'))
