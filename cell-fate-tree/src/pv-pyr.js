/* ---------- the pyramid: a top-down tree, the zygote at the apex and every end state along the base ---------- */
const PY={cv:document.getElementById('cvp'),W:1,H:1,KF:.01,init:0,anim:null,mom:null};PY.c=PY.cv.getContext('2d');
/* the first DS decisions get tall rows and are pulled toward the axis, so the early embryo forms the apex;
   below that every branch point sits over the middle of its own adult cells */
const DS=12,PLU=1150,PLH=320,pyY=d=>d<=DS?d*PLU:DS*PLU+(d-DS)*PLH,PB=pyY(MAXD+1),PW=SLOTS*SLOT,PV={x:0,y:PB/2,k:.01};
const sx0=s=>(s+.5)*SLOT-PW/2;
for(const n of all){const xt=sx0((n.s0+n.s1)/2);n.px=n.kids.length?Math.min(sx0(n.s1),Math.max(sx0(n.s0),xt*Math.min(1,n.dep/DS))):xt;n.py=n.kids.length?pyY(n.dep):PB}
/* a link bends within one row below its parent, then (for an adult cell) drops straight to the base, so links never cross */
const pyEnd=n=>n.kids.length?n.py:Math.min(n.py,pyY(n.par.dep+1));
function pyEdge(c,n){const p=n.par,ye=pyEnd(n),ym=(p.py+ye)/2;c.moveTo(p.px,p.py);if(Math.abs(n.px-p.px)<.5)c.lineTo(n.px,ye);else c.bezierCurveTo(p.px,ym,n.px,ym,n.px,ye);if(ye<n.py)c.lineTo(n.px,n.py)}
PY.epts=n=>{const p=n.par,ye=pyEnd(n),ym=(p.py+ye)/2,o=[];for(let i=0;i<=16;i++){const t=i/16,u=1-t,a=u*u*u,b=3*u*u*t,q=3*u*t*t,d=t*t*t;o.push([(a+b)*p.px+(q+d)*n.px,a*p.py+(b+q)*ym+d*ye])}if(ye<n.py)o.push([n.px,n.py]);return o};
/* each lineage's tint follows its own outline: the leftmost and rightmost cell on every level, plus the drops to the base */
for(const s of SECT){const lo=new Map(),hi=new Map(),add=(d,x)=>{lo.set(d,Math.min(lo.get(d)??1e9,x));hi.set(d,Math.max(hi.get(d)??-1e9,x))};
 for(const n of all){if(n.lin!=s.lin||n.s0<s.a.s||n.s1>s.b.s)continue;if(n.kids.length)add(n.dep,n.px);else for(let d=n.par.dep+1;d<=MAXD+1;d++)add(d,n.px)}
 const ds=[...lo.keys()].sort((a,b)=>a-b),d0=ds[0],top=pyY(d0)-150;
 s.poly=[[lo.get(d0)-90,top],...ds.map(d=>[lo.get(d)-(d>MAXD?50:90),d>MAXD?PB+90:pyY(d)]),...ds.slice().reverse().map(d=>[hi.get(d)+(d>MAXD?50:90),d>MAXD?PB+90:pyY(d)]),[hi.get(d0)+90,top]];
 s.lx=(lo.get(d0)+hi.get(d0))/2;s.ly=top;let x0=1e9,x1=-1e9;for(const q of s.poly){x0=Math.min(x0,q[0]);x1=Math.max(x1,q[0])}s.bx=[x0,x1]}
