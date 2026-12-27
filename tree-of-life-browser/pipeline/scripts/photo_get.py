"""download the chosen photos (iNaturalist open data store; the gorilla from Smithsonian Open Access).
Then: photo_tiles.py, draw.py, `node drawshot.js`, atlas.py, page/build.py"""
import json,os,csv,io,subprocess,concurrent.futures as cf,urllib.request
R='@WORK@/'; F=json.load(open(R+'work/photo_final.json')); D=R+'dl/inat/large/'; os.makedirs(D,exist_ok=True)
A=[x for x in F.values() if x]
def get(x):
    f=D+x['id']+'.jpg'
    if os.path.exists(f) and os.path.getsize(f)>2000: return
    for v in ('large','medium'):
        try: b=urllib.request.urlopen(f"https://inaturalist-open-data.s3.amazonaws.com/photos/{x['id']}/{v}.{x['ext']}",timeout=30).read(); open(f,'wb').write(b); return
        except Exception as e: err=e
    return x['id']+str(err)
with cf.ThreadPoolExecutor(24) as ex: print('failed',[r for r in ex.map(get,A) if r])
g=R+'dl/nzp/g_20020429-7740JC.jpg'; os.makedirs(R+'dl/nzp',exist_ok=True)
if not os.path.exists(g): b=urllib.request.urlopen('https://smithsonian-open-access.s3.us-west-2.amazonaws.com/media/nzp/NZP-20020429-7740JC.jpg',timeout=60).read(); open(g,'wb').write(b)
if os.path.exists(R+'work/observers.json'): raise SystemExit # names of the photographers are already there
ids={x['obs'] for x in A}; p=subprocess.Popen('curl -s -m 600 https://inaturalist-open-data.s3.amazonaws.com/observers.csv.gz | python3 -m isal.igzip -dc',shell=True,stdout=subprocess.PIPE); N={}; next(p.stdout)
for l in p.stdout:
    a=l.decode('utf8','replace').rstrip('\n').split('\t')
    if a[0] in ids: N[a[0]]=a[1:3]
    if len(N)==len(ids): break
p.kill(); json.dump(N,open(R+'work/observers.json','w'),ensure_ascii=False); print(len(ids),'observers wanted',len(N),'found; sample',list(N.values())[:3])
