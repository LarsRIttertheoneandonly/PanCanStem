/* ---------- shared by the pyramid and the 3D view; 1 world unit = 1 µm, so every cell is drawn at the same magnification ---------- */
const FONT='"Source Sans 3",system-ui,sans-serif',SLOT=80,GAP=.9,BC=new Map(),VIS={r:0,b:0},MC=document.createElement('canvas').getContext('2d');
let SEL=null,HOT=new Set(),PATH=new Set(),SUB=new Set(),COL={},LC={},BPX=0,BUD=10,PEND=0,DPR=Math.min(devicePixelRatio||1,2.5),AV=null,MARB=null,TICK=null;
/* adult cells get one slot each, in tree order, with a gap wherever the lineage changes */
const SLOTS=(()=>{let s=0,pv=null;for(const n of Ls){if(pv&&pv.lin!=n.lin)s+=GAP;n.s=s++;pv=n}return s})();
const MAXD=Math.max(...all.filter(n=>n.kids.length).map(n=>n.dep));
all.forEach((n,i)=>n.i=i);
(function span(n){if(n.kids.length){n.kids.forEach(span);const a=n.kids[0],b=n.kids[n.kids.length-1];n.s0=a.s0;n.s1=b.s1;n.sc=(a.sc+b.sc)/2}else n.s0=n.s1=n.sc=n.s;
 n.sd=hsh(n.nm);n.rf=n.q[0]=='egg'&&/zyg|mor|bla|cl/.test(n.q[2].ty)?Math.min(105,n.q[1]/2+6):30})(root);
/* runs of neighbouring adult cells that share a lineage, and the depth where each run's lineage starts */
const SECT=[];for(const n of Ls){const t=SECT[SECT.length-1];if(t&&t.lin==n.lin){t.b=n;t.n++}else SECT.push({lin:n.lin,a:n,b:n,n:1})}
for(const s of SECT){let d=99;for(const n of all)if(n.lin==s.lin&&n.s0>=s.a.s&&n.s1<=s.b.s&&n.dep<d)d=n.dep;s.d=d==99?MAXD:d}
const INL=all.filter(n=>n.kids.length).sort((a,b)=>b.lc-a.lc);
/* theme colours: resolve light-dark() through a probe element */
const probe=document.createElement('i');probe.style.display='none';document.body.append(probe);
const cssc=v=>{probe.style.color=`var(${v})`;return getComputedStyle(probe).color};
const rgbA=s=>s[0]=='#'?[1,3,5].map(i=>parseInt(s.slice(i,i+2),16)):s.match(/[\d.]+/g).slice(0,3).map(Number);
const mix=(a,b,t)=>{const p=rgbA(a),q=rgbA(b);return`rgb(${p.map((v,i)=>Math.round(v+(q[i]-v)*t))})`};
function theme(){COL={bg:cssc('--bg'),tx:cssc('--ink'),mu:cssc('--mut'),ac:cssc('--eo')};for(const l in L)LC[l]={c:L[l][1],d:mix(L[l][1],COL.bg,.74)};COL.acd=mix(COL.ac,'#000000',.45);if(AV)AV.need()}
function txw(n){if(n.tw==null){MC.font=`600 100px ${FONT}`;n.tw=MC.measureText(n.nm).width/100}return n.tw}
/* bitmap cache of cell fields, least recently used first; at most 10 new bitmaps per frame */
function bmp(n,b){const key=n.id+'|'+b;let e=BC.get(key);if(e){BC.delete(key);BC.set(key,e);return e}if(BUD<=0)return null;BUD--;
 e=document.createElement('canvas');e.width=e.height=b;const c=e.getContext('2d'),sc=b/(2*n.rf);c.setTransform(sc,0,0,sc,b/2,b/2);PXU=sc;
 try{field(c,n.q,n.sd,n.rf,null)}catch(err){console.warn(n.nm,err)}
 BC.set(key,e);BPX+=b*b;while(BPX>16e6){const[k0,v0]=BC.entries().next().value;BC.delete(k0);BPX-=v0.width*v0.width}return e}
