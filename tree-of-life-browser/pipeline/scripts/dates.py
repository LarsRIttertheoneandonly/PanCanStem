import pickle,sys,numpy as np
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); import stree
R='/tmp/claude-0/s/406107989777/scratchpad/'
HIGH=[278,265,179,74,267,263,235,103,118,306,264,20,269,274,249,247,262,257,66,165,79,36,114,160,96,148,291,158,254,210,149,258,82,270,271,251,250,28,40,10,255,222,280,177,217,107,135,298,18,139,166,174,104,27,106]
MED=[277,303,85,142,136,42,169,187,100,47,121,300,205,208,141,70,80,102,162,90,279,199]
LOW=[147,23,22,178,81,206,209,113,126,84]
DUP={155:93,178:91}
def wt(t): return 3 if t in HIGH else 1.5 if t in MED else 0.25 if t in LOW else 0.8
N=stree.load(); E=pickle.load(open(R+'work/est.pkl','rb'))
def wmed(v,w):
    o=np.argsort(v); v=np.array(v,float)[o]; w=np.array(w,float)[o]; c=np.cumsum(w)-w/2; return float(np.interp(w.sum()/2,c,v))
def wq(v,w,q):
    o=np.argsort(v); v=np.array(v,float)[o]; w=np.array(w,float)[o]; c=(np.cumsum(w)-w/2)/w.sum(); return float(np.interp(q,c,v))
def est(i):
    L=[e for e in E[i] if e['agree']>=0.6 and e['age']>0 and not (e['t'] in DUP and any(x['t']==DUP[e['t']] for x in E[i]))]
    if not L: return None
    w=[wt(e['t'])*(0.5+0.5*e['agree'])*min(1,(e['na']*e['nb'])**.25/1.5+.4) for e in L]; v=[e['age'] for e in L]
    top=[e for e in L if e['t'] in HIGH]
    return dict(age=wmed(v,w),lo=wq(v,w,.1),hi=wq(v,w,.9),n=len(L),nh=len(top),L=sorted([(e['t'],round(e['age'],1),wt(e['t'])) for e in L],key=lambda x:-x[2]),w=sum(w))
if __name__=='__main__':
    A={x['id']:est(x['id']) for x in N if not x['sp']}
    nm={x['id']:x['n'] for x in N}; par={x['id']:x['p'] for x in N}
    print('dated',sum(a is not None for a in A.values()),'with high-weight',sum(1 for a in A.values() if a and a['nh']),)
    bad=[]
    for x in N:
        i=x['id']
        if x['sp']: continue
        a=A[i]; p=par[i]
        while p not in (None,-1) and A.get(p) is None: p=par[p]
        why=[]
        if a is None: why.append('NONE')
        else:
            if not a['nh']: why.append('nohigh')
            if a['hi']>1.6*a['lo']: why.append('spread')
            if p not in (None,-1) and A[p] and a['age']>A[p]['age']: why.append(f"older than {nm[p]}({A[p]['age']:.0f})")
        if why: bad.append((x['n'],why,a))
    print(len(bad))
    for n,w,a in bad: print(n[:30],'|',','.join(w),'|',(f"{a['age']:.0f} [{a['lo']:.0f}-{a['hi']:.0f}] "+' '.join(f"{t}:{v:.0f}" for t,v,_ in a['L'][:6])) if a else '')
