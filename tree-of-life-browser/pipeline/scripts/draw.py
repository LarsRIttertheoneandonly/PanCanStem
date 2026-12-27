"""22 schematic pictures for species without a usable open photo. Shapes follow textbook descriptions; sizes are not to scale."""
import math,random,json,os
R='/tmp/claude-0/s/406107989777/scratchpad/'; S={}
def P(pts,close=False): 
    d='M%.1f %.1f'%pts[0]; n=len(pts)
    for i in range(n if close else n-1):   # smooth curve through all points
        g=lambda k:pts[k%n] if close else pts[max(0,min(n-1,k))]
        a,b,c,e=g(i-1),g(i),g(i+1),g(i+2); d+='C%.1f %.1f %.1f %.1f %.1f %.1f'%(b[0]+(c[0]-a[0])/6,b[1]+(c[1]-a[1])/6,c[0]-(e[0]-b[0])/6,c[1]-(e[1]-b[1])/6,c[0],c[1])
    return d+('Z' if close else '')
def wrap(name,bg,body,defs=''):
    a,b=bg; S[name]=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512"><defs><radialGradient id="bg" cx=".45" cy=".4" r=".8"><stop offset="0" stop-color="{a}"/><stop offset="1" stop-color="{b}"/></radialGradient><filter id="s" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="7"/></filter><filter id="g" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="1.6"/></filter>{defs}</defs><rect width="512" height="512" fill="url(#bg)"/>{body}</svg>'
def rg(i,a,b,c=None,cx=.36,cy=.32): return f'<radialGradient id="{i}" cx="{cx}" cy="{cy}" r=".78"><stop offset="0" stop-color="{a}"/><stop offset=".6" stop-color="{b}"/><stop offset="1" stop-color="{c or b}"/></radialGradient>'
def ball(x,y,r,f,st='none',sw=0,op=1): return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r:.1f}" fill="{f}" stroke="{st}" stroke-width="{sw}" opacity="{op}"/>'
def rod(x,y,l,w,a,f,ex='',st='none',sw=0): return f'<g transform="translate({x:.1f} {y:.1f}) rotate({a:.1f})"><rect x="{-l/2}" y="{-w/2}" width="{l}" height="{w}" rx="{w/2}" fill="{f}" stroke="{st}" stroke-width="{sw}"/>{ex}</g>'
def line(p,c,w,op=1,close=False,fill='none',ex=''): return f'<path d="{P(p,close)}" fill="{fill}" stroke="{c}" stroke-width="{w}" stroke-linecap="round" stroke-linejoin="round" opacity="{op}" {ex}/>'
def wave(x,y,l,a,amp,n,ph=0,grow=False):
    c,s=math.cos(a),math.sin(a); o=[]
    for i in range(int(n*8)+1):
        t=i/(n*8); u=t*l; v=amp*math.sin(t*n*2*math.pi+ph)*(min(1,t*3) if grow else 1); o.append((x+u*c-v*s,y+u*s+v*c))
    return o
def sh(b,dx=8,dy=12,op=.35): return f'<g transform="translate({dx} {dy})" filter="url(#s)" opacity="{op}" style="mix-blend-mode:multiply">{b}</g>{b}'
rnd=random.Random(4)
# 1 spirochaetes
b=''.join(line(wave(x,y,l,a,15,n,ph),'#5d2f63',19)+line(wave(x,y,l,a,15,n,ph),'#c98ad0',13)+line([(p[0]-2,p[1]-3) for p in wave(x,y,l,a,15,n,ph)],'#f3d5f4',3.5,.8) for x,y,l,a,n,ph in ((40,150,430,.22,6.5,0),(70,400,420,-.45,6.2,1),(250,60,380,1.05,5.6,2))); wrap('Borreliella burgdorferi',('#f1e4ea','#c9afc0'),sh(b))
# 2 Sulfolobus
def lob(cx,cy,r,seed,k=6,am=.13): q=random.Random(seed); ph=q.random()*6; return [(cx+r*(1+am*math.sin(k*t+ph)+.05*math.sin(3*t+ph*2))*math.cos(t),cy+r*(1+am*math.sin(k*t+ph)+.05*math.sin(3*t+ph*2))*math.sin(t)) for t in [i*2*math.pi/40 for i in range(40)]]
b=''
for i,(x,y,r) in enumerate(((190,200,118),(372,330,84),(150,410,58),(385,110,54))):
    p=lob(x,y,r,i,5,.11); b+=line(p,'#6b3a12',9,1,True,f'url(#c)')+f'<clipPath id="k{i}"><path d="{P(p,True)}"/></clipPath><g clip-path="url(#k{i})" opacity=".34">'+''.join(ball(x+u*17+(v%2)*8.5,y+v*14.7,6.2,'none','#fff0cf',2) for u in range(-8,9) for v in range(-9,10))+'</g>'
