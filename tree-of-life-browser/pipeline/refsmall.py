import re,collections
R='/tmp/claude-0/s/406107989777/scratchpad/'
L=[];h=None
for l in open(R+'work/ref320.faa'):
    if l[0]=='>': h=l[1:].strip()
    else: L.append((h,l.strip()))
# taxon label is lost after the group name in the header -> rebuild from raw files
import glob,os
G=R+'dl/supp/PMC7994803/x5/genes/'
def fa(p):
    h=None;s=[]
    for l in open(p,errors='replace'):
        if l[0]=='>':
            if h: yield h,''.join(s)
            h=l[1:].strip();s=[]
        else: s.append(l.strip())
    if h: yield h,''.join(s)
cnt=collections.Counter();D={}
for f in glob.glob(G+'*.fa'):
    if 'merged' in f: continue
    g=os.path.basename(f)[:-3];D[g]=[]
    for h,s in fa(f): t=h.split('@')[0];D[g].append((t,re.sub('[^A-Z]','',s.upper())));cnt[t]+=1
quota={'Opisthokonta-Metazoa':99,'Opisthokonta-Fungi':16,'Opisthokonta-Choanoflagellatea':2,'Opisthokonta-Filasterea':1,'Archaeplastida-Viridiplantae':14,'Archaeplastida-Rhodophyta':5,'Archaeplastida-Glaucophyta':3,'Cryptista':3,'Haptista':3,'Stramenopila-Ochrophyta':5,'Stramenopila-Oomycota':2,'Alveolata':9,'Rhizaria':6,'Excavata-Discoba':8,'Amoebozoa':6}
by=collections.defaultdict(list)
for t,c in cnt.most_common():
    if c>=200: by[t.split('_')[0]].append(t)
keep=set()
for g,q in quota.items():
    # spread over genera
    seen=set()
    for t in by[g]:
        gen=t.split('_')[4:6]; k=tuple(gen)
        if k in seen: continue
        seen.add(k); keep.add(t)
        if len(seen)>=q: break
n=0
with open(R+'work/refsm.faa','w') as o:
    for g,L in D.items():
        for i,(t,s) in enumerate(L):
            if t in keep and len(s)>40: o.write(f'>{g}~{i}~{t.split("_")[0]}\n{s}\n');n+=1
print(len(keep),n)
