/* ---------- zoomable radial map; 1 world unit = 1 µm, so every cell is drawn at the same magnification ---------- */
const cv=document.getElementById('cv'),ctx=cv.getContext('2d'),mapEl=cv.parentElement,FONT='"Source Sans 3",system-ui,sans-serif';
let W=1,H=1,DPR=1,KF=.03,INIT=0,RAF=0,LT=0,ANIM=null,MOM=null,BUD=10,PEND=0,SEL=null,HOT=new Set(),PATH=new Set(),SUB=new Set(),COL={},LC={},BPX=0;
const VW={x:0,y:0,k:.03},VIS={r:0,b:0},SLOT=80,GAP=.9,BC=new Map();
const SLOTS=(()=>{let s=0,pv=null;for(const n of Ls){if(pv&&pv.lin!=n.lin)s+=GAP;n.s=s++;pv=n}return s+(Ls[0].lin!=pv.lin?GAP:0)})();
const RL=SLOTS*SLOT/TAU,MAXD=Math.max(...all.filter(n=>n.kids.length).map(n=>n.dep)),RG=d=>RL*Math.pow(d/(MAXD+1.25),.85),HA=.5/SLOTS*TAU;
for(const n of Ls)n.a=-PI/2+(n.s+.5)/SLOTS*TAU;
(function pos(n){if(n.kids.length){n.kids.forEach(pos);n.a=(n.kids[0].a+n.kids[n.kids.length-1].a)/2;n.r=RG(n.dep)}else n.r=RL;
 n.x=Math.cos(n.a)*n.r;n.y=Math.sin(n.a)*n.r;n.sd=hsh(n.nm);n.rf=n.q[0]=='egg'&&/zyg|mor|bla|cl/.test(n.q[2].ty)?Math.min(105,n.q[1]/2+6):30})(root);
const SECT=[];for(const n of Ls){const t=SECT[SECT.length-1];if(t&&t.lin==n.lin){t.b=n;t.n++}else SECT.push({lin:n.lin,a:n,b:n,n:1})}
const INL=all.filter(n=>n.kids.length).sort((a,b)=>b.lc-a.lc);
/* theme colours: resolve light-dark() through a probe element */
const probe=document.createElement('i');probe.style.display='none';document.body.append(probe);
const cssc=v=>{probe.style.color=`var(${v})`;return getComputedStyle(probe).color};
const rgbA=s=>s[0]=='#'?[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)):s.match(/[\d.]+/g).slice(0,3).map(Number);
const mix=(a,b,t)=>{const p=rgbA(a),q=rgbA(b);return`rgb(${p.map((v,i)=>Math.round(v+(q[i]-v)*t))})`};
function theme(){COL={bg:cssc('--bg'),tx:cssc('--ink'),mu:cssc('--mut'),ac:cssc('--eo')};for(const l in L)LC[l]={c:L[l][1],d:mix(L[l][1],COL.bg,.74)};need()}
function txw(n){if(n.tw==null){ctx.font=`600 100px ${FONT}`;n.tw=ctx.measureText(n.nm).width/100}return n.tw}
/* bitmap cache of cell fields, least recently used first */
function bmp(n,b){const key=n.id+'|'+b;let e=BC.get(key);if(e){BC.delete(key);BC.set(key,e);return e}if(BUD<=0)return null;BUD--;
 e=document.createElement('canvas');e.width=e.height=b;const c=e.getContext('2d'),sc=b/(2*n.rf);c.setTransform(sc,0,0,sc,b/2,b/2);PXU=sc;
 try{field(c,n.q,n.sd,n.rf,null)}catch(err){console.warn(n.nm,err)}
 BC.set(key,e);BPX+=b*b;while(BPX>16e6){const[k0,v0]=BC.entries().next().value;BC.delete(k0);BPX-=v0.width*v0.width}return e}
