import sys,re,pickle,random,numpy as np,openpyxl
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import ages,tq,stree; from ages import N,attach
R='/tmp/claude-0/s/406107989777/scratchpad/'; G=R+'dl/gh/out/'
sys.setrecursionlimit(100000)
class NW:
    """newick -> par,age,tips; internal ids in preorder starting at ntip+1 (MCMCtree numbering)"""
    def __init__(s,txt,scale=1.0):
        toks=re.findall(r"\(|\)|,|;|:[^,();]+|[^,();:]+",txt); s.tips=[];s.par={};s.len={}; st=[];nt=sum(1 for i,t in enumerate(toks) if t not in '(),;' and t[0]!=':' and toks[i-1] in '(,'); nxt=nt+1; last=None
        for i,t in enumerate(toks):
            if t=='(':
                n=nxt;nxt+=1
                if st: s.par[n]=st[-1]
                st.append(n)
            elif t==')': last=st.pop()
            elif t==',' or t==';': pass
            elif t[0]==':': s.len[last]=float(re.sub(r'\[.*?\]','',t[1:]))*scale
            else:
                if toks[i-1] in '(,': s.tips.append(t.strip().strip("'")); last=len(s.tips); s.par[last]=st[-1]
        s.nt=nt; s.kids={}
        for c,p in s.par.items(): s.kids.setdefault(p,[]).append(c)
        s.age={}
    def ages(s):
        def h(n):
            if n<=s.nt: s.age[n]=0.0; return 0.0
            a=max(h(k)+s.len.get(k,0) for k in s.kids[n]); s.age[n]=a; return a
        h(s.nt+1); return s
def put(EST,t,T,labels,lo=None,hi=None,rng=random.Random(2)):
    at=[attach(l) if l else None for l in labels]; by={}
    for j,a in enumerate(at):
        if a and a[1] not in (131567,2759) : by.setdefault(a[0],[]).append(j+1)
    memo={}
    def tips(n):
        if n not in memo:
            r=list(by.get(n,[]))
            for k in N[n]['k']: r+=tips(k)
            memo[n]=r
        return memo[n]
    def up(x):
        o=[x]
        while x in T.par: x=T.par[x]; o.append(x)
        return o
    U={}; c=0
    for x in N:
        if x['sp']: continue
        A,B=(tips(k) for k in x['k'])
        if not A or not B: continue
        pa=[(rng.choice(A),rng.choice(B)) for _ in range(300)] if len(A)*len(B)>300 else [(a,b) for a in A for b in B]; v=[]
        for a,b in pa:
            for z in (a,b):
                if z not in U: U[z]=up(z)
            sa=set(U[a]); v.append(next(z for z in U[b] if z in sa))
        ag=np.array([T.age[m] for m in v]); med=float(np.median(ag)); j=int(np.argmin(abs(ag-med))); m=v[j]
        EST[x['id']].append(dict(t=t,age=med,agree=float(np.mean(abs(ag-med)<0.02*med+0.3)),na=len(A),nb=len(B),lo=lo.age[m] if lo else None,hi=hi.age[m] if hi else None)); c+=1
    print(t,'tips',T.nt,'mapped',sum(a is not None for a in at),'forks dated',c)
if __name__=='__main__':
    EST={x['id']:[] for x in N if not x['sp']}; rd=lambda f:open(G+f).read()
    cap=lambda s:(' '.join(s.split('_')[:2])).capitalize()
    M=NW(rd('mam_4705sp_mean.nwk'),100).ages(); L=NW(rd('mam_4705sp_ci025.nwk'),100).ages(); H=NW(rd('mam_4705sp_ci975.nwk'),100).ages(); assert M.tips==L.tips==H.tips
    put(EST,1001,M,[cap(t) for t in M.tips],L,H)
    S=NW(rd('squam.tre')).ages(); put(EST,1002,S,[' '.join(t.split('_')[:2]) for t in S.tips])
    txt=rd('luca.tree').split('\n',1)[1]; U=NW(re.sub(r"#\d+|'[^']*'|\[[^\]]*\]",'',txt)); print('luca',U.nt)
    wb=openpyxl.load_workbook(R+'dl/supp/PMC11383801/41559_2024_2461_MOESM9_ESM.xlsx',read_only=True,data_only=True)
    A={};LO={};HI={}
    for r in list(wb['Divtimes_ILN-allnodes'].iter_rows(values_only=True))[2:]:
        m=re.match(r't_n(\d+)',str(r[0]))
        if m: k=int(m[1]);A[k]=float(r[1]);LO[k]=float(r[2]);HI[k]=float(r[3])
    print('nodes',len(A),min(A),max(A),'expected',U.nt+1,2*U.nt-1)
    U.age=dict(A)|{i:0 for i in range(1,U.nt+1)}; lo=NW('(a,b);');hi=NW('(a,b);'); lo.age=LO; hi.age=HI
    # sanity: parents older than children
    print('order violations',sum(1 for c,p in U.par.items() if U.age[c]>U.age[p]))
    lab=[re.sub(r'_1$','',t).replace('_',' ') if t.endswith('_1') else None for t in U.tips]
    put(EST,1003,U,[' '.join(l.split()[:2]) if l else None for l in lab],lo,hi)
    pickle.dump(EST,open(R+'work/est_extra.pkl','wb'))
    for x in N:
        if x['sp']: continue
        e=[z for z in EST[x['id']] if z['t']==1003]
        if e: print(x['n'][:28],f"{e[0]['age']:.0f}[{e[0]['lo']:.0f}-{e[0]['hi']:.0f}]a{e[0]['agree']:.1f}",end='; ')
    print()
