"""consistent orthologue choice: for every gene x species keep all distinct candidate copies, then pick the copy
that agrees best with the copies chosen in the nearest relatives (alignment-free k-mer similarity)"""
import json,collections,os,sys,glob,pickle,numpy as np,scipy.sparse as ss,multiprocessing as mp
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree
P=json.load(open(R+'work/picked.json')); N=stree.load(); SP=[x['id'] for x in N if x['sp']]; sp=[N[i]['n'] for i in SP]; ix={s:j for j,s in enumerate(sp)}
D,F=pickle.load(open(R+'work/dates.pkl','rb')); n=len(sp)
def age(i):
    while i not in F: i=N[i]['p']
    return F[i]
anc=[]
for i in SP:
    a=[]; k=i
    while N[k]['p'] not in (None,-1): k=N[k]['p']; a.append(k)
    anc.append(a)
AG=np.zeros((n,n))
for a in range(n):
    A=set(anc[a])
    for b in range(a+1,n): AG[a,b]=AG[b,a]=age(next(k for k in anc[b] if k in A))
euk=next(x['id'] for x in N if x['n']=='Eukaryota'); isE=np.array([euk in a for a in anc]); tx={str(P[s]['taxid']):j for j,s in enumerate(sp)}
def kset(q,k=4): return {hash(q[i:i+k])&0xfffff for i in range(len(q)-k+1)}
def job(a):
    g,L=a # L: (species index, score, acc, seq)
    by=collections.defaultdict(list)
    for s,b,ac,q in L: by[s].append((b,ac,q))
    C=[]
    for s,v in by.items():
        v.sort(reverse=True); keep=[]
        for b,ac,q in v[:40]:
            if b<.45*v[0][0]: break
            K=kset(q)
            if any(len(K&o[3])>.85*min(len(K),len(o[3])) for o in keep): continue   # isoform / near-identical copy
            keep.append((b,ac,q,K))
            if len(keep)>=5: break
        C+=[(s,)+k for k in keep]
    if len(C)<30: return g,{}
    r=[];c=[]
    for i,x in enumerate(C): r+=[i]*len(x[4]); c+=list(x[4])
    M=ss.csr_matrix((np.ones(len(r),np.float32),(r,c)),shape=(len(C),1<<20)); I=(M@M.T).toarray(); sz=np.array([len(x[4]) for x in C],float); S=I/np.minimum.outer(sz,sz)
    sidx=np.array([x[0] for x in C]); cand=collections.defaultdict(list)
    for i,x in enumerate(C): cand[x[0]].append(i)
    ch={s:v[0] for s,v in cand.items()}; W=1/(AG+4)**1.2
    chg0=0
    for it in range(8):
        chg=0
        for s,v in cand.items():
            if len(v)<2: continue
            o=[t for t in ch if t!=s]; w=W[s,o]; top=np.argsort(-w)[:14]; o=[o[k] for k in top]; w=w[top]; sc=[]
            for i in v: sc.append((S[i,[ch[t] for t in o]]*w).sum()/w.sum()*(.72+.28*C[i][1]/C[v[0]][1]))
            b=v[int(np.argmax(sc))]
            if b!=ch[s]: ch[s]=b; chg+=1
        chg0+=chg
        if not chg: break
    multi=sum(len(v)>1 for v in cand.values())
    return g,{sp[s]:(C[i][2],C[i][3]) for s,i in ch.items()},multi,sum(ch[s]!=v[0] for s,v in cand.items())
if __name__=='__main__':
    hits=collections.defaultdict(list); need={}
    for f in ('hits_rs.tsv','hits_nr.tsv'):
        for l in open(R+'work/'+f):
            q,t,pid,ln,ql,sl,bs=l.split('\t'); a=q.split('|'); j=tx.get(a[0])
            if j is None or not isE[j]: continue
            cov=float(ln)/float(sl); sc=float(bs)*(1 if cov>.6 else .75); need[(a[0],a[1])]=None; hits[t.split('~')[0]].append((j,sc,(a[0],a[1])))
    def rd(f):
        out={}; k=None
        for l in open(f):
            if l[0]=='>': a=l[1:].split('|',2); k=(a[0],a[1]) if (a[0],a[1]) in need else None
            elif k: out[k]=l.strip()
        return out
    with mp.Pool(4) as p:
        for o in p.imap_unordered(rd,glob.glob(R+'dl/faa_rs/*.faa')+glob.glob(R+'dl/faa_nr/*.faa')+glob.glob(R+'dl/faa_tsa/*.faa')): need.update(o)
        print('sequences',sum(v is not None for v in need.values()),flush=True)
        res={}; mu=sw=0
        for r in p.imap_unordered(job,((g,[(s,b,k[1],need[k]) for s,b,k in L if need[k]]) for g,L in hits.items())):
            if r[1]: res[r[0]]=r[1]; mu+=r[2]; sw+=r[3]
    pickle.dump(res,open(R+'work/orth2.pkl','wb')); c=collections.Counter(s for d in res.values() for s in d)
    print('genes',len(res),'gene-species pairs',sum(map(len,res.values())),'with several copies',mu,'copy changed by relatives',sw); print('fewest genes',sorted((v,k) for k,v in c.items())[:9]); print('occupancy',sorted(map(len,res.values()))[::40])
