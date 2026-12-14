/* Cell diagrams on canvas. Units are micrometres, origin is the centre of the field, y points down. */
const TAU=Math.PI*2,PI=Math.PI;
let PXU=1;
const K={cy:'#f6c4d1',ed:'#b04a74',nu:'#6b4b9e',nl:'#2c1c52',ly:'#aac6ee',bl:'#fbe3e6',bm:'#e3a0b8',mu:'#c9def5',ex:'#f7eef3'};
const rng=s=>{s=(s>>>0)||7;return()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296)};
const hsh=t=>{let h=2166136261;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,16777619)}return h>>>0};
const lw=(c,w)=>{c.lineWidth=Math.max(w,.7/PXU)};
const BG=(c,col)=>{c.fillStyle=col;c.fillRect(-200,-200,400,400)};
function E(c,x,y,rx,ry,r){c.beginPath();c.ellipse(x,y,Math.max(rx,.05),Math.max(ry,.05),r||0,0,TAU)}
function F(c,f,s,w){if(f){c.fillStyle=f;c.fill()}if(s){c.strokeStyle=s;lw(c,w||.35);c.stroke()}}
function N(c,x,y,rx,ry,o){o=o||{};E(c,x,y,rx,ry,o.rot);F(c,o.nc||K.nu,K.nl,.22);if(o.nl!==0&&Math.min(rx,ry)>1){const q=Math.min(rx,ry)*.26;E(c,x+rx*.2,y-ry*.15,q,q);F(c,K.nl)}}
function G(c,R,n,x,y,rx,ry,col,sz,ex){c.fillStyle=col;for(let i=0;i<n;i++){const a=R()*TAU,d=Math.sqrt(R()),px=x+Math.cos(a)*d*rx,py=y+Math.sin(a)*d*ry;if(ex&&((px-ex[0])/ex[2])**2+((py-ex[1])/ex[3])**2<1)continue;c.beginPath();c.arc(px,py,sz*(.6+R()*.7),0,TAU);c.fill()}}
function V(c,R,n,x,y,rx,ry,sz,col){for(let i=0;i<n;i++){const a=R()*TAU,d=Math.sqrt(R()),q=sz*(.6+R()*.8);E(c,x+Math.cos(a)*d*rx,y+Math.sin(a)*d*ry,q,q);F(c,col||'#fffaf4','#d8b6c3',.12)}}
function B(c,r,w,R,ar){ar=ar||1;const p=R()*TAU,q=R()*TAU,f=3+(R()*3|0);c.beginPath();for(let i=0;i<=48;i++){const a=i/48*TAU,d=r*(1+w*(.6*Math.sin(f*a+p)+.4*Math.sin((f+2)*a+q))),x=Math.cos(a)*d,y=Math.sin(a)*d*ar;i?c.lineTo(x,y):c.moveTo(x,y)}c.closePath()}
/* tapered, branching process; drawn twice by tw(): once wider in the edge colour, once in the cell colour */
function br(c,x,y,a,len,w,lv,R,col,ad,sp,cu){sp=sp??.5;cu=cu??.3;c.strokeStyle=col;c.lineCap='round';let px=x,py=y;for(let i=0;i<4;i++){a+=(R()-.5)*cu;const nx=px+Math.cos(a)*len/4,ny=py+Math.sin(a)*len/4,ww=w*(1-i*.17)+ad;if(ad||ww>=.75/PXU){lw(c,ww);c.beginPath();c.moveTo(px,py);c.lineTo(nx,ny);c.stroke()}px=nx;py=ny}if(lv>0){const d1=sp*(.6+R()*.6),d2=sp*(.6+R()*.6);br(c,px,py,a-d1,len*.66,w*.62,lv-1,R,col,ad,sp,cu);br(c,px,py,a+d2,len*.66,w*.62,lv-1,R,col,ad,sp,cu)}return[px,py]}
function tw(c,sd,ed,cy,f){f(rng(sd),ed,.45);f(rng(sd),cy,0)}