PY.draw=function(){const c=PY.c,W=PY.W,H=PY.H,k=PV.k,ox=W/2-PV.x*k,oy=H/2-PV.y*k,zf=Math.min(2,Math.max(1,Math.pow(k/PY.KF,.25)));
 const X0=-ox/k,Y0=-oy/k,X1=(W-ox)/k,Y1=(H-oy)/k;
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,PY.cv.width,PY.cv.height);c.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);
 /* a tinted column for each lineage, from where the lineage starts down to the base */
 for(const s of SECT){if(s.bx[1]<X0||s.bx[0]>X1||PB+90<Y0||s.ly>Y1)continue;
  c.beginPath();c.moveTo(s.poly[0][0],s.poly[0][1]);for(const q of s.poly)c.lineTo(q[0],q[1]);c.closePath();c.globalAlpha=.075;c.fillStyle=LC[s.lin].c;c.fill()}
 c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';
 const pass=hl=>{for(const n of all){const p=n.par;if(!p)continue;const on=!!(SEL&&(PATH.has(n)||SUB.has(n)));if(on!=hl)continue;
  if(Math.max(p.px,n.px)+60<X0||Math.min(p.px,n.px)-60>X1||n.py+60<Y0||p.py-60>Y1)continue;
  c.beginPath();pyEdge(c,n);c.strokeStyle=SEL&&!on?LC[n.lin].d:LC[n.lin].c;c.lineWidth=((.6+.22*Math.sqrt(n.lc))*zf+(PATH.has(n)?1.8:0))/k;c.stroke()}};
 pass(false);if(SEL)pass(true);
 c.setTransform(DPR,0,0,DPR,0,0);
 for(const n of HOT){const sx=n.px*k+ox,sy=n.py*k+oy,r=Math.max(n.rf*k+6,7);if(sx<-r||sx>W+r||sy<-r||sy>H+r)continue;hotRing(c,sx,sy,r,1)}
 for(const n of all){const rs=n.rf*k,sx=n.px*k+ox,sy=n.py*k+oy;if(sx+rs<0||sx-rs>W||sy+rs<0||sy-rs>H)continue;sprite(c,n,sx,sy,rs,1)}
 c.globalAlpha=1;if(SEL)selRing(c,SEL.px*k+ox,SEL.py*k+oy,Math.max(SEL.rf*k,5)+3);
 if(MARB&&MARB.v===PY)marble(c,MARB.x*k+ox,MARB.y*k+oy,Math.max(7,Math.min(40,24*k)));
 /* names of the end states hang below the base: wrapped when there is room, otherwise turned on their side */
 const sw=SLOT*k,by=(PB+38)*k+oy;
 if(sw>=11&&by<H+4){if(sw>=64){const fs=Math.min(14,Math.max(11.5,sw/7));c.font=MC.font=`600 ${fs}px ${FONT}`;c.textAlign='center';c.textBaseline='top';c.lineWidth=3;
   for(const n of Ls){const sx=n.px*k+ox;if(sx<-sw||sx>W+sw)continue;wrap(n.nm,sw-8).forEach((t,i)=>halo(c,t,sx,by+i*fs*1.15,dim(n)?COL.mu:COL.tx))}}
  else{const fs=Math.min(13,sw*.8);c.font=`600 ${fs}px ${FONT}`;c.textAlign='left';c.textBaseline='middle';c.lineWidth=fs*.28;
   for(const n of Ls){const sx=n.px*k+ox;if(sx<-sw||sx>W+sw)continue;c.save();c.translate(sx,by);c.rotate(PI/2);halo(c,n.nm,0,0,dim(n)?COL.mu:COL.tx);c.restore()}}}
 /* lineage names over their columns, then branch points: bigger branches first, never overlapping */
 const fits=placer();c.textBaseline='middle';c.lineWidth=3.5;c.textAlign='center';
 if(k<PY.KF*3.2){c.font=`700 11.5px ${FONT}`;for(const s of SECT){if(s.n<3)continue;const t=L[s.lin][0],w=c.measureText(t).width+6,sy=s.ly*k+oy-10;
   const sx=Math.min(W-VIS.r-w/2-2,Math.max(w/2+2,s.lx*k+ox));if(sy<10||sy>H-10||s.bx[0]*k+ox>W||s.bx[1]*k+ox<0)continue;
   if(fits([sx-w/2,sy-8,sx+w/2,sy+8]))halo(c,t,sx,sy,s.lin=='r'?COL.mu:LC[s.lin].c)}}
 const mlc=Math.max(1,14*PY.KF/k),seen=new Set(),pa=JR.on?JR.steps[JR.i-1]:null,ALT=new Set(pa?pa.kids:[]);let cnt=0;
 for(const n of SEL?[...path(SEL).reverse(),...ALT,...INL]:INL){if(seen.has(n)||!n.kids.length||cnt>44||(n.lc<mlc&&!PATH.has(n)&&!ALT.has(n)))continue;seen.add(n);
  const sx=n.px*k+ox,sy=n.py*k+oy,rs=n.rf*k;if(sx<-200||sx>W+200||sy<-30||sy>H+30)continue;
  const big=n===SEL||PATH.has(n),f=big?12.5:11.5,w=txw(n)*f+6,up=rs>6,ly=up?sy-rs-11:sy,RE=W-VIS.r-(VIS.r?6:58),key=n===SEL||(JR.on&&n===JR.steps[JR.i]);let lx=up?sx:sx+rs+4+w/2;
  if(up){if(sx>0&&sx<RE)lx=Math.min(RE-w/2,Math.max(w/2+2,lx))}else if(lx+w/2>RE){const l2=sx-rs-4-w/2;if(l2-w/2>=2)lx=l2;else if(key)lx=Math.max(w/2+2,RE-w/2);else continue}
  if(!fits([lx-w/2,ly-8,lx+w/2,ly+8]))continue;cnt++;c.font=`${big?700:600} ${f}px ${FONT}`;halo(c,n.nm,lx,ly,dim(n)?COL.mu:COL.tx)}};
