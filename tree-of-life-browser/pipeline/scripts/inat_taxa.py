import gzip,sys,collections
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); from stree import load
R='/tmp/claude-0/s/406107989777/scratchpad/'
sp=[t['n'] for t in load() if t['sp']]; want=set(sp); got=collections.defaultdict(list)
with gzip.open(R+'dl/inat/taxa.csv.gz','rt') as f:
    next(f)
    for l in f:
        p=l.rstrip('\n').split('\t')
        if p[4] in want: got[p[4]].append((p[0],p[3],p[5]))
miss=[s for s in sp if not any(a=='true' for _,_,a in got[s])]
print(len(sp),'found active',len(sp)-len(miss)); print('missing:',[(m,got[m][:2]) for m in miss])
