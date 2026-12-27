"""clean data sets: (1) nuclear genes, 311 species; (2) chloroplast proteins, land plants and algae; (3) mitochondrial proteins, vertebrates"""
import json,os,sys,re,glob,pickle,subprocess,collections,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o,qc
N=o.N; B=R+'mm/envs/phy/bin/'; W=R+'work/ml2/'; os.makedirs(W,exist_ok=True)
ORG=['Sphenodon punctatus','Ginkgo biloba','Cycas revoluta','Welwitschia mirabilis','Equisetum arvense','Anthoceros agrestis']; OI={o.ix[s] for s in ORG}
clean=lambda q:re.sub('[^ACDEFGHIKLMNPQRSTVWY-]','-',q)
def nwk(keep):
    def f(i):
        if N[i]['sp']: j=o.SP.index(i); return f's{j}' if j in keep else ''
        c=[x for x in (f(k) for k in N[i]['k']) if x]; return '' if not c else c[0] if len(c)==1 else '('+','.join(c)+')'
    return f
def write(name,blocks,keep,model):
    seq={j:[] for j in keep}; pos=0; P=[]
    for g,S in blocks:
        L=len(next(iter(S.values()))); P.append((g,pos+1,pos+L)); pos+=L
        for j in keep: seq[j].append(clean(S.get(j,'-'*L)))
    open(W+name+'.fa','w').write(''.join(f'>s{j}\n{"".join(q)}\n' for j,q in seq.items())); open(W+name+'.part','w').write(''.join(f'{model}, {g} = {a}-{b}\n' for g,a,b in P))
    f=nwk(set(keep)); top=0
    while sum(bool(f(k)) for k in N[top]['k'])<2: top=next(k for k in N[top]['k'] if f(k))
    a,b=N[top]['k']; 
    if N[b]['sp'] or sum(bool(f(k)) for k in N[b]['k'])<2: a,b=b,a
    open(W+name+'.nwk','w').write(f"({f(a)},{','.join(f(k) for k in N[b]['k'])});\n"); n0={j:sum(len(x)-x.count('-') for x in q) for j,q in seq.items()}; print(name,'species',len(keep),'sites',pos,'fewest',sorted((v,o.sp[j]) for j,v in n0.items())[:4]); return n0
def nuclear():
    G,ref,r,z,cor,Ls,bad=pickle.load(open(R+'work/qc3.pkl','rb')); drop=collections.defaultdict(set)
    for l in open(R+'work/org/q.tsv'):
        q,s,i,c,e=l.split('\t')
        if float(i)>70 and float(c)>45: g,sp,a=q.split('|'); drop[g].add(o.ix[sp.replace('_',' ')])
    drop['erf3b']|={o.ix['Ginkgo biloba'],o.ix['Euperipatoides rowelli']}; print('organelle/paralogue sequences dropped',sum(map(len,drop.values())))
    keep=[j for j in range(o.n) if j not in OI]; bl=[]
    for k,g in enumerate(G):
        S=qc.readfa(R+f'work/al2/{g}.trim'); bl.append((g,{j:q for j,q in S.items() if not bad[k,j] and j not in drop[g] and j not in OI}))
    n0=write('nuc',bl,keep,'LG+G4m'); json.dump({o.sp[j]:v for j,v in n0.items()},open(W+'nuc_sites.json','w'))
    rng=np.random.default_rng(5); od=rng.permutation(len(bl)); uni=set(json.load(open(R+'work/prok_sel.json')))
    for h in (0,1):   # two independent halves, each with half of the universal genes
        u=[i for i in od if bl[i][0] in uni][h::2]; v=[i for i in od if bl[i][0] not in uni][h::2]; write(f'half{h}',[bl[i] for i in sorted(u+v)],keep,'LG+G4m')
def recs(T,ok):
    for f in glob.glob(R+'dl/faa_rs/*.faa')+glob.glob(R+'dl/faa_nr/*.faa'):
        k=None
        for l in open(f):
            if l[0]=='>': a=l[1:].rstrip('\n').split('|',2); k=a if a[0] in T and ok(a) else None
            elif k: yield T[k[0]],k[1],k[2],l.strip(); k=None
