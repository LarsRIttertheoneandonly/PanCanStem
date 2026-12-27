"""does a named fork stand for the whole living group? compare, inside each published time tree, the age of the fork between my species
with the age of the last common ancestor of ALL members of that NCBI taxon in the same tree"""
import sys,pickle,re,json,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import ages as G,tq,dates; from ct import C
N=G.N; E=pickle.load(open(R+'work/est.pkl','rb')); D,F=pickle.load(open(R+'work/dates.pkl','rb'))
part,parts=int(sys.argv[1]),int(sys.argv[2]); want={}
for x in N:
    if x['sp'] or not E.get(x['id']): continue
    t=tq.tid(x['n'].split(' + ')[0]) if ' + ' not in x['n'] else None
    if t: want[x['id']]=t
use={}
for i in want:
    for e in E[i]:
        if dates.wt(e['t'])>=.8 and e['agree']>=.6 and not(e['t'] in dates.DUP): use.setdefault(e['t'],[]).append((i,e['age']))
out=[]
for q,t in enumerate(sorted(use)):
    if q%parts!=part: continue
    c=C(t); at=[G.attach(x) for x in c.tips]; ln=[set(tq.lin(a[3])) if a else None for a in at]; known=np.array([a is not None for a in at])
    # subtree tip counts by node through an euler order
    post=c.order[::-1]; tot={}
    for x in post: tot[x]=int(known[x-1]) if x<=c.n else sum(tot[k] for k in c.kids[x])
    for i,a in use[t]:
        s=[bool(l) and want[i] in l for l in ln]; ns=sum(s)
        if ns<2: continue
        cnt={}
        for x in post: cnt[x]=int(s[x-1]) if x<=c.n else sum(cnt[k] for k in c.kids[x])
        best=[(c.age[x],cnt[x]/ns,cnt[x]/max(1,tot[x])) for x in post if x>c.n and cnt[x]>=.95*ns and cnt[x]>=.9*tot[x]]
        if best: b=max(best); out.append((i,t,a,b[0],ns,b[1],b[2]))
json.dump(out,open(R+f'work/crown_{part}.json','w'))