function anyBmp(n){for(const b of[512,256,128,64,32]){const e=BC.get(n.id+'|'+b);if(e)return e}return null}
const dim=n=>SEL&&!PATH.has(n)&&!SUB.has(n);
function draw(){
 const c=ctx,k=VW.k,ox=W/2-VW.x*k,oy=H/2-VW.y*k,zf=Math.min(2,Math.max(1,Math.pow(k/KF,.25)));
 const X0=-ox/k,Y0=-oy/k,X1=(W-ox)/k,Y1=(H-oy)/k,wt=()=>c.setTransform(DPR*k,0,0,DPR*k,DPR*ox,DPR*oy);
 c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,cv.width,cv.height);wt();
 for(const s of SECT){c.beginPath();c.arc(0,0,RL+80,s.a.a-HA*1.3,s.b.a+HA*1.3);c.arc(0,0,RL*.14,s.b.a+HA*1.3,s.a.a-HA*1.3,true);c.closePath();c.fillStyle=LC[s.lin].c;c.globalAlpha=.075;c.fill()}
 c.globalAlpha=1;c.lineCap='round';c.lineJoin='round';
 const pass=hl=>{for(const n of all){const p=n.par;if(!p)continue;const on=!!(SEL&&(PATH.has(n)||SUB.has(n)));if(on!=hl)continue;
  const qx=Math.cos(n.a)*p.r,qy=Math.sin(n.a)*p.r,pd=p.r*(1-Math.cos(Math.min(PI,Math.abs(n.a-p.a))/2))+60;
  if(Math.max(p.x,qx,n.x)+pd<X0||Math.min(p.x,qx,n.x)-pd>X1||Math.max(p.y,qy,n.y)+pd<Y0||Math.min(p.y,qy,n.y)-pd>Y1)continue;
  c.beginPath();c.arc(0,0,p.r,p.a,n.a,n.a<p.a);c.lineTo(n.x,n.y);c.strokeStyle=SEL&&!on?LC[n.lin].d:LC[n.lin].c;
  c.lineWidth=((.6+.22*Math.sqrt(n.lc))*zf+(PATH.has(n)?1.8:0))/k;c.stroke()}};
 pass(false);if(SEL)pass(true);
 c.setTransform(DPR,0,0,DPR,0,0);PEND=0;
 for(const n of HOT){const sx=n.x*k+ox,sy=n.y*k+oy,r=Math.max(n.rf*k+6,7);if(sx<-r||sx>W+r||sy<-r||sy>H+r)continue;
  c.beginPath();c.arc(sx,sy,r,0,TAU);c.fillStyle=COL.ac;c.globalAlpha=.28;c.fill();c.globalAlpha=1;c.lineWidth=2;c.strokeStyle=COL.ac;c.stroke()}
 for(const n of all){const rs=n.rf*k,sx=n.x*k+ox,sy=n.y*k+oy;if(sx+rs<0||sx-rs>W||sy+rs<0||sy-rs>H)continue;
  const lc=LC[n.lin],dm=dim(n);c.globalAlpha=dm?.45:1;
  if(rs<2.4){c.beginPath();c.arc(sx,sy,Math.max(n===root?3:1.5,rs),0,TAU);c.fillStyle=dm?lc.d:lc.c;c.fill()}
  else{if(rs<12){c.beginPath();c.arc(sx,sy,rs,0,TAU);c.fillStyle=TINT[n.lin];c.fill()}
   else{const dp=rs*2*DPR;if(dp<=512){let b=32;while(b<dp)b*=2;let im=bmp(n,b);if(!im){PEND=1;im=anyBmp(n)}
     if(im)c.drawImage(im,sx-rs,sy-rs,rs*2,rs*2);else{c.beginPath();c.arc(sx,sy,rs,0,TAU);c.fillStyle=TINT[n.lin];c.fill()}}
    else{c.save();c.setTransform(DPR*k,0,0,DPR*k,DPR*sx,DPR*sy);PXU=k*DPR;try{field(c,n.q,n.sd,n.rf,null)}catch(err){}c.restore()}}
   c.beginPath();c.arc(sx,sy,rs,0,TAU);c.lineWidth=rs<12?1.2:1.6;c.strokeStyle=lc.c;c.stroke()}}
 c.globalAlpha=1;
 if(SEL){const sx=SEL.x*k+ox,sy=SEL.y*k+oy,r=Math.max(SEL.rf*k,5)+3;c.beginPath();c.arc(sx,sy,r,0,TAU);c.lineWidth=3;c.strokeStyle=COL.ac;c.stroke()}
 /* leaf names run outward along the ray, scaled with the map until they reach 22 px */
 const fs=Math.min(15,22/k);
 if(fs*k>=6.5){wt();c.font=`600 ${fs}px ${FONT}`;c.textBaseline='middle';c.lineWidth=fs*.3;
  for(const n of Ls){const sx=n.x*k+ox,sy=n.y*k+oy,m=(txw(n)*fs+n.rf+10)*k;if(sx<-m||sx>W+m||sy<-m||sy>H+m)continue;
   const lf=Math.cos(n.a)<0;c.save();c.rotate(n.a);c.translate(n.r+n.rf+6,0);if(lf){c.rotate(PI);c.textAlign='right'}else c.textAlign='left';
   c.strokeStyle=COL.bg;c.strokeText(n.nm,0,0);c.fillStyle=dim(n)?COL.mu:COL.tx;c.fillText(n.nm,0,0);c.restore()}}
 /* branch-point names: fixed size, bigger lineages first, never overlapping */
 c.setTransform(DPR,0,0,DPR,0,0);c.textBaseline='middle';c.textAlign='center';c.lineWidth=3.5;c.strokeStyle=COL.bg;
 const put=[],fits=r=>{for(const q of put)if(r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])return false;put.push(r);return true};
 if(k<KF*3.2){c.font=`700 11.5px ${FONT}`;for(const s of SECT){if(s.n<3)continue;const a=(s.a.a+s.b.a)/2,t=L[s.lin][0],w=c.measureText(t).width+6,sx=Math.min(W-w/2-2,Math.max(w/2+2,Math.cos(a)*((RL+120)*k+w/2)+ox)),sy=Math.min(H-10,Math.max(10,Math.sin(a)*((RL+120)*k+10)+oy));
  if(fits([sx-w/2,sy-8,sx+w/2,sy+8])){c.fillStyle=s.lin=='r'?COL.mu:LC[s.lin].c;c.strokeText(t,sx,sy);c.fillText(t,sx,sy)}}}
 const seen=new Set();let cnt=0;
 const mlc=Math.max(1,14*KF/k);for(const n of SEL&&SEL.kids.length?[...path(SEL).reverse(),...INL]:INL){if(seen.has(n)||cnt>44||(n.lc<mlc&&!PATH.has(n)))continue;seen.add(n);
  const sx=n.x*k+ox,sy=n.y*k+oy,rs=n.rf*k;if(sx<-60||sx>W+60||sy<-30||sy>H+30)continue;
  const big=n===SEL||PATH.has(n),f=big?12.5:11.5,w=txw(n)*f+6,lx=rs>15?sx:sx+rs+4+w/2,ly=rs>15?sy+rs+10:sy;
  if(!fits([lx-w/2,ly-8,lx+w/2,ly+8]))continue;cnt++;c.font=`${big?700:600} ${f}px ${FONT}`;c.fillStyle=dim(n)?COL.mu:COL.tx;c.strokeText(n.nm,lx,ly);c.fillText(n.nm,lx,ly)}
}
/* ---------- animation ---------- */
function need(){if(!RAF)RAF=requestAnimationFrame(frame)}
function frame(t){RAF=0;const dt=LT?Math.min(50,t-LT):16;LT=t;let more=false;
 if(ANIM){if(ANIM(t))more=true;else ANIM=null}
 if(MOM){VW.x-=MOM.vx*dt/VW.k;VW.y-=MOM.vy*dt/VW.k;const f=Math.pow(.93,dt/16);MOM.vx*=f;MOM.vy*=f;if(Math.hypot(MOM.vx,MOM.vy)<.02)MOM=null;else more=true}
 clampV();BUD=10;if(mapEl.offsetParent)draw();if(more||PEND)need();else LT=0}