wrap('Sulfolobus acidocaldarius',('#f4e3b4','#d9a94e'),sh(b),rg('c','#f0b55c','#c8742a','#8f4715'))
# 3 Acanthamoeba
p=[];q=random.Random(8)
for i in range(64):
    t=i*2*math.pi/64; r=150+24*math.sin(3*t+1)+14*math.sin(5*t)+(34*q.random()+16 if i%2 else 0); p.append((256+r*math.cos(t),262+r*.86*math.sin(t)))
b=line(p,'#4d7d7b',4,1,True,'url(#c)')+''.join(ball(256+150*(q.random()-.5)*1.5,262+150*(q.random()-.5)*1.3,3+6*q.random(),'#e9f5ee','none',0,.5) for _ in range(46))+ball(205,245,45,'#7fb0a5','#3f716c',3)+ball(205,245,19,'#275550')+ball(330,300,37,'#e6f6f3','#5b938c',3,.9); wrap('Acanthamoeba castellanii',('#dcebe4','#9fbfb5'),sh(b),rg('c','#d3ebe0','#a5cdbf','#7fb0a3'))
# 4 chytrid
b=ball(230,275,140,'url(#c)','#7b5a2a',7)+f'<path d="M318 172 L372 96 L412 124 L350 206Z" fill="#dcb777" stroke="#7b5a2a" stroke-width="7" stroke-linejoin="round"/>'
q=random.Random(3); pts=[]
while len(pts)<19:
    a,r=q.random()*6.28,112*math.sqrt(q.random()); c=(230+r*math.cos(a),275+r*math.sin(a))
    if all(math.dist(c,o)>39 for o in pts): pts.append(c)
    elif q.random()<.002: break
