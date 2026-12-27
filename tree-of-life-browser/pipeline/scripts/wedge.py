"""compare nested-wedge layouts: share of a fork's wedge given to each child ~ size**p"""
import sys,json,math,numpy as np; R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import layout as Y
N=Y.N; n0=Y.n; CH0=Y.CH; PA0=Y.PA; LAST=[0]*n0
for i in range(n0-1,-1,-1): LAST[i]=LAST[CH0[i][-1]] if CH0[i] else i
L0=np.maximum(np.array([0.]+json.load(open(R+'work/bl_final.json'))['nuc']),2e-5); W=lambda v:(v+math.pi)%(2*math.pi)-math.pi
def setup(c):
    m=LAST[c]-c+1; L=L0[c:c+m].copy(); L[0]=0; CH=[[k-c for k in CH0[i]] for i in range(c,c+m)]; PA=[-1]+[PA0[i]-c for i in range(c+1,c+m)]; Y.n,Y.CH,Y.PA=m,CH,PA; T=[i for i in range(m) if not CH[i]]; M=np.zeros((len(T),m))
    for q,t in enumerate(T):
        k=t
        while k>0: M[q,k]=1; k=PA[k]
    return m,L,CH,PA,T,M
def wedge(m,L,CH,PA,p,mode,cap=.5):
    tips=np.zeros(m); S=np.zeros(m); 
    for i in range(m-1,-1,-1): tips[i]=1 if not CH[i] else sum(tips[k] for k in CH[i]); S[i]=L[i]+sum(S[k] for k in CH[i])
    w=tips if mode=='tips' else S if mode=='len' else tips*S
    lo=np.zeros(m); hi=np.zeros(m); hi[0]=2*math.pi; h=np.zeros(m)
    for i in range(m):
        if not CH[i]: continue
        a,b=CH[i]; x=w[a]**p; y=w[b]**p; s=x/(x+y); mid=lo[i]+(hi[i]-lo[i])*s; lo[a],hi[a],lo[b],hi[b]=lo[i],mid,mid,hi[i]
        for k in (a,b): h[k]=(lo[k]+hi[k])/2
    return h
def score(L,CH,PA,T,M,h,beta):
    P,E=Y.curve2(L,h,beta); bad=len(Y.crossings(P)) if len(L)>5 else 0; dep=M@L; Dm=dep[:,None]+dep[None]-2*(M*L)@M.T; d=np.hypot(*(E[T][:,None]-E[T][None]).transpose(2,0,1)); u=np.triu_indices(len(T),1); rad=np.hypot(E[T,0],E[T,1]); return bad,np.corrcoef(d[u],Dm[u])[0,1],(d[u]/Dm[u]).mean(),(rad/dep).mean(),(rad/dep).min()
if __name__=='__main__':
    for c in (312,469,594,251,377,54,0):
        m,L,CH,PA,T,M=setup(c); print(N[c]['n'],len(T))
        for mode,p in (('tips',1),('tips',.75),('tips',.5),('len',.75),('len',.5),('both',.4)):
            h=wedge(m,L,CH,PA,p,mode); o=[]
            for b in (0,.9):
                beta=np.full(m,b)
                for k in CH[0]: beta[k]=0
                s=score(L,CH,PA,T,M,h,beta); o.append('x%d r%.3f pair%.2f rad%.2f(min %.2f)'%s)
            print('  ',mode,p,' | '.join(o))