const kMin=()=>KF*.5,kMax=30;
function clampV(){VW.k=Math.min(kMax,Math.max(kMin(),VW.k));const m=RL+700,d=Math.hypot(VW.x,VW.y);if(d>m){VW.x*=m/d;VW.y*=m/d}}
const vis=()=>[W-VIS.r,H-VIS.b];
/* smooth zoom-and-pan (van Wijk & Nuij) between two views given as visible centre + visible width */
function flyTo(x,y,k,ms){MOM=null;const[vw,vh]=vis(),s=Math.min(vw,vh),k0=VW.k,u0=[VW.x-VIS.r/2/k0,VW.y-VIS.b/2/k0,s/k0],u1=[x,y,s/k],rho=1.4,dx=u1[0]-u0[0],dy=u1[1]-u0[1],d2=dx*dx+dy*dy,d1=Math.sqrt(d2);
 let f,S;if(d1<1e-6){S=Math.log(u1[2]/u0[2])/rho;f=t=>[u0[0],u0[1],u0[2]*Math.exp(rho*t*S)]}
 else{const b=(w0,w1,sg)=>(w1*w1-w0*w0+sg*rho**4*d2)/(2*(sg>0?w0:w1)*rho*rho*d1),r=v=>Math.log(Math.sqrt(v*v+1)-v),r0=r(b(u0[2],u1[2],1)),r1=r(b(u0[2],u1[2],-1));
  S=(r1-r0)/rho;f=t=>{const q=t*S,c0=Math.cosh(r0),u=u0[2]/(rho*rho*d1)*(c0*Math.tanh(rho*q+r0)-Math.sinh(r0));return[u0[0]+u*dx,u0[1]+u*dy,u0[2]*c0/Math.cosh(rho*q+r0)]}}
 const dur=ms??Math.min(1500,Math.max(380,Math.abs(S)*700)),t0=performance.now();
 ANIM=t=>{let p=Math.min(1,(t-t0)/dur);p=p<.5?2*p*p:1-(-2*p+2)**2/2;const v=f(p);VW.k=s/v[2];VW.x=v[0]+VIS.r/2/VW.k;VW.y=v[1]+VIS.b/2/VW.k;return p<1};need()}