b+=''.join(ball(x,y,17,'#8c6428','#5f4015',2)+ball(x-4,y-5,5,'#f1d9a4') for x,y in pts)
for x,y,a in ((430,70,-.6),(462,170,.3),(372,42,-1.4)): b+=line(wave(x+14*math.cos(a+math.pi),y+14*math.sin(a+math.pi),82,a+math.pi*.9+3.4,6,1.7),'#6b4a1c',3.5)+ball(x,y,15,'#8c6428','#5f4015',2)+ball(x-4,y-5,4.5,'#f1d9a4')
b+=''.join(line([(150+i*46,395-abs(i-1.5)*8),(140+i*52,440),(118+i*66,486)],'#7b5a2a',4) for i in range(4)); wrap('Batrachochytrium dendrobatidis',('#f3e8cf','#cdb487'),sh(b),rg('c','#f3ddac','#dcb777','#b98b45'))
# 5 fission yeast
b=''
for x,y,l,a,sep in ((180,150,210,-28,1),(345,270,230,34,0),(165,355,200,8,1),(400,95,150,70,0),(385,440,190,-12,1)): b+=rod(x,y,l,84,a,'url(#c)',(f'<rect x="-4" y="-40" width="8" height="80" fill="#6e5b2d" opacity=".75"/>' if sep else '')+ball(-l*.24 if sep else 0,0,19,'#b79d58','#8d7436',2)+(ball(l*.24,0,19,'#b79d58','#8d7436',2) if sep else ''),'#6e5b2d',5)
wrap('Schizosaccharomyces pombe',('#eee9d6','#bfb58f'),sh(b),rg('c','#fbf3d2','#e3d092','#c1a75e'))
# 6 coccolithophore
def lith(x,y,r,sq,a): return f'<g transform="translate({x:.0f} {y:.0f}) rotate({a:.0f}) scale(1 {sq:.2f})"><ellipse rx="{r}" ry="{r*.8:.0f}" fill="#f7fbfd" stroke="#7fa0b0" stroke-width="3"/>'+''.join(f'<line x1="{.45*r*math.cos(t):.1f}" y1="{.36*r*math.sin(t):.1f}" x2="{.94*r*math.cos(t):.1f}" y2="{.75*r*math.sin(t):.1f}" stroke="#8fb0bf" stroke-width="3.2"/>' for t in [i*2*math.pi/26 for i in range(26)])+f'<ellipse rx="{r*.42:.0f}" ry="{r*.33:.0f}" fill="#c4d9e2" stroke="#7fa0b0" stroke-width="3"/></g>'
b=ball(256,258,158,'#9fbccb')+''.join(lith(256+128*math.cos(t),258+128*math.sin(t),66,.62,math.degrees(t)+90) for t in [i*2*math.pi/8 for i in range(8)])+''.join(lith(256+74*math.cos(t),258+74*math.sin(t),66,.9,math.degrees(t)+70) for t in [.4+i*2*math.pi/4 for i in range(4)])+lith(256,256,68,1,20); wrap('Emiliania huxleyi',('#2f6f8d','#0d3247'),sh(b,op=.6))
# 7 malaria in red cells
b=''
for x,y,r in ((165,170,112),(372,150,100),(330,366,122),(110,398,92)): b+=ball(x,y,r,'url(#c)','#b0504c',3)+ball(x,y,r*.42,'#f5c9bd','none',0,.55)
b+='<circle cx="182" cy="150" r="27" fill="none" stroke="#5a3a96" stroke-width="7"/>'+ball(205,134,10,'#7a1457')+''.join(ball(330+46*math.cos(t)*(i%2*.45+.6),366+46*math.sin(t)*(i%2*.45+.6),12,'#5a3a96','#efc0c0',2) for i,t in enumerate([k*2*math.pi/14 for k in range(14)]))+ball(330,366,9,'#3b2411'); wrap('Plasmodium falciparum',('#fbeee8','#ecccc2'),sh(b,op=.25),rg('c','#f1a598','#e3857c','#cf6a63',.5,.5))
# 8 Toxoplasma
def cres(x,y,s,a): return f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><path d="M-92 24C-70 -50 40 -78 96 -14C62 -12 30 34 -28 46C-60 52 -84 44 -92 24Z" fill="url(#c)" stroke="#205c56" stroke-width="5"/><ellipse cx="-22" cy="6" rx="25" ry="20" fill="#2b7d74"/><circle cx="-20" cy="5" r="8" fill="#0f4640"/><path d="M58 -34C70 -30 82 -22 90 -13" stroke="#0f4640" stroke-width="7" fill="none" stroke-linecap="round"/></g>'
b=cres(170,160,1.25,20)+cres(335,250,1.35,-38)+cres(170,372,1.15,75)+cres(400,420,.95,170)+cres(400,90,.85,120); wrap('Toxoplasma gondii',('#e4efe4','#aacbbb'),sh(b),rg('c','#a9e0d2','#62b5a5','#3b8d80'))
# 9 Deinococcus tetrads
b=''
for x,y,r,a in ((190,200,66,12),(372,352,56,40),(140,410,40,-15),(400,120,42,25)):
    b+=''.join(ball(x+r*.93*(u*math.cos(math.radians(a))-v*math.sin(math.radians(a))),y+r*.93*(u*math.sin(math.radians(a))+v*math.cos(math.radians(a))),r,'url(#c)','#8c2f2d',4) for u in(-1,1) for v in(-1,1))
