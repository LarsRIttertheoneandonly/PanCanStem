"""my branch lengths against two published trees with branch lengths -> work/compare.json (shown in the About text)
Moody et al. 2024: all life, five gene pairs duplicated before LUCA, so every species is there twice. Title et al. 2024: lizards and snakes, DNA."""
import json,os,re,sys,urllib.request,numpy as np
R='@WORK@/'; G='https://raw.githubusercontent.com/'; os.makedirs(R+'dl/compare',exist_ok=True); sys.setrecursionlimit(9999)
FILES={'moody':G+'sabifo4/LUCA-divtimes/main/00_data_formatting/00_raw_data/trees/00_IQTREE/round2/BLE_LUCA_DUP_NEWTOPO.treefile','title':G+'macroevolution/squamata/main/data/1.tree_inference/mainTrees/squamates_Title_Science2024_molecular_constrained.tre'}
def tree(k):
    f=R+f'dl/compare/{k}.tre'
    if not os.path.exists(f): b=urllib.request.urlopen(FILES[k],timeout=60).read(); open(f,'wb').write(b)
    par,bl,nm,cur=[-1],[0.],[''],0
    for t in re.findall(r'\(|\)|,|[^(),]+',open(f).read().strip().rstrip(';')):
        if t in '(,':
            if t==',': cur=par[cur]
            par.append(cur); bl.append(0.); nm.append(''); cur=len(par)-1
        elif t==')': cur=par[cur]
        else: a=t.rsplit(':',1); nm[cur]=a[0].strip("'"); bl[cur]=float(a[1]) if len(a)>1 else 0.
    return par,bl,nm
def dist(par,bl,a,b):
    A={}; d=0; i=a
    while i!=-1: A[i]=d; d+=bl[i]; i=par[i]
    d=0; i=b
    while i not in A: d+=bl[i]; i=par[i]
    return d+A[i]
N=json.load(open(R+'work/out/data.json'))['nodes']; P=[-1]+[o['p'] for o in N[1:]]; L=[o['L'] for o in N]; name={o['n']:i for i,o in enumerate(N) if 's' in o}; gen={}
for n,i in name.items(): gen.setdefault(n.split()[0],[]).append(i)
rk=lambda v: np.argsort(np.argsort(v)); cor=lambda a,b: float(np.corrcoef(a,b)[0,1]); out=[]
for k,c,d in (('moody','Moody et al. 2024','10.1038/s41559-024-02461-1'),('title','Title et al. 2024','10.1126/science.adh2449')):
    par,bl,nm=tree(k); T={}
    for i,n in enumerate(nm): # leaves: Genus_species, in Moody's tree with _1 or _2 for the gene copy; organelle genes are left out
        m=re.match(r'([A-Z][a-z]+)_(.+?)(?:_([12]))?$',n)
        if m and not re.search('mito|chloro',n): T.setdefault(m[1]+' '+m[2].replace('_',' '),{})[m[3] or '1']=i
    S=[]; same=0
    for n,q in sorted(T.items(),key=lambda x:x[0] not in name): # the same species first, then a single species of the same genus (deep tree only)
        i=name.get(n)
        if i is None and k=='moody' and len(gen.get(n.split()[0],[]))==1: i=gen[n.split()[0]][0]
        if i is None or i in [s[0] for s in S] or k=='moody' and len(q)<2: continue
        S.append((i,q)); same+=n in name
    X=np.array([dist(P,L,a[0],b[0]) for j,a in enumerate(S) for b in S[:j]]); Y=np.array([np.mean([dist(par,bl,a[1][z],b[1][z]) for z in a[1]]) for j,a in enumerate(S) for b in S[:j]])
    o={'c':c,'d':d,'n':len(S),'same':same,'r':round(cor(X,Y),3),'rank':round(cor(rk(X),rk(Y)),3)}; out.append(o); print(o,'theirs/mine',np.round(np.quantile(Y/X,[0,.5,1]),2),[N[s[0]]['n'] for s in S][:30])
json.dump(out,open(R+'work/compare.json','w'))