function rbc(c,s){const r=s/2,g=c.createRadialGradient(0,0,r*.08,0,0,r);g.addColorStop(0,'#f7a5a6');g.addColorStop(.5,'#e45c60');g.addColorStop(1,'#c7303b');E(c,0,0,r,r);F(c,g,'#9e2029',.22)}
function plt(c,s,o,R){B(c,s/2,.22,R);F(c,'#dccbf0','#8a6bb0',.15);G(c,R,7,0,0,s*.22,s*.22,'#6a4a9e',.17)}

/* round cells: blood, germ cells, endocrine cells and most progenitors */
function round(c,s,o,R){const r=s/2,ar=o.el||1,cy=o.cy||K.cy;B(c,r,o.w||0,R,ar);F(c,cy,o.ed||K.ed,.35);c.save();c.clip();
 if(o.v)V(c,R,o.v,0,0,r*.72,r*.72*ar,o.vs||r*.12,o.vc);
 if(o.g&&!o.go)G(c,R,o.gn||40,0,0,r*.88,r*.88*ar,o.g,o.gs||r*.05);
 const n=(o.n||.45)*r,nu=o.nu||'r',ns={nc:o.nc,nl:o.nl};
 if(o.nn>1)for(let i=0;i<o.nn;i++){const a=i/o.nn*TAU+R(),d=r*(.28+R()*.3);N(c,Math.cos(a)*d,Math.sin(a)*d*ar,n,n*.8,{nc:o.nc,nl:o.nl,rot:a})}
 else if(nu=='r')N(c,0,0,n,n*ar,ns);
 else if(nu=='e'){if(o.ha){E(c,-r*.12,-r*.05,r*.26,r*.3);F(c,'#e9eefc')}N(c,r*.36,r*.05,n,n*.95,{nc:o.nc,nl:0});if(o.ck)for(let i=0;i<8;i++){const a=i/8*TAU;E(c,r*.36+Math.cos(a)*n*.62,r*.05+Math.sin(a)*n*.6,n*.15,n*.15);F(c,K.nl)}}
 else if(nu=='k'){N(c,r*.08,0,n*1.12,n*.86,{nc:o.nc,nl:0});E(c,r*.08+n*1.08,0,n*.55,n*.5);F(c,cy)}
 else if(nu=='l'||nu=='b'){const m=nu=='l'?4:2,pts=[];for(let i=0;i<m;i++)pts.push([(i/(m-1)-.5)*r*(nu=='l'?1.05:.85),(i%2?1:-1)*r*.12]);c.strokeStyle=o.nc||K.nu;lw(c,r*.07);c.beginPath();pts.forEach((p,i)=>i?c.lineTo(p[0],p[1]):c.moveTo(p[0],p[1]));c.stroke();for(const p of pts)N(c,p[0],p[1],r*(nu=='l'?.19:.28),r*(nu=='l'?.16:.25),{nc:o.nc,nl:0})}
 else if(nu=='m')for(let i=0;i<9;i++){const a=i/9*TAU;N(c,Math.cos(a)*r*.2,Math.sin(a)*r*.2,r*.19,r*.15,{nc:o.nc,nl:0,rot:a})}
 if(o.ch){c.strokeStyle=K.nl;lw(c,.25);for(let i=0;i<7;i++){let x=(R()-.5)*n,y=(R()-.5)*n;c.beginPath();c.moveTo(x,y);for(let j=0;j<4;j++){x+=(R()-.5)*n*.6;y+=(R()-.5)*n*.6;c.lineTo(x,y)}c.stroke()}}
 if(o.ac){E(c,0,-n*.9,n*.75,n*.32);F(c,'#cdb9ee')}
 if(o.g&&o.go)G(c,R,o.gn||40,0,0,r*.88,r*.88*ar,o.g,o.gs||r*.05);
 if(o.xt){c.strokeStyle='#c9416e';lw(c,.45);for(let i=0;i<3;i++){const x=(R()-.5)*r,y=(R()-.5)*r;c.beginPath();c.moveTo(x,y);c.lineTo(x+r*.32,y+r*.06);c.stroke()}}
 if(o.ri){c.save();c.translate(-r*.38,r*.3);rbc(c,6.5);c.restore()}
 c.restore();
 if(o.disc){E(c,0,r*ar+1.1,r*.85,.9);F(c,'#f2d36b','#a8892a',.2)}}

