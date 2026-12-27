"""final branch lengths: nuclear tree (311 species) + six species placed with chloroplast/mitochondrial lengths rescaled to the nuclear scale"""
import sys,re,json,pickle,os,numpy as np; R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree
sys.setrecursionlimit(9000); N=stree.load(); n=len(N); SPI=[x['id'] for x in N if x['sp']]; PA=[x['p'] for x in N]
W=R+'work/ml2/'
def parse(f):
    tok=re.findall(r"[(),;]|:[^(),;]+|[^(),:;]+",open(f).read().strip()); pos=0; M={}; allv=set()
    def node():
        nonlocal pos; ch=[]; nm=''; L=0.
        if tok[pos]=='(':
            pos+=1
            while True:
                ch.append(node())
                if tok[pos]==',': pos+=1; continue
                pos+=1; break
        if tok[pos] not in '(),;' and tok[pos][0]!=':': nm=tok[pos]; pos+=1
        if tok[pos][0]==':': L=float(tok[pos][1:]); pos+=1
        s=frozenset([int(nm[1:])]) if not ch else frozenset().union(*ch); allv.update(s); M[s]=L; return s
    node(); A=frozenset(allv); M.update({A-s:l for s,l in list(M.items())}); return A,M
LS=[None]*n
def ls(i): LS[i]=frozenset([SPI.index(i)]) if N[i]['sp'] else frozenset().union(*[ls(k) for k in N[i]['k']]); return LS[i]
ls(0)
def on_full(tree):   # reduced-tree length per full-tree node: (length, chain id) ; None when no data
    A,M=tree; out={}
    for i in range(1,n):
        r=LS[i]&A
        if r and r!=A: out[i]=(M[r],r)
    return A,out
def anc(i):
    a=[]
    while i is not None: a.append(i); i=PA[i]
    return a
def merge(nucf,orgs,ages):
    A,nuc=on_full(parse(nucf)); L=np.full(n,np.nan); chain={}
    for i,(l,r) in nuc.items(): chain.setdefault(min(r,A-r,key=lambda s:(len(s),sorted(s))),[]).append(i)
    rootpair=set(N[0]['k']); O=[on_full(parse(f)) for f in orgs]
    olen=lambda i:next((o[i][0] for a,o in O if i in o and sum(1 for k in o if o[k][1]==o[i][1])==1),None)
    for key,c in chain.items():
        l=nuc[c[0]][0]
        if len(c)==1: L[c[0]]=l; continue
        if set(c)==rootpair:   # position of the root on its branch: equal average rate on both sides
            t=[ages[0]-ages[i] for i in c]
            for i,x in zip(c,t): L[i]=l*x/sum(t)
            continue
        w=[olen(i) for i in c]; w=[1. if x is None else max(x,1e-6) for x in w]
        for i,x in zip(c,w): L[i]=l*x/sum(w)
    info=[]
    for i in range(1,n):
        if np.isnan(L[i]):
            org=next((a,o) for a,o in O if i in o); a,o=org; p=PA[i]
            while len([t for t in LS[p] if t in A and t in a])<4: p=PA[p]
            def path(t,X): return sum(X(k) for k in anc(SPI[t])[:anc(SPI[t]).index(p)])
            T=[t for t in LS[p] if t in A and t in a]; on=lambda k:o[k][0]/max(1,sum(1 for q in o if o[q][1]==o[k][1])); rho=np.mean([path(t,lambda k:L[k]) for t in T])/np.mean([path(t,on) for t in T]); L[i]=o[i][0]*rho; info.append((N[i]['n'],round(float(L[i]),3),'ratio',round(float(rho),2),'from',N[p]['n'],len(T)))
    return L,info
if __name__=='__main__':
    D,F=pickle.load(open(R+'work/dates.pkl','rb')); f=lambda x:W+x+'.raxml.bestTree'; out={}
    for k in ('nuc','half0','half1'):
        if not os.path.exists(f(k)): print('waiting for',k); continue
        L,info=merge(f(k),[f('plastid'),f('mito')],F); out[k]=[float(x) for x in L[1:]]
        if k=='nuc': [print(x) for x in info]
    json.dump(out,open(R+'work/bl_final.json','w'))
    if len(out)==3:
        a,b,c=[np.array(out[k]) for k in ('nuc','half0','half1')]; m=a>1e-4; print('halves: correlation of log lengths',round(float(np.corrcoef(np.log(b[m]+1e-5),np.log(c[m]+1e-5))[0,1]),3),'median |difference|/mean',round(float(np.median(np.abs(b[m]-c[m])/(b[m]+c[m])*2)),3))
