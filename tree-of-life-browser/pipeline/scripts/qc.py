"""write per-gene FASTA, quick FAMSA alignment, find misfit sequences and misfit genes"""
import json,os,sys,pickle,subprocess,collections,numpy as np,multiprocessing as mp,statistics
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o
A=R+'work/aln/'; os.makedirs(A,exist_ok=True); B=R+'mm/envs/phy/bin/'; AA='ACDEFGHIKLMNPQRSTVWY'; code=np.full(256,20,np.uint8)
for i,c in enumerate(AA): code[ord(c)]=i
def readfa(f):
    out={}; k=None
    for l in open(f):
        if l[0]=='>': k=int(l[1:]); out[k]=[]
        else: out[k].append(l.strip())
    return {k:''.join(v) for k,v in out.items()}
def pd(M):
    """pairwise corrected distance from integer alignment matrix (rows species); nan when <60 shared sites"""
    H=np.zeros((M.shape[0],M.shape[1],20),np.float32)
    for a in range(20): H[:,:,a]=M==a
    V=(M<20).astype(np.float32); n=V@V.T; X=H.reshape(len(M),-1); s=X@X.T; p=1-s/np.maximum(n,1); p=np.clip(p,0,.86); d=-np.log(1-p-.2*p*p+1e-9); d[n<60]=np.nan; return d
def quick(g):
    f=A+g; subprocess.run([B+'famsa','-t','1',f+'.fa',f+'.fam'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); S=readfa(f+'.fam'); ids=sorted(S); M=np.array([np.frombuffer(S[i].encode(),np.uint8) for i in ids]); M=code[M]
    occ=(M<20).mean(0); M=M[:,occ>.6]; D=np.full((o.n,o.n),np.nan,np.float32); d=pd(M); D[np.ix_(ids,ids)]=d; return g,D,M.shape[1]
if __name__=='__main__':
    res=pickle.load(open(R+'work/orth2.pkl','rb')); K=json.load(open(R+'work/prok_sel.json')); pk={}; k=None
    for l in open(R+'work/prok.faa'):
        if l[0]=='>': a=l[1:].split('|',2); k=(a[0],a[1])
        else: pk[k]=l.strip()
    for g,d in res.items():
        L=[(o.ix[s],q) for s,(ac,q) in d.items()]; med=statistics.median(len(q) for _,q in L); L=[(j,q) for j,q in L if len(q)>.4*med and len(q)<5*med+500]
        if g in K: L+=[(o.tx[t],'X'.join(pk[(t,a)] for a in ac)) for t,ac in K[g].items()]
        open(A+g+'.fa','w').write(''.join(f'>{j}\n{q}\n' for j,q in L))
    G=sorted(res,key=lambda g:-os.path.getsize(A+g+'.fa'))
    with mp.Pool(4) as p: Q=dict((g,(D,L)) for g,D,L in p.imap_unordered(quick,G))
    pickle.dump(Q,open(R+'work/qc.pkl','wb')); print('genes',len(Q),'trimmed sites',sum(v[1] for v in Q.values()))
