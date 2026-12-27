"""smallest NCBI taxon that holds all sampled species of a fork, next to the name used in the tree"""
import sys,json,pickle
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree,tq
N=stree.load(); P=json.load(open(R+'work/picked.json')); D,F=pickle.load(open(R+'work/dates.pkl','rb'))
def sp(i): return [i] if N[i]['sp'] else [s for k in N[i]['k'] for s in sp(k)]
L={i:tq.lin(P[N[i]['n']]['taxid']) for i in range(len(N)) if N[i]['sp']}
def lca(i):
    S=sp(i); c=set(L[S[0]]); [c.intersection_update(L[s]) for s in S[1:]]; return max(c,key=lambda t:len(tq.lin(t))) if c else 1
if __name__=='__main__':
    same=0
    for x in N:
        if x['sp']: continue
        t=lca(x['id']); n=tq.name(t)
        if n==x['n']: same+=1; continue
        k=[ [N[s]['n'].split()[0] for s in sp(c)] for c in x['k']]; f=lambda v:' '.join(v[:3])+(f' +{len(v)-3}' if len(v)>3 else '')
        print(f"{x['n']} -> {n} [{F.get(x['id'],0):.3g}] ({f(k[0])} | {f(k[1])})")
    print('same name',same)