PY.step=dt=>{let more=false;if(PY.anim){if(PY.anim(performance.now()))more=true;else PY.anim=null}
 const m=PY.mom;if(m){PV.x-=m.vx*dt/PV.k;PV.y-=m.vy*dt/PV.k;const f=Math.pow(.93,dt/16);m.vx*=f;m.vy*=f;if(Math.hypot(m.vx,m.vy)<.02)PY.mom=null;else more=true}
 pyClamp();return more};
const pkMin=()=>PY.KF*.5;
function pyClamp(){PV.k=Math.min(30,Math.max(pkMin(),PV.k));PV.x=Math.min(PW/2+600,Math.max(-PW/2-600,PV.x));PV.y=Math.min(PB+1400,Math.max(-700,PV.y))}
/* smooth zoom-and-pan (van Wijk & Nuij) to a visible centre and scale */
function pyFly(x,y,k,ms){PY.mom=null;const vw=PY.W-VIS.r,vh=PY.H-VIS.b,s=Math.min(vw,vh),k0=PV.k,u0=[PV.x-VIS.r/2/k0,PV.y-VIS.b/2/k0,s/k0],u1=[x,y,s/k],rho=1.4,dx=u1[0]-u0[0],dy=u1[1]-u0[1],d2=dx*dx+dy*dy,d1=Math.sqrt(d2);
 let f,S;if(d1<1e-6){S=Math.log(u1[2]/u0[2])/rho;f=t=>[u0[0],u0[1],u0[2]*Math.exp(rho*t*S)]}
 else{const b=(w0,w1,sg)=>(w1*w1-w0*w0+sg*rho**4*d2)/(2*(sg>0?w0:w1)*rho*rho*d1),r=v=>Math.log(Math.sqrt(v*v+1)-v),r0=r(b(u0[2],u1[2],1)),r1=r(b(u0[2],u1[2],-1));
  S=(r1-r0)/rho;f=t=>{const q=t*S,c0=Math.cosh(r0),u=u0[2]/(rho*rho*d1)*(c0*Math.tanh(rho*q+r0)-Math.sinh(r0));return[u0[0]+u*dx,u0[1]+u*dy,u0[2]*c0/Math.cosh(rho*q+r0)]}}
 const dur=Math.max(1,ms??Math.min(1500,Math.max(380,Math.abs(S)*700))),t0=performance.now();
 PY.anim=t=>{let p=Math.min(1,(t-t0)/dur);p=p<.5?2*p*p:1-(-2*p+2)**2/2;const v=f(p);PV.k=s/v[2];PV.x=v[0]+VIS.r/2/PV.k;PV.y=v[1]+VIS.b/2/PV.k;return p<1};PY.need()}
PY.fitK=()=>Math.min((PY.W-VIS.r)/(PW+600),(PY.H-VIS.b)/(PB+1500));
PY.fit=ms=>{PY.KF=PY.fitK();pyFly(0,PB/2+300,PY.KF,ms)};
PY.show=(n,ms)=>pyFly(n.px,n.py,Math.min(30,.15*Math.min(PY.W-VIS.r,PY.H-VIS.b)/n.rf),ms);
PY.box=(ns,cap,ms)=>{let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const n of ns){a=Math.min(a,n.px-n.rf);b=Math.min(b,n.py-n.rf);c=Math.max(c,n.px+n.rf);d=Math.max(d,n.py+n.rf)}
 pyFly((a+c)/2,(b+d)/2,Math.min(cap||30,Math.min((PY.W-VIS.r-110)/(c-a+60),(PY.H-VIS.b-90)/(d-b+60))),ms)};
PY.lin=l=>{const s=SECT.filter(q=>q.lin==l).sort((p,q)=>q.n-p.n)[0];if(s)PY.box(all.filter(n=>n.lin==l&&n.s0>=s.a.s&&n.s1<=s.b.s))};
PY.ensure=n=>{const k=PV.k,sx=PY.W/2+(n.px-PV.x)*k,sy=PY.H/2+(n.py-PV.y)*k,m=30;if(sx<m||sy<m||sx>PY.W-VIS.r-m||sy>PY.H-VIS.b-m)pyFly(n.px,n.py,PV.k)};
PY.track=n=>PY.box([n.par,n],1.3,700);
PY.scr=n=>[PY.W/2+(n.px-PV.x)*PV.k,PY.H/2+(n.py-PV.y)*PV.k];
function pyZoomAt(px,py,f,anim){const k=PV.k,nk=Math.min(30,Math.max(pkMin(),k*f)),wx=(px-PY.W/2)/k+PV.x,wy=(py-PY.H/2)/k+PV.y,tx=wx-(px-PY.W/2)/nk,ty=wy-(py-PY.H/2)/nk;
 if(anim)pyFly(tx-VIS.r/2/nk,ty-VIS.b/2/nk,nk,320);else{PV.k=nk;PV.x=tx;PV.y=ty;PY.need()}}
