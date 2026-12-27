"""collect sequences per gene, align (MAFFT), trim (trimAl)"""
import json,os,re,subprocess,sys,collections,statistics,concurrent.futures as cf
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); import stree
R='/tmp/claude-0/s/406107989777/scratchpad/'; A=R+'work/aln/'; os.makedirs(A,exist_ok=True)
N=stree.load(); sp=[x['n'] for x in N if x['sp']]; ix={s:i for i,s in enumerate(sp)}; P=json.load(open(R+'work/picked.json'))
def seqs(need,files):
    """need: set of (taxid,acc)"""
    out={}; 
    import glob
    for f in files:
        k=None
        for l in open(f):
            if l[0]=='>': a=l[1:].split('|',2); k=(a[0],a[1]) if (a[0],a[1]) in need else None
            elif k: out[k]=l.strip()
    return out
def job(g):
    f=A+g
    n=open(f+'.fa').read().count('>')
    alg='--localpair --maxiterate 12' if n<=200 else '--retree 2 --maxiterate 8'
    subprocess.run(f'mafft --quiet --thread 1 --anysymbol {alg} {f}.fa > {f}.aln && trimal -in {f}.aln -out {f}.trim -gt 0.62 -st 0.0005 -fasta 2>/dev/null',shell=True)
    return g,n
if __name__=='__main__':
    step=sys.argv[1]
    if step=='collect':
        import glob
        O=json.load(open(R+'work/orth.json')); K=json.load(open(R+'work/prok_sel.json')); need=set()
        for g,d in O.items():
            for s,v in d.items(): need.add((str(P[s]['taxid']),v[0]))
        S=seqs(need,glob.glob(R+'dl/faa_rs/*.faa')+glob.glob(R+'dl/faa_nr/*.faa')+glob.glob(R+'dl/faa_tsa/*.faa')); print('needed',len(need),'found',len(S))
        pk={}
        k=None
        for l in open(R+'work/prok.faa'):
            if l[0]=='>': a=l[1:].split('|',2); k=(a[0],a[1])
            else: pk[k]=l.strip()
        t2s={str(P[s]['taxid']):s for s in sp}; ng=0
        for g,d in O.items():
            L=[(s,S[(str(P[s]['taxid']),v[0])]) for s,v in d.items() if (str(P[s]['taxid']),v[0]) in S]
            if len(L)<140: continue
            med=statistics.median(len(q) for _,q in L); L=[(s,q) for s,q in L if len(q)>.45*med and len(q)<4*med+600]
            if g in K:
                for t,ac in K[g].items():
                    # N- to C-terminal order for split genes is resolved later by profile position; join in HMM order
                    L.append((t2s[t],'X'.join(pk[(t,a)] for a in ac)))
            with open(A+g+'.fa','w') as o:
                for s,q in L: o.write(f'>{ix[s]}\n{q}\n')
            ng+=1
        print('genes written',ng)
    else:
        G=[f[:-3] for f in os.listdir(A) if f.endswith('.fa') and not (os.path.exists(A+f[:-3]+'.trim') and os.path.getsize(A+f[:-3]+'.trim')>0)]
        G.sort(key=lambda g:-os.path.getsize(A+g+'.fa'))
        with cf.ThreadPoolExecutor(4) as ex:
            for i,(g,n) in enumerate(ex.map(job,G)):
                if i%20==0: print(i,len(G),g,n,flush=True)
        print('DONE',flush=True)
