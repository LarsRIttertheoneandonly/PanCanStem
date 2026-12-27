"""one full-circle layout per fork -> work/sublayouts.json
The group's own fork sits in the centre; branch lengths are exact; only the angles are free. Each fork divides its wedge between its two children, so
branches cannot cross. The divisions are then tuned so that straight distances on the map (tip to tip, and fork to tip) come close to the genetic ones."""
import sys,json,math,numpy as np,time; from multiprocessing import Pool
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import layout as Y; from wedge import setup,N,CH0,LAST,n0
W=lambda v:(v+math.pi)%(2*math.pi)-math.pi
_u=(np.arange(200)+.5)/200; _s=np.clip(_u/.45,0,1); _s=1-_s*_s*(3-2*_s)
def chordang(x): return math.atan2(float(np.sin(x*_s).mean()),float(np.cos(x*_s).mean()))
def solve(c,p=.7,sweeps=5,lam=.5,floor=.3):
    t0=time.time(); m,L,CH,PA,T,M=setup(c); nT=len(T); dep=M@L; Dm=dep[:,None]+dep[None]-2*(M*L)@M.T; ne=M.sum(0); ne[0]=1; ed=M@(L/np.maximum(ne,1)); ed=(ed/ed.sum())**.8; ed/=ed.sum(); PW=ed[:,None]*ed[None]; sD=(PW*Dm**2).sum(); sd=(ed*dep**2).sum()   # species count by evolutionary distinctiveness, so dense sampling does not dominate
    tips=np.zeros(m); size=np.zeros(m); 
    for i in range(m-1,-1,-1): tips[i]=1 if not CH[i] else sum(tips[k] for k in CH[i])
    for q,x in enumerate(T): size[x]=ed[q]*nT
    for i in range(m-1,-1,-1): 
        if CH[i]: size[i]=sum(size[k] for k in CH[i])
    mix=np.sqrt(tips*size); s=np.array([0. if not CH[i] else mix[CH[i][0]]**p/(mix[CH[i][0]]**p+mix[CH[i][1]]**p) for i in range(m)]); forks=[i for i in range(m) if CH[i]]; gap=2*math.pi/nT*floor
    def angles(s):
        lo=np.zeros(m); hi=np.zeros(m); hi[0]=2*math.pi
        for i in forks: a,b=CH[i]; q=lo[i]+(hi[i]-lo[i])*s[i]; lo[a],hi[a],lo[b],hi[b]=lo[i],q,q,hi[i]
        return (lo+hi)/2,(hi-lo)
    def J(h):
        X=M@np.stack([L*np.cos(h),L*np.sin(h)],1); G=X@X.T; g=np.diag(G); d=np.sqrt(np.maximum(g[:,None]+g[None]-2*G,0)); return (PW*(Dm-d)**2).sum()/sD+lam*(ed*(dep-np.sqrt(np.maximum(g,0)))**2).sum()/sd
    h,w=angles(s); best=J(h); j0=best; st=.25
    if nT>2:
        for sw in range(sweeps):
            for i in forks:
                if i==0 and nT<4 or tips[i]<3 and False: continue
                for sg in (1,-1):
                    o=s[i]; x=o/(1-o)*math.exp(sg*st); s[i]=x/(1+x); h2,w2=angles(s); a,b=CH[i]
                    if min(w2[a]/tips[a],w2[b]/tips[b])<gap: s[i]=o; continue
                    j=J(h2)
                    if j<best-1e-9: best=j; h=h2; break
                    s[i]=o
            st*=.75
    chord=h.copy(); beta=np.full(m,.9); beta[0]=0
    for k in CH[0]: beta[k]=0
    def bend(beta):                                           # keep every branch's overall direction, add a smooth start
        h=chord.copy()
        for i in range(1,m):
            q=PA[i]
            if q>0:
                d=W(chord[i]-h[q]); x=d
                for _ in range(5): x=d+chordang(x*beta[i])
                h[i]=h[q]+x
        return h
    Y.n,Y.CH,Y.PA=m,CH,PA; bad=set()
    for q in range(70):
        h=bend(beta); P,E=Y.curve2(L,h,beta); bad=Y.crossings(P) if m>5 else set()
        if not bad: break
        for a,b in bad:
            for i in (a,b):
                beta[i]*=.6; k=PA[i]; f=.86
                for _ in range(2):
                    if k<=0: break
                    beta[k]*=f; f=f**.5; k=PA[k]
    hu=np.zeros(m); prev=None                                  # unwrap, so the fan can open and close smoothly
    for t in T: hu[t]=h[t] if prev is None else prev+W(h[t]-prev); prev=hu[t]
    mean=np.zeros(m)
    for i in range(m-1,-1,-1):
        if not CH[i]: mean[i]=hu[i]
        else: mean[i]=sum(mean[k]*tips[k] for k in CH[i])/tips[i]; hu[i]=mean[i]+W(h[i]-mean[i])
    hu-=mean[0]; rad=np.hypot(E[T,0],E[T,1]); r=pr=None
    if nT>=3:
        d=np.hypot(*(E[T][:,None]-E[T][None]).transpose(2,0,1)); u=np.triu_indices(nT,1); pr=float((d[u]/Dm[u]).mean()); r=float(np.corrcoef(d[u],Dm[u])[0,1]) if nT>=5 else None
    return c,dict(h=[round(float(v),4) for v in hu[1:]],b=[round(float(v),3) for v in beta[1:]],rho=float(rad.max()),r=r,bad=len(bad),it=q,curv=round(float(beta[1:].mean()),2),straight=float((rad/dep).mean()),smin=float((rad/dep).min()),pair=pr,j0=round(j0,3),j=round(best,3),t=round(time.time()-t0,1))
if __name__=='__main__':
    F=sorted([i for i in range(n0) if CH0[i]],key=lambda i:-(LAST[i]-i)); quick=len(sys.argv)>1
    if quick: F=[int(a) for a in sys.argv[1:]]
    t=time.time(); D={}
    with Pool(4) as p:
        for c,o in p.imap_unordered(solve,F): D[c]=o
    if quick:
        for c in F: o=D[c]; print(N[c]['n'],{k:(round(v,3) if isinstance(v,float) else v) for k,v in o.items() if k not in 'hb'})
        sys.exit()
    json.dump({str(k):D[k] for k in sorted(D)},open(R+'work/sublayouts.json','w'))
    rs=[o['r'] for o in D.values() if o['r'] is not None]; print('forks',len(D),'time',round(time.time()-t),'s; crossings',sum(o['bad'] for o in D.values()),{N[c]['n']:o['bad'] for c,o in D.items() if o['bad']}); print('map vs genetic distance r: median',round(float(np.median(rs)),3),'min',round(min(rs),3),'5%',round(float(np.percentile(rs,5)),3)); print('straight/path fork-to-tip: mean',round(float(np.mean([o['straight'] for o in D.values()])),3),'min',round(min(o['smin'] for o in D.values()),3)); print('stored branches',sum(len(o['h']) for o in D.values()),'heading range',min(min(o['h']) for o in D.values()),max(max(o['h']) for o in D.values())); print('slowest',sorted(((o['t'],N[c]['n']) for c,o in D.items()),reverse=True)[:4])