const fitK=()=>{const[vw,vh]=vis();return Math.min(vw,vh)/2/(RL+300)};
function fit(ms){KF=fitK();flyTo(0,0,KF,ms)}
function showNode(n,ms){const[vw,vh]=vis();flyTo(n.x,n.y,Math.min(kMax,.15*Math.min(vw,vh)/n.rf),ms)}
function fitBox(ns){let a=1e9,b=1e9,c=-1e9,d=-1e9;for(const n of ns){a=Math.min(a,n.x-n.rf);b=Math.min(b,n.y-n.rf);c=Math.max(c,n.x+n.rf);d=Math.max(d,n.y+n.rf)}
 const[vw,vh]=vis();flyTo((a+c)/2,(b+d)/2,Math.min(kMax,Math.min(vw/(c-a+160),vh/(d-b+160))))}
function flyLin(l){const s=SECT.filter(q=>q.lin==l).sort((p,q)=>q.n-p.n)[0];if(!s)return fitBox(all.filter(n=>n.lin==l));const a0=s.a.a,a1=s.b.a;fitBox(all.filter(n=>n.lin==l&&n.a>=a0-1e-9&&n.a<=a1+1e-9))}
function setSel(n){SEL=n;PATH=new Set(n?path(n):[]);SUB=new Set();if(n)(function d(q){for(const z of q.kids){SUB.add(z);d(z)}})(n);need()}
function markSet(a){HOT=new Set(a);need()}
function zoomAt(px,py,f,anim){const k=VW.k,nk=Math.min(kMax,Math.max(kMin(),k*f)),wx=(px-W/2)/k+VW.x,wy=(py-H/2)/k+VW.y,tx=wx-(px-W/2)/nk,ty=wy-(py-H/2)/nk;
 if(anim)flyTo(tx-VIS.r/2/nk,ty-VIS.b/2/nk,nk,320);else{VW.k=nk;VW.x=tx;VW.y=ty;need()}}
/* ---------- input: drag, pinch, wheel, tap, double tap ---------- */
function hit(px,py){const k=VW.k,ox=W/2-VW.x*k,oy=H/2-VW.y*k;let best=null,bs=1e9;
 for(const n of all){const d=Math.hypot(px-(n.x*k+ox),py-(n.y*k+oy)),rr=Math.max(n.rf*k,15);if(d<rr&&d/rr<bs){bs=d/rr;best=n}}if(best)return best;
 const fs=Math.min(15,22/k);if(fs*k<6.5)return null;const wx=(px-ox)/k,wy=(py-oy)/k,r=Math.hypot(wx,wy);let a=Math.atan2(wy,wx);if(a<-PI/2)a+=TAU;
 for(const n of Ls){if(Math.abs(a-n.a)*r<fs*.8&&r>RL&&r<RL+n.rf+10+txw(n)*fs)return n}return null}
