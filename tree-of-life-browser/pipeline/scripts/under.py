import sys; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
from chk import *
import pickle,os
# counts for every taxid having refseq protein
p=R+'work/rs_counts.pkl'
if not os.path.exists(p):
    d={}
    with rsidx.env.begin(db=h) as tx:
        for k,v in tx.cursor(): d[struct.unpack('<i',k)[0]]=int(pto[struct.unpack('<q',v)[0]//4])
    pickle.dump(d,open(p,'wb'))
C=pickle.load(open(p,'rb'))
def lineage(t):
    o=[]
    while t in par and par[t]!=t: o.append(t); t=par[t]
    return o
if __name__=='__main__':
    mn=int(sys.argv[1]); 
    for g in sys.argv[2:]:
        gt=[t for t,(s,c) in n.items() if s.lower()==g.lower()]
        r=[]
        for x in gt:
            r+= [(C[t],n[t][0]) for t in sub(x) if C.get(t,0)>=mn]
        r.sort(reverse=True); print(f'## {g} [{len(r)}]:', '; '.join(f'{b} {a//1000}k' for a,b in r[:14]))
