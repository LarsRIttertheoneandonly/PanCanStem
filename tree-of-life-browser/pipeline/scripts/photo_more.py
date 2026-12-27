import json,sys,os,random,collections,concurrent.futures as cf
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import io,contextlib
sys.argv=['x']
with contextlib.redirect_stdout(io.StringIO()): import photo_cand as pc
import photo_rank as pr
from PIL import Image,ImageDraw,ImageFont
rank=json.load(open(R+'work/photo_rank.json')); S=[s for s in rank if rank[s]]
IDX=[57,64,65,91,98,101,119,127,128,144,145,146,152,161,164,165,176,188,189,193,201,211,219,230,237,244,299,113,226,33]
have={x['id'] for v in rank.values() for x in v}; new={}
for i in IDX:
    s=S[i]; L=sorted(pc.C[s],key=lambda x:(x[0],x[1])); seen=collections.Counter(); out=[]
    for x in L:
        if x[2] in have or seen[x[5]]>=2: continue
        seen[x[5]]+=1; out.append(dict(id=x[2],ext=x[3],lic=x[4],obs=x[5],uuid=x[6],how=x[7],q=x[8],w=x[9],h=x[10]))
        if len(out)>=75: break
    new[s]=out
A=[x for v in new.values() for x in v]
with cf.ThreadPoolExecutor(40) as ex: r=list(ex.map(pc.get,A))
print(len(A),'downloaded, errors',sum(1 for x in r if x))
def sc(x):
    try: return float(pr.score(pr.D+x['id']+'.jpg'))
    except Exception: return -99
T=110; K=14; im=Image.new('RGB',(K*T,len(IDX)*(T+15)),'white'); d=ImageDraw.Draw(im); font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',12); more={}
for j,i in enumerate(IDX):
    s=S[i]; L=[x for x in new[s]]; 
    for x in L: x['s']=sc(x)
    L=sorted(L,key=lambda x:-x['s'])[:K]; more[s]=L; d.text((2,j*(T+15)+1),f'{i} {s}',fill='black',font=font)
    for k,x in enumerate(L):
        if x['s']>-90: im.paste(pr.crop(Image.open(pr.D+x['id']+'.jpg').convert('RGB'),T-2),(k*T,j*(T+15)+15))
json.dump(more,open(R+'work/photo_more.json','w')); h=im.size[1]//2; im.crop((0,0,im.size[0],h)).save(R+'work/sheets/m0.jpg',quality=80); im.crop((0,h,im.size[0],2*h)).save(R+'work/sheets/m1.jpg',quality=80)
