import glob,os,re,collections
R='/tmp/claude-0/s/406107989777/scratchpad/'; G=R+'dl/supp/PMC7994803/x5/genes/'
def fa(p):
    h=None;s=[]
    for l in open(p,errors='replace'):
        if l[0]=='>':
            if h: yield h,''.join(s)
            h=l[1:].strip();s=[]
        else: s.append(l.strip())
    if h: yield h,''.join(s)
raw=[f for f in glob.glob(G+'*.fa') if 'merged' not in f]; mg=[f for f in glob.glob(G+'*.fa') if 'merged' in f]
print(len(raw),len(mg))
cnt=collections.Counter()
D={}
for f in raw:
    g=os.path.basename(f)[:-3]; D[g]=[]
    for h,s in fa(f):
        t=h.split('@')[0]; s=re.sub('[^A-Z]','',s.upper()); D[g].append((t,s)); cnt[t]+=1
keep={t for t,c in cnt.items() if c>=215}; print('taxa',len(cnt),'kept',len(keep), collections.Counter(t.split('_')[0] for t in keep))
n=0
with open(R+'work/ref320.faa','w') as o:
    for g,L in D.items():
        for i,(t,s) in enumerate(L):
            if t in keep and len(s)>40: o.write(f'>{g}~{i}~{t.split("_")[0]}\n{s}\n'); n+=1
print(n,'ref seqs; genes',len(D)); 
import statistics; print('len raw',statistics.median(len(s) for L in D.values() for _,s in L))
f=mg[0]; x=list(fa(f)); print(os.path.basename(f),len(x),len(x[0][1]), x[0][1][:60])
