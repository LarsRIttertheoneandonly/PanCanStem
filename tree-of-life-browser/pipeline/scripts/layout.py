"""plane layout: unrooted tree with exact branch lengths, equal-daylight spreading, then smooth curves of exact arc length"""
import sys,json,math,pickle,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree
N=stree.load(); n=len(N); CH=[x['k'] for x in N]; PA=[(-1 if x['p'] is None else x['p']) for x in N]; TIP=[x['id'] for x in N if x['sp']]
sub=[None]*n
def _s(i):
    a=[i]
    for k in CH[i]: a+=_s(k)
    sub[i]=np.array(a); return a
sys.setrecursionlimit(5000); _s(0); nl=[sum(N[j]['sp'] for j in s) for s in sub]
def straight(L,sweeps=30,power=1.0):
    ang=np.zeros(n); X=np.zeros((n,2))
    w=[float(v)**power for v in nl]
    for i in range(n-1,-1,-1):
        if CH[i]: w[i]=sum(w[k] for k in CH[i])
    def ea(i,a0,a1):
        s=a0; tot=sum(w[k] for k in CH[i])
        for k in CH[i]:
            d=(a1-a0)*w[k]/tot; ang[k]=s+d/2; X[k]=X[i]+L[k]*np.array([math.cos(ang[k]),math.sin(ang[k])]); ea(k,s,s+d); s+=d
    a,b=CH[0]; ea(0,0,2*math.pi)
    alln=np.arange(n)
    def wrap(v): return (v+math.pi)%(2*math.pi)-math.pi
    for sw in range(sweeps):
        mv=0
        for v in range(1,n):
            if not CH[v]: continue
            S=[sub[k] for k in CH[v]]; m=np.ones(n,bool); m[sub[v]]=False; S.append(alln[m]); dirs=[math.atan2(*(X[k]-X[v])[::-1]) for k in CH[v]]+[math.atan2(*(X[PA[v]]-X[v])[::-1])]
            E=[]
            for s,d in zip(S,dirs):
                r=X[s]-X[v]; q=np.hypot(r[:,0],r[:,1])>1e-9; t=wrap(np.arctan2(r[q,1],r[q,0])-d); E.append((t.min(),t.max()))
            tot=sum(h-l for l,h in E); day=2*math.pi-tot
            if day<=0: continue
            g=day/3; od=sorted(range(2),key=lambda j:(dirs[j]-dirs[2])%(2*math.pi)); cur=dirs[2]+E[2][1]+g
            for j in od:
                nd=cur-E[j][0]; rot=wrap(nd-dirs[j])*.6; c,sn=math.cos(rot),math.sin(rot); s=S[j]; r=X[s]-X[v]; X[s]=X[v]+np.stack([r[:,0]*c-r[:,1]*sn,r[:,0]*sn+r[:,1]*c],1); mv=max(mv,abs(rot)); cur=nd+E[j][1]+g
        if mv<.01: break
    for i in range(1,n): d=X[i]-X[PA[i]]; ang[i]=math.atan2(d[1],d[0]) if np.hypot(*d)>1e-12 else ang[PA[i]]
    return ang,X
def curve(L,ang,turn=.5,K=16):
    """heading eases from the parent's direction to the branch's own direction over the first part of the branch"""
    P=np.zeros((n,K+1,2)); H=np.zeros(n); E=np.zeros((n,2)); u=(np.arange(K*8)+.5)/(K*8)
    def go(i):
        for k in CH[i]:
            d=(ang[k]-H[i]+math.pi)%(2*math.pi)-math.pi if i else 0; h0=H[i] if i else ang[k]; s=np.clip(u/turn,0,1); s=s*s*(3-2*s); h=h0+d*s; st=np.stack([np.cos(h),np.sin(h)],1)*L[k]/len(u); c=np.vstack([[0,0],np.cumsum(st,0)]); P[k]=E[i]+c[::8]; E[k]=P[k][-1]; H[k]=ang[k]; go(k)
    go(0); return P,E
def crossings(P):
    A=[];B=[];I=[]
    for i in range(1,n): A.append(P[i][:-1]); B.append(P[i][1:]); I+= [i]*(len(P[i])-1)
    A=np.vstack(A);B=np.vstack(B);I=np.array(I); c=0; bad=set(); lo=np.minimum(A,B);hi=np.maximum(A,B)
    od=np.argsort(lo[:,0]); 
    for q in range(len(od)):
        a=od[q]; j=q+1; e=np.searchsorted(lo[od,0],hi[a,0],'right'); b=od[q+1:e]
        if not len(b): continue
        b=b[(lo[b,1]<=hi[a,1])&(hi[b,1]>=lo[a,1])&(I[b]!=I[a])]
        if not len(b): continue
        p=A[a];r=B[a]-p;q0=A[b];s=B[b]-q0;d=r[0]*s[:,1]-r[1]*s[:,0]; w=q0-p
        with np.errstate(all='ignore'): t=(w[:,0]*s[:,1]-w[:,1]*s[:,0])/d; v=(w[:,0]*r[1]-w[:,1]*r[0])/d
        for x in b[(t>1e-3)&(t<1-1e-3)&(v>1e-3)&(v<1-1e-3)]: bad.add((int(min(I[a],I[x])),int(max(I[a],I[x]))))
    return bad