/* epithelial cells seen from the side, standing on a basement membrane between two faint neighbours */
function epi(c,s,o,R){const h=s,w=o.wd||10,sh=o.sh||'col',t=-h/2,b=h/2,cy=o.cy||K.cy,ed=o.ed||K.ed;
 const P=(dx,k)=>{const x0=dx-w/2,x1=dx+w/2;c.beginPath();
  if(k=='py'){c.moveTo(x0,b);c.lineTo(dx-w*.22,t);c.lineTo(dx+w*.22,t);c.lineTo(x1,b)}
  else if(k=='fl'){c.moveTo(x0,b);c.bezierCurveTo(x0,t+h*.35,dx-w*.1,t+h*.25,dx-w*.1,t);c.lineTo(dx+w*.1,t);c.bezierCurveTo(dx+w*.1,t+h*.25,x1,t+h*.35,x1,b)}
  else if(k=='dome'){c.moveTo(x0,b);c.lineTo(x0,t+h*.28);c.quadraticCurveTo(dx,t-h*.28,x1,t+h*.28);c.lineTo(x1,b)}
  else if(k=='tri'){c.moveTo(x0,b);c.quadraticCurveTo(dx-w*.12,t+h*.2,dx,t);c.quadraticCurveTo(dx+w*.12,t+h*.2,x1,b)}
  else if(k=='gob'){c.moveTo(dx-w*.16,b);c.bezierCurveTo(dx-w*.16,t+h*.52,x0,t+h*.46,x0,t+h*.12);c.lineTo(x0+w*.12,t);c.lineTo(x1-w*.12,t);c.lineTo(x1,t+h*.12);c.bezierCurveTo(x1,t+h*.46,dx+w*.16,t+h*.52,dx+w*.16,b)}
  else if(k=='pear'){c.moveTo(dx-w*.22,b);c.bezierCurveTo(x0,b-h*.25,x0,t,dx,t);c.bezierCurveTo(x1,t,x1,b-h*.25,dx+w*.22,b)}
  else{const q=Math.min(1,h*.2);c.moveTo(x0+q,t);c.lineTo(x1-q,t);c.quadraticCurveTo(x1,t,x1,t+q);c.lineTo(x1,b);c.lineTo(x0,b);c.lineTo(x0,t+q);c.quadraticCurveTo(x0,t,x0+q,t)}
  c.closePath()};
 const flat=h<w*.5,np=o.np||(flat?'c':h>w*1.3?'b':'c'),nrx=Math.min(w*.3,4.2)*(o.n||1),nry=flat?Math.min(h*.36,2):nrx*(h>w*1.3?1.35:1),ny=np=='b'?b-nry-Math.min(h*.08,1.5):np=='t'?t+nry+h*.12:0;
 if(o.lum){c.fillStyle=o.lum;c.fillRect(-200,-200,400,200+t)}
 c.fillStyle=K.bm;c.fillRect(-200,b,400,.7);
 const nsh=['gob','fl','tri','pear'].includes(sh)?'col':sh;c.globalAlpha=.32;for(const dx of[-w,w]){P(dx,nsh);F(c,cy,ed);N(c,dx,ny,nrx,nry,{nl:0})}c.globalAlpha=1;
 P(0,sh);F(c,cy,ed,.4);c.save();c.clip();const ap=o.ap;
 if(ap=='mu'||ap=='cap'){const my=ap=='mu'?t+h*.3:t+h*.15,mr=ap=='mu'?h*.3:h*.16;E(c,0,my,w*.5,mr);F(c,K.mu);G(c,R,ap=='mu'?26:12,0,my,w*.4,mr*.85,'#eef4fc',Math.min(w,h)*.06)}
 if(ap=='zg')G(c,R,o.gn||Math.round(w*h*.12),0,t+h*.24,w*.42,h*.2,o.g||'#e2506b',o.gs||.55);
 if(ap=='bg')G(c,R,o.gn||Math.round(w*h*.1),0,b-h*.12,w*.42,h*.1,o.g||'#c98a2e',.3);
 if(ap=='pg')G(c,R,Math.round(w*h*.3),0,t+h*.22,w*.48,h*.2,'#4a2e17',.35);
 if(ap=='lb')for(let i=0;i<5;i++){E(c,(R()-.5)*w*.6,t+h*.22+R()*h*.2,1,1);F(c,'#fff','#b9a0c8',.15)}
 if(ap=='ld')V(c,R,3,0,t+h*.2,w*.3,h*.1,1.4,'#fff4c7');
 if(o.g&&!ap)G(c,R,o.gn||30,0,0,w*.45,h*.45,o.g,o.gs||.4);
 if(o.v)V(c,R,o.v,0,o.vy||0,w*.36,Math.min(h*.15,3),o.vs||1);
 if(o.st){c.strokeStyle='#d77b9a';lw(c,.2);for(let x=-w/2+.6;x<w/2;x+=.8){c.beginPath();c.moveTo(x,b);c.lineTo(x,b-h*.35);c.stroke()}}
 const nn=o.nn||1;for(let i=0;i<nn;i++){const nx=nn>1?(i-(nn-1)/2)*w*.32:0;if(o.nu=='tri'){c.beginPath();c.moveTo(nx-nrx,ny+nry);c.lineTo(nx+nrx,ny+nry*.6);c.lineTo(nx,ny-nry*1.3);c.closePath();F(c,o.nc||'#a58ad0',K.nl,.25)}else N(c,nx,ny,nrx,nry,{nc:o.nc,nl:o.nl})}
 c.restore();
 const aw=w*({py:.44,fl:.2,tri:.06,dome:.5,gob:.76}[sh]||.92),at=sh=='dome'?t-h*.02:t;c.lineCap='round';
 if(ap=='mv'||ap=='bb'||ap=='pg'){c.strokeStyle=ap=='bb'?'#de7fa0':'#c67a9a';lw(c,.18);const Lm=ap=='bb'?2.6:1.1;for(let x=-aw/2;x<=aw/2;x+=.45){c.beginPath();c.moveTo(x,at);c.lineTo(x,at-Lm);c.stroke()}}
 if(ap=='ci'){c.strokeStyle='#7a5aa6';lw(c,.22);for(let x=-aw/2+.3;x<=aw/2;x+=.7){c.beginPath();c.moveTo(x,at);c.quadraticCurveTo(x-1.2,at-3.5,x+.8,at-6.5);c.stroke()}}
 if(ap=='sc'){c.strokeStyle='#8a5aa0';lw(c,.35);for(let i=-4;i<=4;i++){c.beginPath();c.moveTo(i*.6,at);c.lineTo(i*.6,at-(2+(i+4)*.45));c.stroke()}if(o.kc){lw(c,.45);c.beginPath();c.moveTo(3.4,at);c.lineTo(3.8,at-9);c.stroke()}}
 if(ap=='st'){c.strokeStyle='#c67a9a';lw(c,.2);for(let x=-aw/2;x<=aw/2;x+=.5){c.beginPath();c.moveTo(x,at);c.quadraticCurveTo(x+1,at-5,x-.5,at-10);c.stroke()}}
 if(ap=='tf'){c.strokeStyle='#a06aa8';lw(c,.4);for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(i*.35,at);c.lineTo(i*.6,at-3.5);c.stroke()}}
 if(ap=='bl'){E(c,0,at-1.4,aw*.38,1.8);F(c,cy,ed)}
 if(ap=='pr'){c.strokeStyle=ed;lw(c,1);c.beginPath();c.moveTo(0,at);c.lineTo(0,at-14);c.stroke()}
 if(ap=='mf'){c.strokeStyle='#c67a9a';lw(c,.5);for(let x=-aw/2;x<=aw/2;x+=1.6){c.beginPath();c.moveTo(x,at);c.lineTo(x,at-.6);c.stroke()}}}

