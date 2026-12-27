"""final step of the dating: a fork must be older than the next one by at least 85% of the gap that studies dating both forks find
between the two (needs two such studies; median of their log ratios). Without it, forks whose ages come from different studies get
squeezed together, e.g. gibbons and great apes. `python3 gaps.py` writes work/dates.pkl; `python3 gaps.py cv` cross-validates."""
import sys,pickle,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); PHI,NEED=.85,2
def fit(N,D,K,phi=PHI,need=NEED,floor=np.log(1.012),it=6000):
    """D: fork -> dict(age,w) or None; K: fork -> published estimates [(study,age,lo,hi,weight)]. Least weighted movement in log age (Dykstra)"""
    ids=[i for i in D if D[i]]; ix={i:j for j,i in enumerate(ids)}; y=np.array([np.log(D[i]['age']) for i in ids]); w=np.array([min(D[i]['w'],12) for i in ids]); C=[]
    for i in ids:
        p=N[i]['p']; g=floor
        while p not in (None,-1) and not D.get(p): p=N[p]['p']; g+=floor
        if p in (None,-1): continue
        a={e[0]:e[1] for e in K[p] if e[4]>0}; b={e[0]:e[1] for e in K[i] if e[4]>0}; r=[np.log(a[s]/b[s]) for s in a if s in b]
        C.append((ix[p],ix[i],max(g,phi*float(np.median(r))) if len(r)>=need else g))
    x=y.copy(); lam=np.zeros(len(C))
    for _ in range(it):
        mx=0
        for q,(p,c,g) in enumerate(C): v=g-(x[p]-x[c]); s=1/w[p]+1/w[c]; d=max(-lam[q],v/s); lam[q]+=d; x[p]+=d/w[p]; x[c]-=d/w[c]; mx=max(mx,abs(d))
        if mx<1e-8: break
    return {i:float(np.exp(x[ix[i]])) for i in ids}
def cv(F,K,phi,need):
    """leave out a fifth of the published ages at a time; error of the left-out ages and of the left-out gaps to the fork above"""
    N=F.N; E=[(i,j) for i in K for j in range(len(K[i])) if len(K[i])>1]; f=np.random.default_rng(1).integers(0,5,len(E)); ea=[];eg=[]
    for k in range(5):
        so={e for e,q in zip(E,f) if q==k}; T={i:[e for j,e in enumerate(K[i]) if (i,j) not in so and e[4]>0] for i in K}
        D={i:(dict(age=F.wmed([e[1] for e in T[i]],[e[4] for e in T[i]]),w=sum(e[4] for e in T[i])) if T[i] else None) for i in T}; A=fit(N,D,T,phi,need,it=1500)
        for i,j in so:
            e=K[i][j]
            if i not in A or e[4]<=0: continue
            ea.append(abs(np.log(e[1]/A[i]))); p=N[i]['p']; q=[x[1] for x in K.get(p,[]) if x[0]==e[0]]
            if q and p in A: eg.append(abs(np.log(q[0]/e[1])-np.log(A[p]/A[i])))
    print(f'phi {phi} need {need}: age error mean {100*np.mean(ea):.2f}% median {100*np.median(ea):.2f}% | gap error mean {100*np.mean(eg):.2f}% median {100*np.median(eg):.2f}% (n {len(ea)}, {len(eg)})')
if __name__=='__main__':
    import finaldates as F; N=F.N; D0,F0=F.D,F.F; K={i:(D0[i]['src'] if D0[i] else []) for i in D0}; nm=lambda i:N[i]['n']
    if sys.argv[1:]==['cv']: cv(F,K,0,1); cv(F,K,PHI,NEED); sys.exit()
    F1=fit(N,D0,K); sq=lambda G:sum(N[i]['p'] in G and G[N[i]['p']]/G[i]<1.02 for i in G); out=lambda G:[f"{nm(i)} {G[i]:.0f} ({D0[i]['lo']:.0f}-{D0[i]['hi']:.0f})" for i in G if D0[i] and not D0[i]['lo']*.99<=G[i]<=D0[i]['hi']*1.01]
    print('forks within 2% of their parent:',sq(F0),'->',sq(F1),'| outside their published range:',len(out(F0)),'->',len(out(F1)),out(F1))
    pickle.dump((D0,F1),open(R+'work/dates.pkl','wb'))
