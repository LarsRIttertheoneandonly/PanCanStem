"""assemble the page: one self-contained file, and a version with separate pictures for claude.ai"""
import base64,json,os,re,sys,glob
H=os.path.dirname(os.path.abspath(__file__)); O=os.path.join(H,'..','work','out'); rd=lambda f:open(f,encoding='utf-8').read(); b64=lambda f:base64.b64encode(open(f,'rb').read()).decode()
FF=[('alegreya-sans','400','normal','Alegreya Sans'),('alegreya-sans','500','normal','Alegreya Sans'),('alegreya-sans','700','normal','Alegreya Sans'),('alegreya-sans','800','normal','Alegreya Sans'),('alegreya','500','italic','Alegreya')]
FF=FF[1:]
def fonts(url): return '\n'.join(f"@font-face{{font-family:'{n}';font-weight:{w};font-style:{s};font-display:swap;font-feature-settings:'lnum';src:url({url(p,w,s)}) format('woff2')}}" for p,w,s,n in FF)
ff=lambda p,w,s: glob.glob(f'{H}/fonts/x_fontsource-{p}-[0-9]*/package/files/{p}-latin-{w}-{s}.woff2')[0]
css=rd(H+'/src/style.css'); js='{\n'+'\n'.join(rd(f) for f in sorted(glob.glob(H+'/src/?_*.js')))+'\n}'
js=js.replace("'use strict';\n",'',1).replace('{\n',"{\n'use strict';\n",1); page=rd(H+'/src/page.html'); data=rd(O+'/data.json')
def make(font,head,out):
    t=page.replace('/*FONTS*/',lambda m=None:'' ) if False else page
    t=t.replace('/*FONTS*/',fonts(font)).replace('/*CSS*/',css).replace('<!--DATA-->',head).replace('/*JS*/',js); open(out,'w',encoding='utf-8').write(t); print(out.split('/')[-1],os.path.getsize(out)//1000,'KB')
safe=data.replace('</','<\\/')
atl=[f'data:image/webp;base64,{b64(f"{O}/atlas{i}.webp")}' for i in range(5)]
make(lambda p,w,s:f'data:font/woff2;base64,{b64(ff(p,w,s))}',f'<script>window.TREE={safe};\nwindow.ATLAS={json.dumps(atl)};</script>',O+'/tree-3d.html')
os.makedirs(O+'/site',exist_ok=True); open(O+'/site/data.js','w',encoding='utf-8').write('window.TREE='+data+';\n')
make(lambda p,w,s:f'data:font/woff2;base64,{b64(ff(p,w,s))}','<script src="data.js"></script>\n<script>window.ATLAS=[0,1,2,3,4].map(i=>`atlas${i}.webp`);window.PHOTOS="photos/";</script>',O+'/site/index.html')
