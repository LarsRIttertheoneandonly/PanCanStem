"""quick look at several per-fork layouts from above"""
import json,sys,math; from PIL import Image,ImageDraw; R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import sublayouts as S; import numpy as np
from wedge import setup; import layout as Y
F=[int(a) for a in sys.argv[2:]]; D=json.load(open(R+'work/out/data.json'))['nodes']; col=['#338ced','#e76624','#00a888','#d28e05','#e24d8b','#0aac23','#9887ef','#eb6263','#a9b0a8']; W=420; im=Image.new('RGB',(W*4,W*((len(F)+3)//4)),'#10171a'); d=ImageDraw.Draw(im)
for q,c in enumerate(F):
    c,o=S.solve(c); m,L,CH,PA,T,M=setup(c); h=np.array([0]+o['h']); b=np.array([0]+o['b']); P,E=Y.curve2(L,h,b); k=W*.47/o['rho']; ox=(q%4)*W+W/2; oy=(q//4)*W+W/2
    for r in range(1,5): x=W*.47*r/4; d.ellipse([ox-x,oy-x,ox+x,oy+x],outline='#2a3a3f')
    for i in range(1,m): d.line([(ox+x*k,oy-y*k) for x,y in P[i]],fill=col[D[c+i]['g']],width=2)
    d.text((ox-W/2+8,oy-W/2+6),f"{D[c]['n']} r={o['r'] and round(o['r'],2)} straight={o['straight']:.2f}",fill='white')
im.save(R+'work/shots/'+sys.argv[1])
