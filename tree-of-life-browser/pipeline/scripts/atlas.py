"""final square tiles (tighter crops where needed), drawings, five 2048 px atlases and the large pictures"""
from PIL import Image,ImageOps; import json,os,sys
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import stree
N=stree.load(); SP=[x['n'] for x in N if x['sp']]; pf=json.load(open(R+'work/photo_final.json')); os.makedirs(R+'work/out/photos',exist_ok=True)
CROP={'Sarcophilus harrisii':(183/320,103/213,.42),'Canis lupus':(186/320,116/233,.42),'Ischnura elegans':(158/320,130/298,.66),'Tupaia belangeri':(186/320,123/240,.53)}
fn=lambda s:s.replace(' ','_').replace('.','')
T=[];miss=[]
for s in SP:
    n=fn(s)
    if s in CROP:
        im=ImageOps.exif_transpose(Image.open(R+f'dl/inat/large/{pf[s]["id"]}.jpg')).convert('RGB'); x,y,k=CROP[s]; m=int(im.width*k); l=min(max(0,int(x*im.width-m/2)),im.width-m); t=min(max(0,int(y*im.height-m/2)),im.height-m); c=im.crop((l,t,l+m,t+m)).resize((256,256),Image.LANCZOS)
    elif os.path.exists(R+f'work/tile/{n}.png'): c=Image.open(R+f'work/tile/{n}.png').convert('RGB')
    elif os.path.exists(R+f'work/draw/{n}.png'):
        g=Image.open(R+f'work/draw/{n}.png').convert('RGB'); c=g.resize((256,256),Image.LANCZOS); g.save(R+f'work/out/photos/{n}.webp',quality=82,method=6)
    else: miss.append(s); continue
    T.append(c)
    b=R+f'work/big/{n}.webp'
    if os.path.exists(b): 
        o=R+f'work/out/photos/{n}.webp'
        if not os.path.exists(o): open(o,'wb').write(open(b,'rb').read())
print('missing',miss,'tiles',len(T)); tot=0
for a in range((len(T)+63)//64):
    A=Image.new('RGB',(2048,2048),(20,24,28))
    for i,c in enumerate(T[a*64:a*64+64]): A.paste(c.resize((256,256)),(i%8*256,i//8*256))
    A.save(R+f'work/out/atlas{a}.webp',quality=70,method=6); z=os.path.getsize(R+f'work/out/atlas{a}.webp'); tot+=z; print(a,z//1000,'KB')
print('total',tot//1000,'KB; large pictures',len(os.listdir(R+'work/out/photos')),sum(os.path.getsize(R+'work/out/photos/'+f) for f in os.listdir(R+'work/out/photos'))//1000,'KB')