wrap('Deinococcus radiodurans',('#f7e6dc','#dcb4a4'),sh(b),rg('c','#ffc1ae','#e4705f','#ad3f39'))
# 10 Thermotoga
b=''
for x,y,l,a in ((235,180,270,-18),(290,345,250,22),(120,420,150,-50)):
    L=l/2; b+=f'<g transform="translate({x} {y}) rotate({a})"><path d="M{-L-48} 0C{-L-48} -46 {-L} -50 {-L+38} -38L{L-38} -38C{L} -50 {L+48} -46 {L+48} 0C{L+48} 46 {L} 50 {L-38} 38L{-L+38} 38C{-L} 50 {-L-48} 46 {-L-48} 0Z" fill="#ffe3b5" fill-opacity=".32" stroke="#ffd48e" stroke-width="4"/><rect x="{-L+6}" y="-29" width="{l-12}" height="58" rx="29" fill="url(#c)" stroke="#7a2f10" stroke-width="4"/></g>'
wrap('Thermotoga maritima',('#8a3a22','#2c0f12'),sh(b),rg('c','#ffb36b','#e26d2c','#a6410f'))
# 11 Prochlorococcus
b=''
for x,y,s,a in ((180,180,1.25,20),(350,320,1.4,-30),(130,390,.95,60),(395,120,.9,5),(265,455,.7,-10)): b+=f'<g transform="translate({x} {y}) rotate({a}) scale({s})"><ellipse rx="82" ry="62" fill="url(#c)" stroke="#0d4a34" stroke-width="5"/>'+''.join(f'<ellipse rx="{70-i*9}" ry="{51-i*8}" fill="none" stroke="#0f6b45" stroke-width="3" opacity=".75"/>' for i in range(3))+'<ellipse rx="34" ry="21" fill="#c4ecb6" opacity=".6"/></g>'
wrap('Prochlorococcus marinus',('#2a7fa8','#0a2c4c'),sh(b,op=.5),rg('c','#a8e59a','#4fb878','#2a8a5a'))
# 12 Chlamydia
q=random.Random(5); b='<path d="M20 250C20 90 150 20 290 30C430 40 500 140 490 270C480 410 380 495 240 488C110 480 20 400 20 250Z" fill="#dfc4a8" stroke="#a27c58" stroke-width="5"/>'+ball(372,150,72,'#a98dbd','#6b4f84',4)+ball(388,140,19,'#5a3f73')+'<ellipse cx="215" cy="300" rx="158" ry="130" fill="#f6ead6" stroke="#9b6e3f" stroke-width="5"/>'; pts=[]
for _ in range(900):
    a,r=q.random()*6.28,math.sqrt(q.random()); big=len(pts)<7; w=27 if big else 9.5; c=(215+(150-w-6)*r*math.cos(a),300+(122-w-6)*r*math.sin(a))
    if all(math.dist(c[:2],o[:2])>w+o[2]+2 for o in pts): pts.append((*c,w))
    if len(pts)>52: break
b+=''.join(ball(x,y,w,'#7cab72' if w>20 else '#1f5b3a','#3d6f43' if w>20 else 'none',2.5) for x,y,w in pts); wrap('Chlamydia trachomatis',('#efe1d2','#c9ab8d'),sh(b,op=.2))
# 13 Aquifex, 14 Rickettsia
b=''.join(line(wave(x+math.cos(math.radians(a))*l*.48,y+math.sin(math.radians(a))*l*.48,120,math.radians(a),9,2.2),'#ffcf9a',4,.8)+rod(x,y,l,54,a,'url(#c)','','#12384f',4) for x,y,l,a in ((190,150,200,-20),(270,300,230,28),(120,400,150,-65),(405,150,130,80))); wrap('Aquifex aeolicus',('#3f5566','#0f161f'),'<ellipse cx="256" cy="560" rx="330" ry="180" fill="#ff7a2e" opacity=".28" filter="url(#s)"/>'+sh(b),rg('c','#bfe9f4','#5fb0cc','#2d7a9a'))
q=random.Random(12); b='<path d="M18 240C30 80 170 16 300 32C440 50 506 170 488 300C470 430 350 500 220 486C90 470 8 380 18 240Z" fill="#cfe0ec" stroke="#6d93ad" stroke-width="5"/>'+ball(300,215,104,'#8fa9cc','#54719a',4)+ball(275,195,24,'#4c6690')+ball(335,240,18,'#4c6690'); pts=[]
while len(pts)<30:
    c=(q.uniform(60,450),q.uniform(70,450))
    if math.dist(c,(300,215))>135 and math.dist(c,(256,262))<205 and all(math.dist(c,o)>40 for o in pts): pts.append(c)
    elif q.random()<.0004: break