/* endothelium: a sheet lining a lumen (side view) or a capillary ring (cross-section) */
function sheet(c,s,o,R){BG(c,'#f5dde6');c.fillStyle=o.lym?'#fdf8ea':K.bl;c.fillRect(-200,-200,400,198);
 if(!o.lym)for(const[x,y]of[[-12,-12],[9,-22],[20,-8]]){c.save();c.translate(x,y);rbc(c,7.5);c.restore()}
 c.fillStyle=K.bm;c.fillRect(-200,0,400,.6);
 for(const dx of[-28,28,0]){c.globalAlpha=dx?.45:1;c.beginPath();c.moveTo(dx-14,0);c.lineTo(dx-14,-1);c.quadraticCurveTo(dx,-4.2,dx+14,-1);c.lineTo(dx+14,0);c.closePath();F(c,o.cy||'#f3b9ca',K.ed,.3);N(c,dx,-1.3,5,1.05,{nl:0});c.globalAlpha=1}
 if(o.fen){c.fillStyle=K.bl;for(let x=-40;x<40;x+=3.2)if(Math.abs(x)>6)c.fillRect(x,-1.1,1,1.1)}}
function ves(c,s,o,R){const lr=o.lr||3.6,th=o.pl?3.4:.8;BG(c,'#f6e6ec');
 if(o.af){E(c,0,0,lr+th+3,lr+th+3);F(c,'#d6e6f6','#7f9fc6',.3)}
 E(c,0,0,lr+th,lr+th);F(c,o.cy||'#f3b9ca',K.ed,.35);E(c,0,0,lr,lr);F(c,K.bl);
 if(o.fen){c.strokeStyle=K.bl;lw(c,.5);c.setLineDash([.6,.9]);E(c,0,0,lr+th/2,lr+th/2);c.stroke();c.setLineDash([])}
 const nn=o.pl?5:1;for(let i=0;i<nn;i++){const a=i/nn*TAU-.8;N(c,Math.cos(a)*(lr+th*.5),Math.sin(a)*(lr+th*.5),o.pl?1.5:2.6,o.pl?1.2:.8,{rot:a+PI/2,nl:0})}
 if(o.rbc){c.save();c.translate(.2,0);rbc(c,Math.min(7.5,lr*2-.3));c.restore()}
 if(o.pl){c.save();c.translate(lr+th*.5,1);round(c,6.5,{n:.78,cy:K.ly,nl:0,nc:'#4f3489'},R);c.restore()}}