function anyBmp(n){for(const b of[512,256,128,64,32]){const e=BC.get(n.id+'|'+b);if(e)return e}return null}
const dim=n=>SEL&&!PATH.has(n)&&!SUB.has(n);
/* one cell at screen position sx,sy with radius rs px: a dot, a tinted disc, a cached bitmap or, when very large, live vector drawing */
function sprite(c,n,sx,sy,rs,al){const lc=LC[n.lin],dm=dim(n);c.globalAlpha=(dm?.45:1)*al;
 if(rs<2.4){c.beginPath();c.arc(sx,sy,Math.max(n===root?3:1.5,rs),0,TAU);c.fillStyle=dm?lc.d:lc.c;c.fill();return}
 if(rs<12){c.beginPath();c.arc(sx,sy,rs,0,TAU);c.fillStyle=TINT[n.lin];c.fill()}
 else{const dp=rs*2*DPR;if(dp<=512){let b=32;while(b<dp)b*=2;let im=bmp(n,b);if(!im){PEND=1;im=anyBmp(n)}
   if(im)c.drawImage(im,sx-rs,sy-rs,rs*2,rs*2);else{c.beginPath();c.arc(sx,sy,rs,0,TAU);c.fillStyle=TINT[n.lin];c.fill()}}
  else{const s=rs/n.rf;c.save();c.setTransform(DPR*s,0,0,DPR*s,DPR*sx,DPR*sy);PXU=s*DPR;try{field(c,n.q,n.sd,n.rf,null)}catch(err){}c.restore()}}
 c.beginPath();c.arc(sx,sy,rs,0,TAU);c.lineWidth=rs<12?1.2:1.6;c.strokeStyle=lc.c;c.stroke()}
function hotRing(c,sx,sy,r,al){c.beginPath();c.arc(sx,sy,r,0,TAU);c.fillStyle=COL.ac;c.globalAlpha=.28*al;c.fill();c.globalAlpha=al;c.lineWidth=2;c.strokeStyle=COL.ac;c.stroke();c.globalAlpha=1}
function selRing(c,sx,sy,r){c.globalAlpha=1;c.beginPath();c.arc(sx,sy,r,0,TAU);c.lineWidth=3;c.strokeStyle=COL.ac;c.stroke()}
/* the glowing marble that rolls down a fate path */
function marble(c,sx,sy,r){c.save();c.globalAlpha=1;c.shadowColor=COL.ac;c.shadowBlur=Math.min(30,r*1.6);const g=c.createRadialGradient(sx-r*.35,sy-r*.4,r*.08,sx,sy,r);
 g.addColorStop(0,'#ffffff');g.addColorStop(.4,COL.ac);g.addColorStop(1,COL.acd);c.fillStyle=g;c.beginPath();c.arc(sx,sy,r,0,TAU);c.fill();c.restore()}
/* labels never overlap: each placed box is remembered */
function placer(){const put=[];return r=>{for(const q of put)if(r[0]<q[2]&&r[2]>q[0]&&r[1]<q[3]&&r[3]>q[1])return false;put.push(r);return true}}
function halo(c,t,x,y,col){c.strokeStyle=COL.bg;c.strokeText(t,x,y);c.fillStyle=col;c.fillText(t,x,y)}
/* break a name into at most 3 lines that fit a width */
function wrap(t,mw){const w=t.split(' '),out=[];let cur='';for(const x of w){const tr=cur?cur+' '+x:x;if(MC.measureText(tr).width<=mw||!cur)cur=tr;else{out.push(cur);cur=x}}if(cur)out.push(cur);
 if(out.length>3){out.length=3;let l=out[2];while(l.length>1&&MC.measureText(l+'…').width>mw)l=l.slice(0,-1);out[2]=l+'…'}return out}
function setSel(n){SEL=n;PATH=new Set(n?path(n):[]);SUB=new Set();if(n)(function d(q){for(const z of q.kids){SUB.add(z);d(z)}})(n);if(AV)AV.need()}
function markSet(a){HOT=new Set(a);if(AV)AV.need()}
/* every view runs its own frame loop, but only the visible one draws */
function loop(v){let raf=0,lt=0;v.need=()=>{if(!raf&&AV===v)raf=requestAnimationFrame(fr)};
 function fr(t){raf=0;const dt=lt?Math.min(50,t-lt):16;lt=t;const more=v.step(dt,t)|(TICK?TICK(t):0);BUD=10;PEND=0;if(!v.cv.hidden&&v.W>2)v.draw();if(more||PEND)v.need();else lt=0}}
