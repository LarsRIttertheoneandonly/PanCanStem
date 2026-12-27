"""choose one protein per species x gene from the diamond hits, then write per-gene fasta"""
import json,collections,re,os,sys,glob
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); import stree
R='/tmp/claude-0/s/406107989777/scratchpad/'
P=json.load(open(R+'work/picked.json')); N=stree.load(); sp=[x['n'] for x in N if x['sp']]
tx={}
for s in sp: tx[str(P[s]['taxid'])]=s
best=collections.defaultdict(dict); nh=0
for f in ('hits_rs.tsv','hits_nr.tsv'):
    if not os.path.exists(R+'work/'+f): continue
    for l in open(R+'work/'+f):
        q,t,pid,ln,ql,sl,bs=l.split('\t'); g=t.split('~')[0]; a=q.split('|'); s=tx.get(a[0])
        if s is None: continue
        nh+=1; bs=float(bs); cov=float(ln)/float(sl); sc=bs*(1 if cov>.6 else .8)
        L=best[g].setdefault(s,[]); L.append((sc,bs,float(pid),int(ln),int(ql),int(sl),a[1]))
print('hits used',nh,'genes',len(best),'species',len({s for g in best.values() for s in g}))
if __name__=='__main__':
    occ=collections.Counter(); 
    for g,d in best.items():
        for s in d: d[s].sort(reverse=True); occ[s]+=1
    euk=[s for s in sp if occ[s]>0]; low=sorted((occ[s],s) for s in sp if occ[s]<200)
    print('species with <200 genes:',[(b,a) for a,b in low])
    print('gene occupancy quantiles',sorted(len(d) for d in best.values())[::32])
    json.dump({g:{s:[x[6] for x in L[:3]]+[L[0][1],L[0][2]] for s,L in d.items()} for g,d in best.items()},open(R+'work/orth.json','w'))