/* spindle cells: fibroblasts, smooth muscle, mesenchyme; optional branches, collagen, capillary */
function sp(c,s,o,R){const L=s/2,W=(o.wd||Math.max(s*.16,3))/2,cy=o.sm?'#f19ab0':o.cy||'#f7d3de',ed=o.sm?'#c2476a':o.ed||'#b8668a';c.save();c.rotate(o.rot??-.3);
 if(o.cap){c.fillStyle=K.bl;c.fillRect(-200,-3,400,6);c.strokeStyle='#e7a3bb';lw(c,.3);c.strokeRect(-200,-3,400,6);c.save();c.translate(-12,0);rbc(c,5.8);c.restore()}
 if(o.col){c.strokeStyle='#f0bccb';lw(c,.6);for(let y=-60;y<60;y+=2.2){if(Math.abs(y)<W+1)continue;c.beginPath();c.moveTo(-200,y);c.bezierCurveTo(-10,y+.8,10,y-.8,200,y);c.stroke()}}
 const oy=o.cap?-3-W*.7:0;
 if(o.br){const sd=R()*1e9|0;tw(c,sd,ed,cy,(Q,col,ad)=>{for(let i=0;i<o.br;i++){const x=(Q()-.5)*L,a=(i%2?1:-1)*PI/2+(Q()-.5)*1.4;br(c,x,oy,a,s*(o.bl||.35)*(.6+Q()*.5),W*.7,1,Q,col,ad,.6,.5)}})}
 c.beginPath();c.moveTo(-L,oy);c.bezierCurveTo(-L*.4,oy-W*1.3,L*.4,oy-W*1.3,L,oy);c.bezierCurveTo(L*.4,oy+W*1.3,-L*.4,oy+W*1.3,-L,oy);c.closePath();F(c,cy,ed,.35);
 if(o.fib){c.save();c.clip();c.strokeStyle='#d9708f';lw(c,.15);for(let y=-W;y<W;y+=.8){c.beginPath();c.moveTo(-L,oy+y);c.lineTo(L,oy+y*.9);c.stroke()}c.restore()}
 if(o.v)V(c,R,o.v,0,oy,L*.45,W*.6,Math.min(W*.4,1.4),o.vc);
 if(o.g)G(c,R,o.gn||20,0,oy,L*.6,W*.6,o.g,.3);
 if(o.ax)for(let i=0;i<o.ax;i++){E(c,(i-(o.ax-1)/2)*W*1.2,oy+W*.3,W*.33,W*.33);F(c,'#f5dc8c','#b89a3a',.15)}
 N(c,o.ax?L*.38:0,oy,o.sm?L*.36:Math.min(L*.4,7),Math.max(Math.min(W*.6,2.2),.7),{nl:o.sm?0:1});c.restore()}

