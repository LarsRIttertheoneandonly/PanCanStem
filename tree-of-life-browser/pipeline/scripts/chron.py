import pickle,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'
o=pickle.load(open(R+'work/chron.pkl','rb'))
T=o['trees']
def get(d,*ks):
    for k in ks:
        if k in d: return d[k]
def load():
    out=[]
    for name,t in T.items():
        t={str(k):v for k,v in t.items()} if hasattr(t,'items') else t
        out.append((str(name),t))
    return out
if __name__=='__main__':
    L=load(); print(len(L)); n,t=L[0]; print(n[:200]); print({k:(type(v).__name__, getattr(v,'shape',None) or (len(v) if hasattr(v,'__len__') else v)) for k,v in t.items()})
    for i,(n,t) in enumerate(L):
        tip=t.get('tip.label'); e=np.asarray(t['edge']); el=np.asarray(t['edge.length'],float); nt=len(tip)
        # root depth
        par={int(c):(int(p),l) for (p,c),l in zip(e,el)}
        d=0;c=1
        while c in par: p,l=par[c]; d+=l; c=p
        print(f"{i:3d} n={nt:6d} age={d:8.1f} {str(tip[0])[:22]:22s} | {n[:112]}")