b+=''.join(rod(x,y,46,15,q.uniform(0,180),'#b3264d','','#6e1230',2) for x,y in pts); wrap('Rickettsia prowazekii',('#eef4f7','#b7ccd9'),sh(b,op=.2))
# 15-17 archaea
b=''
for x,y,r,a in ((215,215,112,.7),(385,390,70,2.6),(120,410,56,-.9)):
    b+=''.join(line(wave(x+r*.9*math.cos(a+k*.11),y+r*.9*math.sin(a+k*.11),r*1.5,a+k*.17,7,2.4,k),'#ffe0a3',3.4,.85) for k in range(-3,4))+ball(x,y,r,'url(#c)','#5b2350',5)
wrap('Thermococcus kodakarensis',('#7b3b45','#1d0d18'),sh(b),rg('c','#f3b6d0','#c55b93','#873364'))
b=''
for x,y,r,a in ((230,280,120,-1.0),(410,150,58,-2.2),(105,110,50,.6)):
    b+=''.join(line(wave(x+r*.92*math.cos(a+g+k*.05),y+r*.92*math.sin(a+g+k*.05),r*1.6,a+g*1.5+k*.09,6,2.6,k),'#ffd7c0',3,.85) for g in(-.28,.28) for k in range(-3,4))+ball(x,y,r,'url(#c)','#5d1c14',5)
wrap('Methanocaldococcus jannaschii',('#304a63','#0b1320'),sh(b),rg('c','#ffb8a0','#de5f45','#9b3222'))
q=random.Random(21); b=''; pts=[]
for _ in range(1500):
    a,r=q.random()*6.28,150*math.sqrt(q.random()); c=(250+r*math.cos(a),255+r*.92*math.sin(a))
    if all(math.dist(c,o)>50 for o in pts): pts.append(c)
b=''.join(ball(x,y,33,'url(#c)','#5e6a1c',4) for x,y in sorted(pts,key=lambda p:p[1]))+''.join(ball(x,y,30,'url(#c)','#5e6a1c',4) for x,y in ((440,410),(472,362),(418,460))); wrap('Methanosarcina acetivorans',('#e8ecd0','#a9b47c'),sh(b),rg('c','#eef0a8','#b9c04e','#87902c'))
# 18 Nitrosopumilus
q=random.Random(2); b=''; pts=[]
while len(pts)<24:
    c=(q.uniform(40,470),q.uniform(40,470))
    if all(math.dist(c,o)>74 for o in pts): pts.append(c)
    elif q.random()<.001: break
b=''.join(rod(x,y,74,19,q.uniform(0,180),'url(#c)','<rect x="-3" y="-9" width="6" height="18" fill="#2f5f9a" opacity=".5"/>' if q.random()<.3 else '','#1f3f73',2.5) for x,y in pts); wrap('Nitrosopumilus maritimus',('#1d6d86','#07283c'),sh(b,op=.5),rg('c','#d9ecff','#8bb9e8','#5a8cc6'))
# 19 Promethearchaeum
q=random.Random(6); b=''
def arm(x,y,a,l,w,d=0):
    p=[(x,y)]
    for i in range(7): a+=q.uniform(-.28,.28); x+=l/7*math.cos(a); y+=l/7*math.sin(a); p.append((x,y))
    o=line(p,'#2c5a4a',w+5)+line(p,'#9fd8bd',w)
    if d<2: k=p[4]; o=arm(*k,a+q.choice((-.8,.8)),l*.55,w*.8,d+1)+o
    return o