/* star-shaped cells: astrocytes, microglia, melanocytes, dendritic and stellate cells */
function star(c,s,o,R){const so=o.so||5,np=o.np||5,cy=o.cy||'#d9e6f5',ed=o.ed||'#6f8fb8',sd=R()*1e9|0,ends=[];
 tw(c,sd,ed,cy,(Q,col,ad)=>{ends.length=0;for(let i=0;i<np;i++){const a=i/np*TAU+Q()*.7;ends.push(br(c,Math.cos(a)*so*.7,Math.sin(a)*so*.7,a,s/2*(.55+Q()*.45),o.pw||so*.4,o.lv??1,Q,col,ad,o.sp||.5,o.cu||.5))}});
 for(const[x,y]of ends){if(o.ef){E(c,x,y,1.6,1);F(c,cy,ed,.3)}if(o.bu){E(c,x,y,1.3,1.3);F(c,cy,ed,.3)}if(o.gp)for(let k=0;k<7;k++){const f=R();c.fillStyle=o.g;c.beginPath();c.arc(x*f,y*f,.35,0,TAU);c.fill()}}
 B(c,so,.12,R);F(c,cy,ed,.35);c.save();c.clip();
 if(o.v)V(c,R,o.v,0,0,so*.7,so*.7,so*.18,o.vc);
 if(o.g)G(c,R,o.gn||40,0,0,so*.95,so*.95,o.g,.35);
 c.restore();N(c,0,0,so*.55,so*.45,{nc:o.nc,nl:o.nl})}

/* long radial glia-like cells spanning the tissue: radial glia, Müller, Bergmann glia, tanycytes */
function rad(c,s,o,R){const ty=o.ty,cy=o.cy||'#d9e6f5',ed=o.ed||'#6f8fb8',sd=R()*1e9|0,sy={bg:18,tan:-22,mu:2}[ty]??4,th=ty=='mu'?2.2:1.2;
 tw(c,sd,ed,cy,(Q,col,ad)=>{if(ty=='bg'){for(const dx of[-3,0,3])br(c,dx*.4,sy,-PI/2+dx*.03,48,th,0,Q,col,ad,.3,.1)}else{br(c,0,sy,-PI/2,40+sy,th,0,Q,col,ad,.3,.1);br(c,0,sy,PI/2,40-sy,th,0,Q,col,ad,.3,.1)}
  if(ty=='mu')for(let i=0;i<10;i++)br(c,0,-26+i*5.5,i%2?0:PI,3+Q()*2,.5,0,Q,col,ad,.3,.6)});
 if(ty!='tan'){const fy=ty=='mu'?28:-28,d=ty=='mu'?-4:4;c.beginPath();c.moveTo(-3.2,fy);c.lineTo(3.2,fy);c.lineTo(.8,fy+d);c.lineTo(-.8,fy+d);c.closePath();F(c,cy,ed,.3)}
 E(c,0,sy,ty=='mu'?2.6:3,ty=='mu'?4.5:4);F(c,cy,ed,.35);N(c,0,sy,ty=='mu'?1.8:2.2,ty=='mu'?3.5:3,{nl:0})}
