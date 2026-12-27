"""square crops: 256 px tiles for the page and 720 px versions for the large view; proof sheet to check them"""
import json,os,sys
from PIL import Image,ImageDraw,ImageFont,ImageOps
R='@WORK@/'; F=json.load(open(R+'work/photo_final.json')); os.makedirs(R+'work/tile',exist_ok=True); os.makedirs(R+'work/big',exist_ok=True)
SRC={s:(R+'dl/inat/large/'+x['id']+'.jpg') for s,x in F.items() if x}; SRC['Gorilla gorilla']=R+'dl/nzp/g_20020429-7740JC.jpg'
W={}
for s,f in SRC.items():
    im=ImageOps.exif_transpose(Image.open(f)).convert('RGB'); w,h=im.size; m=min(w,h); l=(w-m)//2; t=(h-m)//2; c=im.crop((l,t,l+m,t+m)); n=s.replace(' ','_').replace('.','')
    c.resize((256,256),Image.LANCZOS).save(R+f'work/tile/{n}.png'); k=min(1,900/max(w,h)); im.resize((round(w*k),round(h*k)),Image.LANCZOS).save(R+f'work/big/{n}.webp',quality=74,method=4); W[s]=im.size
small=[s for s,v in W.items() if min(v)<500]; print(len(SRC),'tiles; smaller than 500 px:',len(small),small[:8]); print('big total MB',round(sum(os.path.getsize(R+'work/big/'+f) for f in os.listdir(R+'work/big'))/1e6,1))
S=list(SRC); T=78; C=20; im=Image.new('RGB',(C*T,((len(S)+C-1)//C)*T),'black'); d=ImageDraw.Draw(im)
for i,s in enumerate(S):
    a=Image.open(R+'work/tile/'+s.replace(' ','_').replace('.','')+'.png').resize((T-2,T-2)); im.paste(a,((i%C)*T,(i//C)*T)); d.text(((i%C)*T+2,(i//C)*T+1),str(i),fill='yellow')
os.makedirs(R+'work/sheets',exist_ok=True); im.save(R+'work/sheets/final.jpg',quality=82); json.dump(S,open(R+'work/tile_order.json','w'))
