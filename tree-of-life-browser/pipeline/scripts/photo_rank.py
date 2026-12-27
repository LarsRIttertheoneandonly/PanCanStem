"""score candidates (sharp, centred subject, good exposure) and draw contact sheets"""
import json,os,sys,numpy as np
from PIL import Image,ImageDraw,ImageFont
R='/tmp/claude-0/s/406107989777/scratchpad/'; D=R+'dl/inat/small/'
cand=json.load(open(R+'work/photo_cand.json'))
def crop(im,s):
    w,h=im.size; m=min(w,h); l=(w-m)//2; t=(h-m)//2; return im.crop((l,t,l+m,t+m)).resize((s,s),Image.LANCZOS)
def score(f):
    im=crop(Image.open(f).convert('RGB'),160); a=np.asarray(im,float); g=a.mean(2)
    lap=np.abs(4*g[1:-1,1:-1]-g[:-2,1:-1]-g[2:,1:-1]-g[1:-1,:-2]-g[1:-1,2:]); H=lap.shape[0]; yy,xx=np.mgrid[0:H,0:H]/(H-1)-.5; r=np.hypot(xx,yy)
    c=lap[r<.32].mean(); e=lap[r>.45].mean()                     # detail in the middle vs the rim
    rim=a[1:-1,1:-1][r>.47].mean(0); d=np.linalg.norm(a[1:-1,1:-1]-rim,axis=2); sal=d[r<.33].mean()-d[r>.45].mean()
    lum=g.mean(); sat=(a.max(2)-a.min(2)).mean(); exp=-abs(lum-118)/60; clip=((g>250).mean()+(g<6).mean())
    return 1.0*np.log(c+1)+.9*np.log((c+2)/(e+2))+.018*sal+.55*exp+.004*sat-2.5*clip
if __name__=='__main__':
    out={}
    for s,L in cand.items():
        for x in L:
            f=D+x['id']+'.jpg'
            try: x['s']=float(score(f))-(0 if x['how']!='exact' else -.15)-(0.0 if x['q']=='research' else .3)
            except Exception: x['s']=-99
        out[s]=[x for x in sorted(L,key=lambda x:-x['s']) if x['s']>-90]
    json.dump(out,open(R+'work/photo_rank.json','w'))
    S=[s for s in out if out[s]]; T=110; K=7; ROW=T+15; PER=26; os.makedirs(R+'work/sheets',exist_ok=True)
    font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else ImageFont.load_default()
    for p in range(0,len(S),PER):
        im=Image.new('RGB',(2*K*T+10,(PER//2)*ROW),'white'); d=ImageDraw.Draw(im)
        for j,s in enumerate(S[p:p+PER]):
            x0=(j%2)*(K*T+10); y0=(j//2)*ROW; d.text((x0+2,y0+1),f"{p+j} {s}"+('' if out[s][0]['how']=='exact' else ' <'+out[s][0]['how']+'>'),fill='black',font=font)
            for k,x in enumerate(out[s][:K]):
                im.paste(crop(Image.open(D+x['id']+'.jpg').convert('RGB'),T-2),(x0+k*T,y0+15))
        im.save(R+f'work/sheets/s{p//PER:02d}.jpg',quality=80)
    print(len(S),'species',(len(S)+PER-1)//PER,'sheets')