b=''.join(arm(256,262,t+q.uniform(-.2,.2),q.uniform(170,225),11) for t in [i*2*math.pi/7 for i in range(7)])+ball(256,262,72,'url(#c)','#2c5a4a',5); wrap('Promethearchaeum syntrophicum',('#e3ede6','#a3bdaf'),sh(b),rg('c','#d6f3e2','#9fd8bd','#6db595'))
# 20 Capsaspora
q=random.Random(9); b=''.join(line([(256+118*math.cos(t),256+118*math.sin(t)),(256+175*math.cos(t+.03),256+175*math.sin(t+.03)),(256+q.uniform(205,250)*math.cos(t+q.uniform(-.06,.06)),256+q.uniform(205,250)*math.sin(t))],'#6a5aa0',3.6,.9) for t in [i*2*math.pi/46 for i in range(46)])+ball(256,256,124,'url(#c)','#54448a',5)+ball(240,250,42,'#8372bd','#54448a',3)+ball(240,250,17,'#3b2c70')+''.join(ball(256+q.uniform(-85,85),256+q.uniform(-85,85),q.uniform(4,10),'#f3efff','none',0,.6) for _ in range(16)); wrap('Capsaspora owczarzaki',('#ece9f4','#bcb3d3'),sh(b),rg('c','#e2daf8','#b7a8e0','#9382c8'))
# 21 choanoflagellate
b=line(wave(256,268,250,-math.pi/2,17,2.1,0,True),'#1d6a73',7)+''.join(line([(256+u*52,262),(256+u*86,200),(256+u*102,118)],'#3a9aa2',4.4,.9) for u in [math.sin((i/14-.5)*math.pi) for i in range(15)])+'<path d="M256 252C320 252 346 306 338 362C330 420 292 446 256 448C220 446 182 420 174 362C166 306 192 252 256 252Z" fill="url(#c)" stroke="#1d6a73" stroke-width="6"/>'+ball(256,336,33,'#4aa9ae','#1d6a73',3)+ball(256,336,13,'#0f4950')+ball(298,392,14,'#e9fbfa','none',0,.7)+ball(212,398,11,'#e9fbfa','none',0,.7)+line([(256,448),(256,512)],'#1d6a73',8); wrap('Monosiga brevicollis',('#e6f1f0','#a5cac9'),sh(b),rg('c','#c8f0ec','#83cfcd','#54aeb0'))
# 22 hand stencil
q=random.Random(17); hand='<g transform="translate(256 300) rotate(-6)"><path d="M-62 150C-70 90 -84 60 -84 18C-86 -20 -78 -40 -72 -58L-100 -150C-106 -176 -74 -186 -66 -162L-40 -78L-46 -196C-46 -226 -12 -226 -10 -198L-4 -82L14 -192C20 -220 52 -212 48 -186L32 -72L70 -148C82 -170 110 -154 100 -132L68 -40C64 -18 70 -6 78 2L128 -34C150 -50 172 -26 154 -8C128 22 104 46 88 74C74 98 66 122 66 150Z" fill="{}"/></g>'
dots=''.join(ball(256+abs(q.gauss(0,1))*150*math.cos(t),250+abs(q.gauss(0,1))*150*math.sin(t),q.uniform(1,5.5),q.choice(('#8c2f16','#a53d1c','#6f2410')),'none',0,q.uniform(.25,.8)) for t in [q.random()*6.283 for _ in range(1500)])
wrap('Homo sapiens',('#dcbd90','#b08a58'),'<g filter="url(#s)"><ellipse cx="256" cy="246" rx="190" ry="196" fill="#9a3718" opacity=".78"/></g>'+dots+'<g filter="url(#g)">'+hand.format('#dec097')+'</g><g opacity=".5">'+''.join(line([(q.uniform(0,512),q.uniform(0,512)) for _ in range(1)]+[(q.uniform(0,512),q.uniform(0,512))],'#7d5a30',1,.25) for _ in range(9))+'</g>')
os.makedirs(R+'work/draw',exist_ok=True)
for k,v in S.items(): open(R+f"work/draw/{k.replace(' ','_')}.svg",'w').write(v)
print(len(S),'drawings')
