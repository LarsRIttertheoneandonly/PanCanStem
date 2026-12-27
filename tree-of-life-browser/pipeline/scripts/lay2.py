import sys; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); from layout import *
from PIL import Image,ImageDraw
bl=json.load(open(R+'work/'+(sys.argv[1] if len(sys.argv)>1 else 'bl_prov.json'))); L=np.zeros(n)
for k,v in bl.items(): L[int(k)]=max(v,2e-5)
ang,beta,P,E,it,hist=full(L); print('straight fix steps',it,'crossings per step',hist[:3],'...',hist[-3:],'mean curvature',round(float(beta[1:].mean()),2)); pickle.dump((L,ang,beta,P,E),open(R+'work/layout.pkl','wb'))
D,F=pickle.load(open(R+'work/dates.pkl','rb')); S=1300; W=1100; im=Image.new('RGB',(2*W,W),(14,18,20)); d=ImageDraw.Draw(im); m=np.abs(E).max()*1.05
f=lambda p:(W/2+p[0]/m*W/2,W/2-p[1]/m*W/2)
def ag(i):
    while i not in F and N[i]['k']: i=PA[i]
    return 0 if N[i]['sp'] else F[i]
for i in range(1,n):
    d.line([f(p) for p in P[i]],fill=(200,190,150),width=2 if nl[i]>5 else 1); t0,t1=ag(PA[i]),ag(i); z=np.linspace(t0,t1,len(P[i])); d.line([(W+W/2+p[0]*S/4700*W*.95,40+t/4300*(W-60)) for p,t in zip(P[i],z)],fill=(150,200,190),width=2 if nl[i]>5 else 1)
im.save(R+'work/sheets/lay.png')