def organelle(name,members,ok,refsp,refok,model,minlen=60,mincov=.6,gt=.8,need=.35):
    T={str(o.P[o.sp[j]]['taxid']):j for j in members}; L=list(recs(T,ok)); q=[x for x in L if o.sp[x[0]]==refsp and refok(x) and len(x[3])>=minlen]; seen={}
    for x in q: seen.setdefault(x[3],x)
    open(W+name+'_q.faa','w').write(''.join(f'>{x[1]}\n{x[3]}\n' for x in seen.values())); open(W+name+'_db.faa','w').write(''.join(f'>{x[0]}|{x[1]}\n{x[3]}\n' for x in L)); S={x[0]:{} for x in L}; sq={f'{x[0]}|{x[1]}':x[3] for x in L}
    subprocess.run(f'{B}diamond makedb --in {W}{name}_db.faa -d {W}{name}_db --quiet; {B}diamond blastp -q {W}{name}_q.faa -d {W}{name}_db -o {W}{name}.tsv --sensitive -k 3000 --quiet --threads 4 --outfmt 6 qseqid sseqid pident qcovhsp bitscore',shell=True,check=True)
    best={}
    for l in open(W+name+'.tsv'):
        a,s,i,c,b=l.split('\t')
        if float(c)>=100*mincov: j=int(s.split('|')[0]); best.setdefault(s,(0,0)); 
        else: continue
        if float(b)>best[s][0]: best[s]=(float(b),a)
    G=collections.defaultdict(dict)
    for s,(b,a) in best.items():
        j=int(s.split('|')[0])
        if b>G[a].get(j,(0,))[0]: G[a][j]=(b,sq[s])
    G={a:d for a,d in G.items() if len(d)>=.5*len({j for d in G.values() for j in d})}; bl=[]
    for a,d in G.items():
        f=W+name+'_'+a; open(f+'.fa','w').write(''.join(f'>{j}\n{q}\n' for j,(b,q) in d.items())); subprocess.run(f'timeout 20 {B}famsa -t 1 {f}.fa {f}.aln >/dev/null 2>&1; {B}trimal -in {f}.aln -out {f}.trim -gt {gt} -fasta',shell=True); bl.append((a,qc.readfa(f+'.trim')))
        for e in ('.fa','.aln','.trim'): os.remove(f+e)
    tot=sum(len(next(iter(S.values()))) for _,S in bl); cov=collections.Counter()
    for _,S in bl:
        for j,q in S.items(): cov[j]+=len(q)-q.count('-')
    keep=sorted(j for j in cov if cov[j]>=need*tot); print(name,'genes',len(bl),'missing from set',[s for s in ORG if o.ix[s] in members and o.ix[s] not in keep]); write(name,bl,keep,model)
if __name__=='__main__':
    nm={x['n']:x['id'] for x in N}; mem=lambda c:{j for j in range(o.n) if nm[c] in o.anc[j]}
    organelle('plastid',mem('Viridiplantae'),lambda a:a[1][:3]=='YP_' or a[1].startswith('NP_05') or (a[1][:2] not in('XP','NP','WP') and re.search(r'photosystem|cytochrome|ATP|ribosomal|RNA pol|Rpo|bisphosphate|Psa|Psb|Pet|Atp|Rps|Rpl|RbcL|NADH|Ndh|Clp',a[2]) is not None),'Arabidopsis thaliana',lambda x:x[1].startswith('NP_05'),'cpREV+G4m')
    MT=r'(NADH dehydrogenase subunit|cytochrome c oxidase subunit|cytochrome b|ATP synthase F0 subunit)'; organelle('mito',mem('Vertebrata'),lambda a:a[1][:3] in('YP_','NP_') and re.match(MT,a[2]),'Gallus gallus',lambda x:True,'mtMAM+G4m')
    nuclear()