PY.zoom=f=>pyZoomAt((PY.W-VIS.r)/2,(PY.H-VIS.b)/2,f,1);
PY.hit=(px,py)=>{const k=PV.k,ox=PY.W/2-PV.x*k,oy=PY.H/2-PV.y*k;let best=null,bs=1e9;
 for(const n of all){const d=Math.hypot(px-(n.px*k+ox),py-(n.py*k+oy)),rr=Math.max(n.rf*k,15);if(d<rr&&d/rr<bs){bs=d/rr;best=n}}if(best)return best;
 const sw=SLOT*k,by=(PB+38)*k+oy;if(sw<11||py<by-4)return null;
 for(const n of Ls){const sx=n.px*k+ox;if(Math.abs(px-sx)<sw/2)return py<by+(sw>=64?56:txw(n)*Math.min(13,sw*.8)+6)?n:null}return null};
PY.resize=(w,h)=>{const wasFit=Math.abs(PV.k-PY.KF)<PY.KF*.02;PY.W=w;PY.H=h;PY.cv.width=Math.round(w*DPR);PY.cv.height=Math.round(h*DPR);PY.KF=PY.fitK();
 if(!PY.init||wasFit){PV.k=PY.KF;PV.x=VIS.r/2/PY.KF;PV.y=PB/2+300+VIS.b/2/PY.KF;PY.init=1}PY.need()};
loop(PY);
/* input: drag with momentum, pinch, wheel, tap, double tap */
{const cv=PY.cv,PT=new Map();let gs=null,tap=null;const rel=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const p=rel(e);PT.set(e.pointerId,p);PY.mom=null;PY.anim=null;stopJourney(1);
  if(PT.size==1)gs={t:performance.now(),lt:performance.now(),vx:0,vy:0,moved:0,multi:0};
  else if(PT.size==2&&gs){const[a,b]=[...PT.values()];gs.multi=1;gs.d0=Math.hypot(a[0]-b[0],a[1]-b[1]);gs.k0=PV.k;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;gs.w=[(mx-PY.W/2)/PV.k+PV.x,(my-PY.H/2)/PV.k+PV.y]}});
 cv.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId)||!gs)return;const p=rel(e),q=PT.get(e.pointerId);PT.set(e.pointerId,p);
  if(PT.size==1&&!gs.multi){const dx=p[0]-q[0],dy=p[1]-q[1];PV.x-=dx/PV.k;PV.y-=dy/PV.k;gs.moved+=Math.abs(dx)+Math.abs(dy);
   const t=performance.now(),dt=Math.max(1,t-gs.lt);gs.vx=gs.vx*.6+dx/dt*.4;gs.vy=gs.vy*.6+dy/dt*.4;gs.lt=t;PY.need()}
  else if(PT.size==2){const[a,b]=[...PT.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
   PV.k=Math.min(30,Math.max(pkMin(),gs.k0*d/gs.d0));PV.x=gs.w[0]-(mx-PY.W/2)/PV.k;PV.y=gs.w[1]-(my-PY.H/2)/PV.k;gs.moved=99;PY.need()}});
 const up=e=>{if(!PT.has(e.pointerId))return;const p=PT.get(e.pointerId);PT.delete(e.pointerId);if(!gs)return;if(PT.size){gs.multi=1;return}
  const t=performance.now();
  if(!gs.multi&&gs.moved<10&&t-gs.t<450){if(tap&&t-tap.t<320&&Math.hypot(p[0]-tap.p[0],p[1]-tap.p[1])<36){clearTimeout(tap.h);tap=null;pyZoomAt(p[0],p[1],2.6,1)}
   else tap={t,p,h:setTimeout(()=>{tap=null;const n=PY.hit(p[0],p[1]);if(n)pick(n,0)},260)}}
  else if(!gs.multi&&t-gs.lt<80&&Math.hypot(gs.vx,gs.vy)>.12){PY.mom={vx:gs.vx,vy:gs.vy};PY.need()}gs=null};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();stopJourney(1);const p=rel(e);pyZoomAt(p[0],p[1],Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)))},{passive:false})}
PY.key=k=>{const vw=PY.W-VIS.r,vh=PY.H-VIS.b;if(k=='+'||k=='=')pyZoomAt(vw/2,vh/2,1.6,1);else if(k=='-')pyZoomAt(vw/2,vh/2,1/1.6,1);else if(k=='0')PY.fit();
 else if(k.startsWith('Arrow')){const s=120/PV.k;PV.x+=k=='ArrowLeft'?-s:k=='ArrowRight'?s:0;PV.y+=k=='ArrowUp'?-s:k=='ArrowDown'?s:0;PY.need()}else return 0;return 1};
