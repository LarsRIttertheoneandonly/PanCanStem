import json,os,sys,pickle,collections,numpy as np,multiprocessing as mp,subprocess
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o,qc,qc2
A2=R+'work/al2/'
def mat(f):
    S=qc.readfa(f); ids=sorted(S); return ids,qc.code[np.array([np.frombuffer(S[i].encode(),np.uint8) for i in ids])]
def load(g):
    ids,M=mat(A2+g+'.trim'); D=np.full((o.n,o.n),np.nan,np.float32); D[np.ix_(ids,ids)]=qc2.pd(M); return g,D,M.shape[1]
def cmp(g):
    out=[]
    for e in ('aln','linsi'):
        ids,M=mat(A2+g+'.'+e); M=M[:,(M<20).mean(0)>.7]; out.append((ids,qc2.pd(M),M.shape[1]))
    a,b=out; u=np.triu_indices(len(a[0]),1); x,y=a[1][u],b[1][u]; k=~np.isnan(x)&~np.isnan(y); return g,round(float(np.corrcoef(x[k],y[k])[0,1]),4),round(float(np.median(y[k&(x>.3)]/x[k&(x>.3)])),3),a[2],b[2]
if __name__=='__main__':
    G=json.load(open(R+'work/chosen.json'))
    with mp.Pool(4) as p:
        Q={g:(D,L) for g,D,L in p.imap_unordered(load,G,4)}; C=p.map(cmp,[f[:-6] for f in os.listdir(A2) if f.endswith('.linsi')])
    print('FAMSA vs MAFFT (gene, distance correlation, ratio, sites):',C)
    G,ref,r,z,cor=qc2.analyse(Q); print('sites after trimming',sum(Q[g][1] for g in G)); print('z 50/95/99/99.5',np.round(np.nanquantile(z,[.5,.95,.99,.995]),2)); bad=z>2.2
    b=[(G[k],o.sp[s],round(float(z[k,s]),1)) for k,s in zip(*np.where(bad))]; print('dropped in 2nd pass',len(b),collections.Counter(s for _,s,_ in b).most_common(8)); print('corr quantiles',np.round(np.quantile(cor,[0,.1,.5]),2))
    pickle.dump((G,ref,r,z,cor,{g:Q[g][1] for g in G},bad),open(R+'work/qc3.pkl','wb'))
