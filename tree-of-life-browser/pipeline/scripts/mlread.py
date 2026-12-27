"""RAxML best tree -> branch length per node id (by leaf set); rooted on the branch between Bacteria and the rest"""
import sys,re,json,pickle; R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree
sys.setrecursionlimit(9000)
def read(f):
    N=stree.load(); SP=[x['id'] for x in N if x['sp']]; t=open(f).read().strip(); tok=re.findall(r"[(),;]|:[^(),;]+|[^(),:;]+",t); pos=0
    def node():
        nonlocal pos; ch=[]
        if tok[pos]=='(':
            pos+=1
            while True:
                ch.append(node())
                if tok[pos]==',': pos+=1; continue
                pos+=1; break
        nm=''
        if tok[pos] not in '(),;' and tok[pos][0]!=':': nm=tok[pos]; pos+=1
        L=0.
        if tok[pos][0]==':': L=float(tok[pos][1:]); pos+=1
        leaves=frozenset([int(nm[1:])]) if nm.startswith('s') and not ch else frozenset().union(*[c[0] for c in ch]); E.append((leaves,L)); return leaves,L
    E=[]; node(); allv=frozenset(range(len(SP))); M={}
    for s,L in E: M[s]=L; M[allv-s]=L
    sub={}
    def ls(i):
        sub[i]=frozenset([SP.index(i)]) if N[i]['sp'] else frozenset().union(*[ls(k) for k in N[i]['k']]); return sub[i]
    ls(0); return N,{i:M[sub[i]] for i in sub if i}
if __name__=='__main__':
    N,B=read(R+'work/ml/E1.raxml.bestTree'); json.dump({str(k):v for k,v in B.items()},open(R+'work/bl_ml.json','w'))
    P={int(k):v for k,v in json.load(open(R+'work/bl_prov.json')).items()}; nm={x['n']:x['id'] for x in N}
    def anc(i):
        a=[]
        while i is not None: a.append(i); i=N[i]['p']
        return a
    def D(X,a,b): A,Bb=anc(nm[a]),anc(nm[b]); s=set(A)^set(Bb); return sum(X.get(e,0) for e in s if e)
    H='Homo sapiens'
    for s in ('Pan troglodytes','Macaca mulatta','Mus musculus','Loxodonta africana','Ornithorhynchus anatinus','Gallus gallus','Danio rerio','Drosophila melanogaster','Caenorhabditis elegans','Saccharomyces cerevisiae','Arabidopsis thaliana','Trypanosoma brucei','Methanosarcina acetivorans','Escherichia coli'):
        print(f"{s:28s} ML {D(B,H,s):.4f}  quick {D(P,H,s):.4f}") if s in nm else print('no',s)
    o=sorted(B,key=lambda i:-B[i])[:14]; print('longest',[(N[i]['n'],round(B[i],2)) for i in o]); print('near-zero inner branches',sum(B[i]<1e-5 for i in B if not N[i]['sp']))
