"""assemble the page: one self-contained file, and a version with separate pictures for claude.ai"""
import base64,json,os,re,sys,glob
H=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(H,'..','work','out'); rd=lambda f:open(f,encoding='utf-8').read(); b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
FF=[('alegreya-sans','500','normal','Alegreya Sans'),('alegreya-sans','700','normal','Alegreya Sans'),('alegreya-sans','800','normal','Alegreya Sans'),('alegreya','500','italic','Alegreya')]
def fonts(url): return '\n'.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{s};font-display:swap;font-feature-settings:'lnum';src:url({url(p,w,s)}) format('woff2')}}" for p,w,s,n in FF)
ff=lambda p,w,s: glob.glob(f'{H}/fonts/x_fontsource-{p}-[0-9]*/package/files/{p}-latin-{w}-{s}.woff2')[0]
css=rd(H+'/src/style.css'); js='{\n'+'\n'.join(rd(f) for f in sorted(glob.glob(H+'/src/?_*.js')))+'\n}'
js=js.replace("'use strict';\n",'',1).replace('{\n',"{\n'use strict';\n",1); page=rd(H+'/src/page.html'); data=rd(O+'/data.json')
def make(font,head,out):
    t=page.replace('/*FONTS*/',fonts(font)).replace('/*CSS*/',css).replace('<!--DATA-->',head).replace('/*JS*/',js); open(out,'w',encoding='utf-8').write(t); print(out.split('/')[-1],os.path.getsize(out)//1000,'KB')
safe=data.replace('</','<\\/')
atl=[f'data:image/webp;base64,{b64(f"{O}/atlas{i}.webp")}' for i in range(5)]
make(lambda p,w,s:f'data:font/woff2;base64,{b64(ff(p,w,s))}',f'<script>window.TREE={safe};\nwindow.ATLAS={json.dumps(atl)};</script>',O+'/tree-3d.html')
# the claude.ai version: data and pictures lie beside the page
os.makedirs(O+'/site',exist_ok=True); D=json.loads(data); one=lambda v:json.dumps(v,ensure_ascii=False,separators=(',',':'))
open(O+'/site/tree.json','w',encoding='utf-8').write('{\n'+',\n'.join(f'{one(k)}:'+('[\n'+',\n'.join(one(x) for x in v)+'\n]' if isinstance(v,list) else one(v)) for k,v in D.items())+'\n}\n'); assert json.loads(rd(O+'/site/tree.json'))==D
js='try { const r = await fetch('+"'tree.json'"+'); if (!r.ok) throw r.status; window.TREE = await r.json(); } catch (e) { const p = document.createElement('+"'p'"+'); p.id = '+"'fail'"+'; p.textContent = '+"'The tree data did not load. Check the connection and reload the page.'"+'; document.body.append(p); throw e; }\n'+js; page=page.replace('<!--DATA-->\n<script>','<!--DATA-->\n<script type="module">')
make(lambda p,w,s:f'data:font/woff2;base64,{b64(ff(p,w,s))}','<script>window.ATLAS = [0, 1, 2, 3, 4].map(i => `atlas${i}.webp`); window.PACK = 6;</script>',O+'/site/index.html')
import shutil
for i in range(5): shutil.copy(f'{O}/atlas{i}.webp',O+'/site/')
if not all(os.path.exists(f'{O}/photos/{s["f"]}.webp') for s in D['sp']): sys.exit('photo packs skipped: work/out/photos is incomplete (to update the claude.ai page, index.html and tree.json are enough)')
shutil.rmtree(O+'/site/photos',ignore_errors=True); os.makedirs(O+'/site/photos'); F=[f'data:image/webp;base64,{b64(O+"/photos/"+s["f"]+".webp")}' for s in D['sp']]
for i in range(0,len(F),6): open(f'{O}/site/photos/{i//6}.json','w').write('[\n'+',\n'.join(map(json.dumps,F[i:i+6]))+'\n]\n')
print((len(F)+5)//6,'photo packs,',sum(os.path.getsize(f) for f in glob.glob(O+'/site/photos/*'))//10**6,'MB')
