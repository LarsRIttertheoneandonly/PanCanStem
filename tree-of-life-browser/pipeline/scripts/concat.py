"""mitochondrial partition for vertebrates + concatenation of all trimmed genes + fixed tree"""
import json,os,sys,re,glob,pickle,subprocess,collections,numpy as np,multiprocessing as mp
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o,qc,stree
N=o.N; vert=next(x['id'] for x in N if x['n']=='Vertebrata'); V={str(o.P[o.sp[j]]['taxid']):j for j in range(o.n) if vert in o.anc[j]}
MT={'ND1':r'NADH dehydrogenase subunit (1|I)$','ND2':r'NADH dehydrogenase subunit (2|II)$','ND4':r'NADH dehydrogenase subunit (4|IV)$','ND5':r'NADH dehydrogenase subunit (5|V)$','COX1':r'cytochrome c oxidase subunit (1|I)$','COX2':r'cytochrome c oxidase subunit (2|II)$','COX3':r'cytochrome c oxidase subunit (3|III)$','CYTB':r'cytochrome b$','ATP6':r'ATP synthase F0 subunit 6$'}
def rd(f):
    out=[]; k=None
    for l in open(f):
        if l[0]=='>':
            a=l[1:].rstrip('\n').split('|',2); k=None
            if a[0] in V and a[1][:3] in('YP_','NP_'):
                t=re.sub(r' \(mitochondrion\)| \[.*','',a[2]).strip(); k=next((g for g,r in MT.items() if re.match(r,t)),None)
            if k: out.append([k,V[a[0]],None])
        elif k: out[-1][2]=l.strip(); k=None
    return out
if __name__=='__main__':
    B=R+'mm/envs/phy/bin/'; os.makedirs(R+'work/ml',exist_ok=True); mt=collections.defaultdict(dict)
    with mp.Pool(4) as p:
        for L in p.imap_unordered(rd,glob.glob(R+'dl/faa_rs/*.faa')+glob.glob(R+'dl/faa_nr/*.faa')):
            for g,j,q in L:
                if len(q)>len(mt[g].get(j,'')): mt[g][j]=q
    sph=o.ix['Sphenodon punctatus']; print('mt genes',{g:(len(d),sph in d) for g,d in mt.items()}); cat=collections.defaultdict(list); pos=0; parts=[]
    G,ref,r,z,cor,Ls,bad=pickle.load(open(R+'work/qc3.pkl','rb')); blocks=[]
    for k,g in enumerate(G):
        S=qc.readfa(R+f'work/al2/{g}.trim'); blocks.append((g,{j:q for j,q in S.items() if not bad[k,j]}))
    mtS={}
    for g,d in mt.items():
        f=R+f'work/ml/mt_{g}'; open(f+'.fa','w').write(''.join(f'>{j}\n{q}\n' for j,q in d.items())); subprocess.run(f'{B}famsa -t 4 {f}.fa {f}.aln >/dev/null 2>&1; {B}trimal -in {f}.aln -out {f}.trim -gt 0.8 -fasta',shell=True); mtS[g]=qc.readfa(f+'.trim')
    mm=collections.defaultdict(str)
    for g,S in mtS.items():
        L=len(next(iter(S.values())))
        for j in V.values(): mm[j]+=S.get(j,'-'*L)
    blocks.append(('MITO',dict(mm))); seq=[[] for _ in range(o.n)]; n0=np.zeros(o.n,int)
    for g,S in blocks:
        L=len(next(iter(S.values()))); parts.append((g,pos+1,pos+L)); pos+=L
        for j in range(o.n):
            q=re.sub('[^ACDEFGHIKLMNPQRSTVWY-]','-',S.get(j,'-'*L)); seq[j].append(q); n0[j]+=L-q.count('-')
    seq=[''.join(q) for q in seq]
    def nw(i): return f"s{o.SP.index(i)}" if N[i]['sp'] else '('+','.join(nw(k) for k in N[i]['k'])+')'
    a,b=N[0]['k']; open(R+'work/ml/fix.nwk','w').write(f"({nw(a)},{','.join(nw(k) for k in N[b]['k'])});\n")
    open(R+'work/ml/all.fa','w').write(''.join(f'>s{j}\n{q}\n' for j,q in enumerate(seq))); open(R+'work/ml/part.txt','w').write(''.join(f'LG+G4m, {g} = {a}-{b}\n' for g,a,b in parts))
    json.dump([int(x) for x in n0],open(R+'work/ml/sites.json','w')); print('partitions',len(parts),'sites',pos,'mito',parts[-1]); od=np.argsort(n0); print('fewest sites',[(o.sp[j],int(n0[j])) for j in od[:14]]); print('median sites per species',int(np.median(n0)),'filled',round(float(n0.sum()/pos/o.n),3))
