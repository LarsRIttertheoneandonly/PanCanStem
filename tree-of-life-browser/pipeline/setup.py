"""Recreate the working folder from this repository:   python3 setup.py <new or empty folder>
Then, in that folder: src/ holds the scripts and the text files to edit, work/ the data, page/ the page sources.
Fonts and picture sheets are taken out of the finished page ../tree-3d.html, so nothing has to be downloaded."""
import base64,json,os,re,shutil,sys
P=os.path.dirname(os.path.abspath(__file__)); REPO=os.path.dirname(P); W=os.path.abspath(sys.argv[1])
if os.path.exists(W) and os.listdir(W): sys.exit('That folder is not empty.')
if re.search(r"[^\w./-]",W): sys.exit('Choose a path without spaces or special characters.')
for d in ('src','work/ml2','work/out','work/shots','page/src'): os.makedirs(f'{W}/{d}')
def put(a,b):
    t=open(a,encoding='utf-8').read().replace('@WORK@',W).replace('@REPO@',REPO); open(b,'w',encoding='utf-8').write(t)
for f in sorted(os.listdir(P+'/scripts')):
    if os.path.isfile(f'{P}/scripts/{f}'): put(f'{P}/scripts/{f}',f'{W}/src/{f}')
for f in sorted(os.listdir(P+'/data')):
    to={'page_data.json':'work/out/data.json','nuc_sites.json':'work/ml2/nuc_sites.json'}.get(f,('src/' if f.endswith('.txt') else 'work/')+f); shutil.copy(f'{P}/data/{f}',f'{W}/{to}')
shutil.copy(P+'/species_sources.json',W+'/work/picked.json'); put(P+'/save.sh',W+'/save.sh'); put(P+'/setup.py',W+'/src/setup.py'); shutil.copy(P+'/page/build.py',W+'/page/build.py')
for f in os.listdir(P+'/page/src'): shutil.copy(f'{P}/page/src/{f}',f'{W}/page/src/{f}')
t=open(REPO+'/tree-3d.html',encoding='utf-8').read(); un=lambda s:base64.b64decode(s.split(',',1)[1])
for i,a in enumerate(json.loads(re.search(r'window\.ATLAS=(\[.*?\]);</script>',t,re.S)[1])): open(f'{W}/work/out/atlas{i}.webp','wb').write(un(a))
n=0
for name,w,s,u in re.findall(r"@font-face\{font-family:'([^']+)';font-weight:(\d+);font-style:(\w+);.*?src:url\((data:[^)]+)\)",t):
    p=name.lower().replace(' ','-'); d=f'{W}/page/fonts/x_fontsource-{p}-0/package/files'; os.makedirs(d,exist_ok=True); open(f'{d}/{p}-latin-{w}-{s}.woff2','wb').write(un(u)); n+=1
print('working folder ready:',W,'|',n,'fonts,',i+1,'picture sheets')
