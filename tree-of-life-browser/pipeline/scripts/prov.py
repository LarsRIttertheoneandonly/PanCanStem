"""provisional branch lengths: non-negative least squares of consensus pairwise distances on the fixed tree"""
import sys,pickle,json,numpy as np,scipy.sparse as ss
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o
G,ref,r,z,cor,Ls,bad=pickle.load(open(R+'work/qc3.pkl','rb')); N=o.N; ref=ref*np.median(r)
def path(i):
    s=set()
    while N[i]['p'] not in (None,-1): s.add(i); i=N[i]['p']
    return s
Pp=[path(i) for i in o.SP]; rows=[];cols=[];y=[];w=[];k=0
for a in range(o.n):
    for b in range(a+1,o.n):
        d=ref[a,b]
        if np.isnan(d): continue
        for e in Pp[a]^Pp[b]: rows.append(k); cols.append(e)
        y.append(d); w.append(1/(.03+d)); k+=1
A=ss.csr_matrix((np.ones(len(rows)),(rows,cols)),shape=(k,len(N))); w=np.array(w); y=np.array(y); W=ss.diags(w)@A; Y=y*w; H=(W.T@W+ss.identity(len(N))*1e-3).toarray(); g=W.T@Y; x=np.full(len(N),.05)
for it in range(1500):   # multiplicative updates keep lengths positive
    x*=np.maximum(g,1e-12)/np.maximum(H@x,1e-12)
print('pairs',k,'fit r',round(float(np.corrcoef(A@x,y)[0,1]),4)); json.dump({str(i):float(x[i]) for i in range(len(N)) if i},open(R+'work/bl_prov.json','w'))
dep=lambda i:sum(x[e] for e in path(i)); print('root-to-tip',{s:round(float(dep(o.SP[o.ix[s]])),2) for s in ('Escherichia coli','Methanosarcina acetivorans','Homo sapiens','Drosophila melanogaster','Caenorhabditis elegans','Saccharomyces cerevisiae','Arabidopsis thaliana','Trypanosoma brucei')})
