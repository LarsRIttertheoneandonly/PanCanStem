import json,os,sys,pickle,collections,numpy as np,multiprocessing as mp
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o,qc
EXT=sys.argv[1] if len(sys.argv)>1 else 'fam'
def pd(M,w=None):
    n_,L=M.shape; H=np.zeros((n_,L*20),np.float32); 
    for a in range(20): H[:,a*L:(a+1)*L]=M==a
    V=(M<20).astype(np.float32); n=V@V.T; s=H@H.T; p=np.clip(1-s/np.maximum(n,1),0,.84); d=-np.log(1-p-.2*p*p); d[n<50]=np.nan; return d
def load(g):
    S=qc.readfa(qc.A+g+'.'+EXT); ids=sorted(S); M=qc.code[np.array([np.frombuffer(S[i].encode(),np.uint8) for i in ids])]
    if EXT=='fam': M=M[:,(M<20).mean(0)>.6]
    D=np.full((o.n,o.n),np.nan,np.float32); D[np.ix_(ids,ids)]=pd(M); return g,D,M.shape[1]
def analyse(Q):
    G=sorted(Q); X=np.stack([Q[g][0] for g in G]); E=o.isE; ut=np.triu(np.ones((o.n,o.n),bool),1)&np.outer(E,E)
    r=np.array([np.nanmedian(x[ut]) for x in X]); 
    for it in range(4):
        ref=np.nanmedian(X/r[:,None,None],0); r=np.array([np.nanmedian((x/np.maximum(ref,.02))[ut]) for x in X])
    near=np.argsort(o.AG+np.eye(o.n)*1e9,1); bad=[]; z=np.full((len(G),o.n),np.nan)
    for k,g in enumerate(G):
        res=X[k]-r[k]*ref; exp=r[k]*ref
        for s in range(o.n):
            t=[t for t in near[s] if t!=s and not np.isnan(res[s,t])][:9]
            if len(t)<4: continue
            z[k,s]=np.median(res[s,t]/(.045+.33*exp[s,t]))
    cor=[np.corrcoef(np.nan_to_num(X[k][ut&~np.isnan(X[k])&~np.isnan(ref)]),ref[ut&~np.isnan(X[k])&~np.isnan(ref)])[0,1] for k in range(len(G))]
    return G,ref,r,z,np.array(cor)
if __name__=='__main__':
    G=[f[:-3] for f in os.listdir(qc.A) if f.endswith('.fa')]
    with mp.Pool(4) as p: Q={g:(D,L) for g,D,L in p.imap_unordered(load,G,4)}
    G,ref,r,z,cor=analyse(Q); pickle.dump((G,ref,r,z,cor,{g:Q[g][1] for g in G}),open(R+'work/qc2.pkl','wb'))
    print('z quantiles 50/90/95/98/99:',np.round(np.nanquantile(z,[.5,.9,.95,.98,.99]),2)); T=1.5
    b=[(G[k],o.sp[s],round(float(z[k,s]),1)) for k in range(len(G)) for s in range(o.n) if z[k,s]>T]; print('flagged',len(b),'of',int((~np.isnan(z)).sum())); c=collections.Counter(s for _,s,_ in b); print('species most flagged',c.most_common(22)); print('genes most flagged',collections.Counter(g for g,_,_ in b).most_common(10))
    print('gene correlation with consensus, quantiles',np.round(np.quantile(cor,[0,.05,.1,.25,.5,.9]),2),'sites',sum(Q[g][1] for g in G))