def patr(L):
    dep=np.zeros(n)
    for i in range(1,n): dep[i]=dep[PA[i]]+L[i]
    return dep
if __name__=='__main__':
    bl=json.load(open(R+'work/'+(sys.argv[1] if len(sys.argv)>1 else 'bl_prov.json'))); L=np.zeros(n)
    for k,v in bl.items(): L[int(k)]=max(v,1e-5)
    ang,X=straight(L); T=np.array(TIP); dep=patr(L); anc=[]
    for t in TIP:
        a=[];k=t
        while k!=-1: a.append(k); k=PA[k]
        anc.append(a)
    D=np.zeros((len(T),)*2)
    for a in range(len(T)):
        s=set(anc[a])
        for b in range(a): m=next(k for k in anc[b] if k in s); D[a,b]=D[b,a]=dep[T[a]]+dep[T[b]]-2*dep[m]
    u=np.triu_indices(len(T),1)
    for turn in (.3,.45,.6,.8):
        P,E=curve(L,ang,turn); e=np.hypot(*(E[T][:,None]-E[T][None]).transpose(2,0,1)); print('turn',turn,'crossing pairs',len(crossings(P)),'map-vs-genetic distance r',round(float(np.corrcoef(e[u],D[u])[0,1]),3))
    pickle.dump((L,ang,X),open(R+'work/layout.pkl','wb'))
def curve2(L,ang,beta,turn=.45,K=16):
    """beta 1 = leaves the fork in the parent's direction and bends smoothly; 0 = straight; arc length is exact either way"""
    P=np.zeros((n,K+1,2)); H=np.zeros(n); E=np.zeros((n,2)); u=(np.arange(K*8)+.5)/(K*8); s=np.clip(u/turn,0,1); s=s*s*(3-2*s); st0=[(0,1)]
    order=[0]
    for i in order: order+=CH[i]
    for k in order[1:]:
        p=PA[k]; d=(ang[k]-ang[p]+math.pi)%(2*math.pi)-math.pi if p else 0; h=ang[k]-d*beta[k]*(1-s); st=np.stack([np.cos(h),np.sin(h)],1)*L[k]/len(u); c=np.vstack([[0,0],np.cumsum(st,0)]); P[k]=E[p]+c[::8]; E[k]=P[k][-1]
    return P,E
def untangle(L,ang,verbose=True):
    beta=np.ones(n)*.85; best=None
    for it in range(140):
        P,E=curve2(L,ang,beta); bad=crossings(P)
        if verbose and it%20==0: print(' step',it,'crossings',len(bad),'mean curvature',round(float(beta[1:].mean()),2))
        if best is None or len(bad)<best[0]: best=(len(bad),beta.copy(),P,E,bad)
        if not bad: break
        for a,b in bad:
            for i in (a,b):
                beta[i]*=.6; k=PA[i]; q=.85
                for _ in range(3):
                    if k<=0: break
                    beta[k]*=q; q=q**.5; k=PA[k]
    return best
def fix_straight(L,ang,X,step=.025,mx=200):
    Z=np.zeros(n)
    for it in range(mx):
        P,E=curve2(L,ang,Z,K=2) if False else curve2(L,ang,Z); bad=crossings(P)
        if not bad: return ang,X,it
        for a,b in bad:
            A=[];k=a
            while k!=-1: A.append(k); k=PA[k]
            k=b; pb=b
            while k not in A: pb=k; k=PA[k]
            m=k; pa=A[A.index(m)-1] if A.index(m)>0 else a
            if pa==pb or m==a or m==b: continue
            d=(ang[pa]-ang[pb]+math.pi)%(2*math.pi)-math.pi; sg=1 if d>0 else -1
            for c,q in ((pa,sg),(pb,-sg)): ang[sub[c]]+=q*step*(.6 if nl[c]>nl[pa]+nl[pb]-nl[c] else 1.2)
    return ang,X,-1
def full(L):
    ang,X=straight(L); ang,X,it=fix_straight(L,ang.copy(),X); beta=np.ones(n)*.9; hist=[]
    for q in range(60):
        P,E=curve2(L,ang,beta); bad=crossings(P); hist.append(len(bad))
        if not bad: break
        for a,b in bad:
            for i in (a,b):
                beta[i]*=.62; k=PA[i]; f=.88
                for _ in range(2):
                    if k<=0: break
                    beta[k]*=f; f=f**.5; k=PA[k]
    return ang,beta,P,E,it,hist
