import sys,re,json,pickle,numpy as np,random; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import tq,stree,chron
from ct import C
R='/tmp/claude-0/s/406107989777/scratchpad/'
random.seed(1)
N=stree.load(); P=json.load(open(R+'work/picked.json'))
SP=[x['id'] for x in N if x['sp']]; bit={s:1<<i for i,s in enumerate(SP)}
mask={}
def mk(i):
    x=N[i]; mask[i]=bit[i] if x['sp'] else 0
    for k in x['k']: mask[i]|=mk(k)
    return mask[i]
mk(0)
anc={}  # taxid -> mask of my species below it
for s in SP:
    for t in tq.lin(P[N[s]['n']]['taxid'])+tq.lin(P[N[s]['n']]['sp']): anc[t]=anc.get(t,0)|bit[s]
def mrca(m):
    i=0
    while True:
        for k in N[i]['k']:
            if m&mask[k]==m: i=k; break
        else: return i
clean=lambda s: re.sub(r'\s+',' ',re.sub(r'\(.*?\)|\*tip.*?-_|_',lambda m:' ' if m.group(0)=='_' else ' ',s)).strip()
cache={}
def attach(lbl):
    if lbl in cache: return cache[lbl]
    r=None
    if not lbl.startswith('*tip') or 'Original_label_-_' in lbl:
        s=lbl.split('Original_label_-_')[-1]; w=clean(s).replace('_',' ').split(); c=[]
        if len(w)>1: c.append(' '.join(w[:2]))
        if w: c.append(w[0])
        for q in c:
            t=tq.tid(q)
            if t is None: continue
            for a in tq.lin(t):
                if a in anc: r=(mrca(anc[a]),a,' ' in q,t); break
            if r: break
    cache[lbl]=r; return r
if __name__=='__main__':
    trees=chron.load(); DROP={}; EST={x['id']:[] for x in N if not x['sp']}
    for i in range(len(trees)):
        if 'test_DS' in trees[i][0]: continue
        try: c=C(i)
        except Exception as e: print('skip',i,e); continue
        by={}
        at=[attach(t) for t in c.tips]
        # scope: deepest NCBI taxon holding >=97% of this tree's full-species matches; genus-only matches must lie inside it
        full=[a for a in at if a and a[2]]; cnt={}
        for a in full:
            for t in tq.lin(a[3]): cnt[t]=cnt.get(t,0)+1
        scope=None
        if len(full)>=5:
            ok=[t for t,n in cnt.items() if n>=0.97*len(full)]; scope=max(ok,key=lambda t:len(tq.lin(t))) if ok else None
        drop=0
        for j,a in enumerate(at):
            if a and scope and not a[2] and scope not in tq.lin(a[3]): drop+=1; continue
            if a and a[1]!=131567 and a[1]!=2759: by.setdefault(a[0],[]).append(j+1)
        if drop: DROP[i]=(drop,len(at),tq.name(scope))
        # gather per clade tip lists
        memo={}
        def tips(n):
            if n in memo: return memo[n]
            r=list(by.get(n,[]))
            for k in N[n]['k']: r+=tips(k)
            memo[n]=r; return r
        def up(x):
            o=[]
            while True:
                o.append(x)
                if x not in c.par: return o
                x=c.par[x]
        ups={}
        for x in N:
            if x['sp']: continue
            A,B=(tips(k) for k in x['k'])
            if not A or not B: continue
            pa=[(random.choice(A),random.choice(B)) for _ in range(300)] if len(A)*len(B)>300 else [(a,b) for a in A for b in B]
            v=[]
            for a,b in pa:
                if a not in ups: ups[a]=up(a)
                if b not in ups: ups[b]=up(b)
                sa=set(ups[a]); m=next(z for z in ups[b] if z in sa); v.append(c.age[m])
            med=float(np.median(v)); agree=float(np.mean(np.abs(np.array(v)-med)<0.02*med+0.3))
            EST[x['id']].append(dict(t=i,age=med,agree=agree,na=len(A),nb=len(B)))
    pickle.dump(EST,open(R+'work/est.pkl','wb'))
    print('dropped out-of-scope genus matches:',list(DROP.items())[:14],len(DROP))
    miss=[N[i]['n'] for i,e in EST.items() if not e]; print('forks with >=1 published estimate:',sum(1 for e in EST.values() if e),'of',len(EST)); print('missing:',miss)
