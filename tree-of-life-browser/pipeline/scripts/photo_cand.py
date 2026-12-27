"""choose photo candidates per species (open licence, no ND, first photo of an observation) and download small versions"""
import json,collections,os,sys,random,concurrent.futures as cf,urllib.request
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree
OK={'CC0':0,'CC-BY':1,'CC-BY-SA':2,'CC-BY-NC':3,'CC-BY-NC-SA':4}
ids={k:tuple(v) for k,v in json.load(open(R+'work/inat_ids.json')).items()}
for k,v in json.load(open(R+'work/inat_ids2.json')).items(): ids.setdefault(k,tuple(v))
obs={}
for f in ('inat_obs.tsv','inat_obs2.tsv'):
    for l in open(R+'work/'+f):
        t,u,q=l.rstrip('\n').split('\t')[:3]
        if t in ids: obs[u]=(ids[t][0],ids[t][1],q)
C=collections.defaultdict(list)
for l in open(R+'work/inat_photos.tsv'):
    p=l.rstrip('\n').split('\t')
    if len(p)<9 or p[5] not in OK or p[2] not in obs: continue
    s,how,q=obs[p[2]]; w,h=int(p[6] or 0),int(p[7] or 0)
    if min(w,h)<380 or max(w,h)/max(1,min(w,h))>2.1: continue
    tier=(0 if how=='exact' else 1 if how=='synonym' else 2, 0 if q=='research' else 1, 0 if p[8] in('0','1') else 1)
    C[s].append((tier,random.Random(p[1]).random(),p[1],p[4],p[5],p[3],p[2],how,q,w,h))
N=stree.load(); sp=[x['n'] for x in N if x['sp']]
cand={}
for s in sp:
    if s=='Homo sapiens': continue
    L=sorted(C.get(s,[])); K=26 if s in C else 0; seen=collections.Counter(); out=[]
    for x in L:
        if seen[x[5]]>=2: continue     # at most two per observer, for variety
        seen[x[5]]+=1; out.append(dict(id=x[2],ext=x[3],lic=x[4],obs=x[5],uuid=x[6],how=x[7],q=x[8],w=x[9],h=x[10]))
        if len(out)>=K: break
    cand[s]=out
json.dump(cand,open(R+'work/photo_cand.json','w'))
n=collections.Counter(min(8,len(v)) for v in cand.values()); print('species with n candidates (8 = 8+):',dict(sorted(n.items()))); print('none:',[s for s,v in cand.items() if not v]); print('relatives only:',[(s,v[0]['how'][4:]) for s,v in cand.items() if v and v[0]['how'].startswith('rel')])
D=R+'dl/inat/small/'; os.makedirs(D,exist_ok=True)
def get(x):
    f=D+x['id']+'.jpg'
    if os.path.exists(f) and os.path.getsize(f)>500: return 0
    try:
        b=urllib.request.urlopen(f"https://inaturalist-open-data.s3.amazonaws.com/photos/{x['id']}/small.{x['ext']}",timeout=20).read(); open(f,'wb').write(b); return 0
    except Exception as e: return str(e)[:60]
if len(sys.argv)>1:
    A=[x for v in cand.values() for x in v]; err=collections.Counter()
    with cf.ThreadPoolExecutor(24) as ex:
        for i,r in enumerate(ex.map(get,A)):
            if r: err[r]+=1
            if i%1500==0: print(i,len(A),dict(err),flush=True)
    print('DONE',len(A),dict(err))