const PT=new Map();let GS=null,TAP=null;
const rel=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const p=rel(e);PT.set(e.pointerId,p);MOM=null;ANIM=null;
 if(PT.size==1)GS={t:performance.now(),p0:p,last:p,lt:performance.now(),vx:0,vy:0,moved:0,multi:0};
 else if(PT.size==2){const[a,b]=[...PT.values()];GS.multi=1;GS.d0=Math.hypot(a[0]-b[0],a[1]-b[1]);GS.k0=VW.k;const mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;GS.w=[(mx-W/2)/VW.k+VW.x,(my-H/2)/VW.k+VW.y]}});
cv.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId)||!GS)return;const p=rel(e),q=PT.get(e.pointerId);PT.set(e.pointerId,p);
 if(PT.size==1&&!GS.multi){const dx=p[0]-q[0],dy=p[1]-q[1];VW.x-=dx/VW.k;VW.y-=dy/VW.k;GS.moved+=Math.abs(dx)+Math.abs(dy);
  const t=performance.now(),dt=Math.max(1,t-GS.lt);GS.vx=GS.vx*.6+dx/dt*.4;GS.vy=GS.vy*.6+dy/dt*.4;GS.lt=t;need()}
 else if(PT.size==2){const[a,b]=[...PT.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),mx=(a[0]+b[0])/2,my=(a[1]+b[1])/2;
  VW.k=Math.min(kMax,Math.max(kMin(),GS.k0*d/GS.d0));VW.x=GS.w[0]-(mx-W/2)/VW.k;VW.y=GS.w[1]-(my-H/2)/VW.k;GS.moved=99;need()}});
function up(e){if(!PT.has(e.pointerId))return;const p=PT.get(e.pointerId);PT.delete(e.pointerId);if(!GS)return;
 if(PT.size==1){const[q]=[...PT.values()];GS.multi=1;return}if(PT.size)return;
 const t=performance.now();
 if(!GS.multi&&GS.moved<10&&t-GS.t<450){if(TAP&&t-TAP.t<320&&Math.hypot(p[0]-TAP.p[0],p[1]-TAP.p[1])<36){clearTimeout(TAP.h);TAP=null;zoomAt(p[0],p[1],2.6,1)}
  else{const tp={t,p,h:setTimeout(()=>{TAP=null;const n=hit(p[0],p[1]);if(n)pick(n,0)},260)};TAP=tp}}
 else if(!GS.multi&&t-GS.lt<80&&Math.hypot(GS.vx,GS.vy)>.12){MOM={vx:GS.vx,vy:GS.vy};need()}GS=null}
cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
cv.addEventListener('wheel',e=>{e.preventDefault();const p=rel(e);zoomAt(p[0],p[1],Math.exp(-e.deltaY*(e.ctrlKey?.01:.0016)))},{passive:false});
addEventListener('keydown',e=>{if(!mapEl.offsetParent||/INPUT|TEXTAREA/.test(document.activeElement.tagName))return;const[vw,vh]=vis(),k=e.key;
 if(k=='+'||k=='=')zoomAt(vw/2,vh/2,1.6,1);else if(k=='-')zoomAt(vw/2,vh/2,1/1.6,1);else if(k=='0')fit();
 else if(k.startsWith('Arrow')){const s=120/VW.k;VW.x+=k=='ArrowLeft'?-s:k=='ArrowRight'?s:0;VW.y+=k=='ArrowUp'?-s:k=='ArrowDown'?s:0;need()}else return;e.preventDefault()});
new ResizeObserver(()=>{const r=mapEl.getBoundingClientRect();if(r.width<2)return;const wasFit=Math.abs(VW.k-KF)<KF*.02;W=r.width;H=r.height;DPR=Math.min(devicePixelRatio||1,2.5);
 cv.width=Math.round(W*DPR);cv.height=Math.round(H*DPR);KF=fitK();if(!INIT||wasFit){VW.k=KF;VW.x=VIS.r/2/KF;VW.y=VIS.b/2/KF;INIT=1}need()}).observe(mapEl);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
document.fonts&&document.fonts.ready.then(()=>{for(const n of all)n.tw=null;need()});
