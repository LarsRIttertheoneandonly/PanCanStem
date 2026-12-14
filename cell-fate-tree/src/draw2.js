/* neurons: multipolar, pyramidal, Purkinje, granule, bipolar, pseudo-unipolar */
function neu(c,s,o,R){const ty=o.ty||'mp',cy=o.cy||'#efcde3',ed=o.ed||'#8e4f8a',r=s/2,sd=R()*1e9|0,oy=ty=='pk'?14:0;
 tw(c,sd,ed,cy,(Q,col,ad)=>{
  if(ty=='mp'){const nd=o.nd||5;for(let i=0;i<nd;i++){const a=-PI/2+(i-(nd-1)/2)*(TAU*.8/nd)+(Q()-.5)*.3;br(c,Math.cos(a)*r*.8,Math.sin(a)*r*.8,a,r*1.2+14,Math.max(r*.3,.8),2,Q,col,ad,.45,.4)}br(c,0,r*.85,PI/2,44,.7,0,Q,col,ad,0,.05)}
  else if(ty=='pyr'){br(c,0,-r,-PI/2,46,r*.28,1,Q,col,ad,.22,.15);for(const a of[2.1,2.6,.55,1.05])br(c,Math.cos(a)*r*.7,r*.5,a,r+10,r*.16,1,Q,col,ad,.5,.4);br(c,0,r*.6,PI/2,32,.6,0,Q,col,ad,0,.05)}
  else if(ty=='pk'){br(c,0,oy-r*.8,-PI/2,8,2.6,0,Q,col,ad,0,.1);br(c,0,oy-r*.8-8,-PI/2,26,2.2,5,Q,col,ad,.42,.18);br(c,0,oy+r*.8,PI/2,30,.8,0,Q,col,ad,0,.05)}
  else if(ty=='gr'){for(let i=0;i<4;i++){const a=PI/2+(i-1.5)*.7,[x,y]=br(c,0,0,a,9+Q()*4,.6,0,Q,col,ad,0,.3);br(c,x,y,a-.5,1.5,.3,1,Q,col,ad,.8,.2)}br(c,0,-r,-PI/2,40,.45,0,Q,col,ad,0,.04)}
  else if(ty=='bp'){const[x,y]=br(c,0,-r*1.2,-PI/2,o.kn?22:14,Math.max(r*.32,.7),o.kn?0:1,Q,col,ad,.5,.15);if(o.kn&&!ad){E(c,x,y-1,1.3,1.3);F(c,cy,ed,.3);c.strokeStyle='#7a5aa6';lw(c,.2);for(let i=-3;i<=3;i++){c.beginPath();c.moveTo(x,y-1.5);c.quadraticCurveTo(x+i*2,y-5,x+i*3.4,y-6);c.stroke()}}br(c,0,r*1.2,PI/2,28,.6,0,Q,col,ad,0,.05)}
  else if(ty=='pu'){br(c,0,r,PI/2,8,1.2,0,Q,col,ad,0,0);br(c,0,r+8,0,40,1,0,Q,col,ad,0,.04);br(c,0,r+8,PI,40,1,0,Q,col,ad,0,.04)}});
 if(ty=='pyr'){c.beginPath();c.moveTo(0,-r*1.15);c.quadraticCurveTo(r*.55,-r*.1,r*.95,r*.6);c.quadraticCurveTo(0,r*.9,-r*.95,r*.6);c.quadraticCurveTo(-r*.55,-r*.1,0,-r*1.15);c.closePath()}
 else if(ty=='bp')E(c,0,0,r*.75,r*1.25);else if(ty=='pk')E(c,0,oy,r*.8,r*.85);else B(c,r,.08,R);
 F(c,cy,ed,.4);
 if(r>6&&ty!='gr')G(c,R,Math.round(r*3),0,oy,r*.7,r*.7,'#9a5aa5',r*.035,[0,oy,r*.46,r*.46]);
 if(o.mel)G(c,R,25,0,oy,r*.7,r*.7,'#5a3a1e',r*.045,[0,oy,r*.46,r*.46]);
 const nr=ty=='bp'?r*.55:ty=='gr'?r*.72:r*.42;E(c,0,oy,nr,nr);F(c,ty=='gr'?K.nu:'#f6effc',K.nu,.3);const q=Math.max(nr*.26,.5);E(c,0,oy,q,q);F(c,K.nl)}

/* striated muscle */
function skm(c,s,o,R){const ty=o.ty,spi=ty=='sp',H=spi?9:44,col={I:'#d94a63',IIa:'#ea7088',IIx:'#f4a3b4'}[ty]||'#ea7088';BG(c,K.ex);
 c.beginPath();c.rect(-200,-H/2,400,H);F(c,col,'#a8324e',.4);c.save();c.clip();c.fillStyle='rgba(90,20,50,.28)';for(let x=-200;x<200;x+=2.5)c.fillRect(x,-H/2,1.2,H);c.restore();
 if(spi){for(let i=0;i<7;i++){E(c,(i-3)*1.7,(i%2-.5)*1.8,1.1,1.1);F(c,K.nu)}c.strokeStyle='#e0b23a';lw(c,.5);c.beginPath();for(let x=-13;x<=13;x+=.5)c.lineTo(x,Math.sin(x*1.4)*(H/2+1.3));c.stroke()}
 else for(let i=0;i<14;i++){N(c,-122+i*18+R()*4,-H/2+.9,3.2,.8,{nl:0});N(c,-113+i*18+R()*4,H/2-.9,3.2,.8,{nl:0})}
 if(ty=='sat'){c.beginPath();c.moveTo(-9,-H/2);c.quadraticCurveTo(0,-H/2-4.6,9,-H/2);c.closePath();F(c,'#f7d3de','#b8668a',.3);N(c,0,-H/2-1.4,4,1.1,{nl:0})}}
function card(c,s,o,R){const ty=o.ty||'v',H={v:14,a:10,sa:7,pf:20}[ty],col=ty=='pf'?'#f8d8e2':ty=='sa'?'#f3b7c8':'#e8798f';BG(c,K.ex);
 const body=(dx,al)=>{c.globalAlpha=al;c.beginPath();c.rect(dx-26,-H/2,52,H);if(ty=='v'||ty=='a'){c.moveTo(dx+6,-H/2);c.lineTo(dx+16,-H/2-12);c.lineTo(dx+16+H*.8,-H/2-12+H*.25);c.lineTo(dx+6+H,-H/2)}F(c,col,'#a8324e',.4);
  c.save();c.clip();c.fillStyle='rgba(90,20,50,.25)';for(let x=dx-40;x<dx+45;x+=2.2)c.fillRect(x,-H/2-14,.9,H+14);if(ty=='pf'){c.fillStyle=col;c.fillRect(dx-26,-H/2+3,52,H-6)}c.restore();
  c.fillStyle='#5a1530';c.fillRect(dx+25.6,-H/2,.9,H);c.globalAlpha=1};
 for(const dx of[-156,-104,-52,52,104,156])body(dx,.35);body(0,1);N(c,0,0,ty=='sa'?3:4.5,ty=='sa'?1.5:2.2,{nl:0});
 if(ty=='a')G(c,R,12,0,0,7.5,1.8,'#8a3060',.3,[0,0,4.6,2.3])}

/* fat, cartilage, bone */
function adi(c,s,o,R){const r=s/2,ty=o.ty;if(ty=='w'){B(c,r,.03,R);F(c,'#fffbea','#d9a3b5',.5);E(c,0,0,r-.8,r-.8);F(c,null,'#f1dca8',.3);const a=R()*TAU;N(c,Math.cos(a)*(r-1.3),Math.sin(a)*(r-1.3),r*.16,1.1,{rot:a+PI/2,nl:0});return}
 B(c,r,.07,R);F(c,ty=='b'?'#e2a088':'#efc0b0','#b0606a',.4);c.save();c.clip();V(c,R,ty=='b'?24:8,0,0,r*.8,r*.8,ty=='b'?r*.1:r*.17,'#fff6d6');c.restore();N(c,0,0,r*.2,r*.2)}
function cart(c,s,o,R){const ty=o.ty;BG(c,ty=='fib'?'#f6cdd9':ty=='np'?'#eef0f8':'#d7dcf3');
 if(ty=='fib'){c.strokeStyle='#ec9fb6';lw(c,.7);for(let y=-120;y<120;y+=2.5){c.beginPath();c.moveTo(-200,y);c.bezierCurveTo(-10,y+1.5,10,y-1.5,200,y);c.stroke()}}
 if(ty=='el'){c.strokeStyle='#3c2a4a';lw(c,.35);for(let i=0;i<60;i++){let x=(R()-.5)*200,y=(R()-.5)*200;c.beginPath();c.moveTo(x,y);for(let j=0;j<5;j++){x+=(R()-.5)*8;y+=(R()-.5)*8;c.lineTo(x,y)}c.stroke()}}
 const cell=(x,y,rx,ry,big)=>{if(ty!='fib'&&ty!='np'){E(c,x,y,rx+3,ry+3);F(c,'#c2c8ec')}E(c,x,y,rx+.6,ry+.6);F(c,'#fbfbff');E(c,x,y,rx,ry);F(c,big?'#f7eef8':'#e9cfe6','#9a6aa0',.3);if(ty=='np')V(c,R,7,x,y,rx*.55,ry*.55,rx*.22,'#fdfcff');N(c,x+(ty=='np'?rx*.55:0),y,Math.min(rx,ry)*(big?.3:.48),Math.min(rx,ry)*(big?.3:.42),{nl:0})};
 if(ty=='hy')for(const[x,y]of[[-4.5,0],[4.5,.5]])cell(x,y,4,5);
 else if(ty=='art')for(const y of[-8,0,8])cell((R()-.5)*6,y,6,2.2);
 else if(ty=='col')for(let i=0;i<4;i++)cell(0,-12+i*8,6,2.8);
 else if(ty=='hyp')cell(0,0,12,14,1);
 else if(ty=='fib')for(const x of[-16,-6,4,14])cell(x,0,3,2.2);
 else if(ty=='el')cell(0,0,5,6);
 else cell(0,0,s/2,s/2*.8)}
function bone(c,s,o,R){if(o.ty=='ob'){BG(c,'#f6dfe7');c.fillStyle='#f0b5c4';c.fillRect(-200,8,400,200);c.fillStyle='#f8d0dc';c.fillRect(-200,5,400,3);
  for(const dx of[-14,14,0]){c.globalAlpha=dx?.45:1;c.beginPath();c.rect(dx-6.5,-9,13,14);F(c,'#c9b3e3','#7a5aa6',.35);E(c,dx+1.5,-1,3,2.2);F(c,'#e6dcf3');N(c,dx-.5,-5.2,3.2,3);c.globalAlpha=1}return}
 BG(c,'#f0b5c4');c.strokeStyle='#8a4a6a';lw(c,.25);for(let i=0;i<22;i++){const a=i/22*TAU;let x=Math.cos(a)*8,y=Math.sin(a)*3.5;c.beginPath();c.moveTo(x,y);for(let j=0;j<4;j++){x+=Math.cos(a+(R()-.5))*5;y+=Math.sin(a+(R()-.5))*5;c.lineTo(x,y)}c.stroke()}
 E(c,0,0,8.5,4);F(c,'#fbeff3');E(c,0,0,7.5,3.2);F(c,'#d6b3dc','#7a4a8a',.3);N(c,0,0,4,2,{nl:0})}
function ocl(c,s,o,R){BG(c,'#f6dfe7');const fl=x=>14+(Math.abs(x)<24?Math.cos(x/24*PI/2)*7:0);c.fillStyle='#f0b5c4';c.beginPath();c.moveTo(-200,14);for(let x=-200;x<=200;x+=2)c.lineTo(x,fl(x));c.lineTo(200,200);c.lineTo(-200,200);c.closePath();c.fill();
 c.save();c.translate(0,2);B(c,26,.06,R,.7);F(c,'#f2a6bc','#a8406a',.45);c.save();c.clip();V(c,R,14,0,0,20,12,1.2,'#fde7ef');for(let i=0;i<9;i++)N(c,(R()-.5)*30,(R()-.5)*12,2.6,2.2);c.restore();c.restore();
 c.strokeStyle='#a8406a';lw(c,.3);c.beginPath();for(let x=-20;x<=20;x+=1)c.lineTo(x,fl(x)-1.2-(x&1?1:0));c.stroke()}

/* organ-specific cells */
function hep(c,s,o,R){const r=s/2,cy=o.lip?'#f4b8c7':'#f0a3b9',hp=(x,y)=>{c.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU+PI/6;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r)}c.closePath()};
 c.globalAlpha=.35;for(let i=0;i<6;i++){const a=i/6*TAU;hp(Math.cos(a)*r*1.73,Math.sin(a)*r*1.73);F(c,cy,K.ed)}c.globalAlpha=1;
 hp(0,0);F(c,cy,K.ed,.4);c.save();c.clip();G(c,R,30,0,0,r*.85,r*.85,'#f7c9d6',.8);if(o.lip)V(c,R,6,0,0,r*.6,r*.6,1.6,'#fffbe6');c.restore();
 N(c,-r*.18,-r*.05,r*.22,r*.22);if(o.bi||R()<.4)N(c,r*.3,r*.22,r*.2,r*.2);
 for(let i=0;i<3;i++){const a=(i*2+1)/6*TAU;E(c,Math.cos(a)*r*.86,Math.sin(a)*r*.86,.7,.7);F(c,'#7aa35a')}}
function podo(c,s,o,R){BG(c,K.ex);const L=11,y0=10;E(c,0,y0,L+1.6,L+1.6);F(c,'#f3b9ca');E(c,0,y0,L,L);F(c,K.bl);c.save();c.translate(0,y0);rbc(c,7.5);c.restore();E(c,0,y0,L+.5,L+.5);F(c,null,'#c25c86',.6);
 for(let a=PI*1.02;a<PI*1.98;a+=.11){E(c,Math.cos(a)*(L+2.1),y0+Math.sin(a)*(L+2.1),.75,.75);F(c,'#d9e6f5','#6f8fb8',.15)}
 const sd=R()*1e9|0;tw(c,sd,'#6f8fb8','#d9e6f5',(Q,col,ad)=>{for(const a of[2.5,.64])br(c,Math.cos(a)*5,-12+Math.sin(a)*4,a,15,1.8,1,Q,col,ad,.5,.3)});
 E(c,0,-12,7,5.5);F(c,'#d9e6f5','#6f8fb8',.4);N(c,0,-12,4,3.2)}
function sperm(c,s,o,R){c.save();c.rotate(-.55);c.strokeStyle='#8a6bb0';c.lineCap='round';let px=-14.5,py=0;for(let x=-14.5;x<=32;x+=.8){const y=Math.sin(x*.32)*1.4*(x+14.5)/46;lw(c,.5-(x+14.5)/46*.32);c.beginPath();c.moveTo(px,py);c.lineTo(x,y);c.stroke();px=x;py=y}
 c.beginPath();c.rect(-19.5,-.55,5,1.1);F(c,'#d988a3','#a8406a',.15);E(c,-22.2,0,2.6,1.7);F(c,'#7b5bb0',K.nl,.2);E(c,-23.3,0,1.5,1.8);F(c,'#cdb7ee');c.restore()}
function egg(c,s,o,R){const r=s/2,ty=o.ty,vr=r-(ty=='mor'?6.5:ty=='pri'?8:13),pb=(vr+r-6)/2;
 if(ty=='sec'||ty=='pri'){const m=ty=='sec'?36:24;for(let i=0;i<m;i++){const a=i/m*TAU+R()*.1,d=r+(ty=='sec'?4+R()*6:3.6);E(c,Math.cos(a)*d,Math.sin(a)*d,ty=='sec'?3.2:4,ty=='sec'?3.2:2.6,a);F(c,'#f6c4d1',K.ed,.25);N(c,Math.cos(a)*d,Math.sin(a)*d,1.5,1.3,{nl:0})}}
 E(c,0,0,r,r);F(c,'#efe4f7','#b7a1d4',.5);E(c,0,0,r-6,r-6);F(c,'#fbf3f7');
 if(ty=='mor'){const pts=[[0,0]];for(let i=0;i<6;i++)pts.push([Math.cos(i/6*TAU)*vr*.5,Math.sin(i/6*TAU)*vr*.5]);for(let i=0;i<9;i++)pts.push([Math.cos(i/9*TAU+.3)*vr*.78,Math.sin(i/9*TAU+.3)*vr*.78]);for(const[x,y]of pts){E(c,x,y,vr*.27,vr*.27);F(c,'#f6d3dc',K.ed,.3);N(c,x,y,vr*.08,vr*.08)}return}
if(ty=='cl'){const n=o.n||2,q=n==2?[[-.5,0],[.5,0]]:n==4?[[-.5,-.3],[.5,-.3],[-.3,.45],[.35,.45]]:[[-.55,-.35],[0,-.55],[.55,-.35],[-.6,.2],[0,0],[.6,.2],[-.3,.6],[.3,.6]],rr=vr*(n==2?.5:n==4?.42:.32);for(const[x,y]of q){E(c,x*vr*.95,y*vr*.95,rr,rr*.96);F(c,'#f6d3dc',K.ed,.3);N(c,x*vr*.95,y*vr*.95,rr*.28,rr*.28)}E(c,Math.cos(-.78)*pb,Math.sin(-.78)*pb,4.5,4.5);F(c,'#f8dbe4','#c25c86',.3);return}
 if(ty=='bla'){E(c,0,0,r-6,r-6);F(c,'#fdf3f6');c.strokeStyle=K.ed;for(let i=0;i<22;i++){const a=i/22*TAU;N(c,Math.cos(a)*(r-8.5),Math.sin(a)*(r-8.5),2.8,1,{rot:a+PI/2,nl:0})}E(c,0,-r*.5,r*.42,r*.3);F(c,'#f6d3dc',K.ed,.3);c.save();c.clip();for(let i=0;i<10;i++)N(c,(R()-.5)*r*.7,-r*.5+(R()-.5)*r*.45,3,3);c.restore();return}
 E(c,0,0,vr,vr);F(c,'#f8dbe4','#c25c86',.35);c.save();c.clip();G(c,R,Math.round(vr*vr*.45),0,0,vr,vr,'#e9bccb',.45);c.restore();
 if(ty=='pri'){E(c,-vr*.12,-vr*.08,vr*.3,vr*.3);F(c,'#f4effb','#8a6ab8',.4);E(c,-vr*.05,-vr*.14,vr*.08,vr*.08);F(c,K.nl)}
 if(ty=='zyg')for(const x of[-.2,.2]){E(c,x*vr,0,vr*.17,vr*.17);F(c,'#f4effb','#8a6ab8',.4);G(c,R,4,x*vr,0,vr*.08,vr*.08,K.nl,.9)}
 if(ty!='pri')for(const a of ty=='zyg'?[-.8,-1.1]:[-.78]){E(c,Math.cos(a)*pb,Math.sin(a)*pb,ty=='zyg'?4.5:5.5,ty=='zyg'?4.5:5.5);F(c,'#f8dbe4','#c25c86',.3)}
 if(ty=='sec'){c.save();c.translate(Math.cos(-.78)*vr*.86,Math.sin(-.78)*vr*.86);c.rotate(-.78);E(c,0,0,2.4,4);F(c,'#e7dcf5','#8a6ab8',.3);c.fillStyle=K.nl;c.fillRect(-2,-.6,4,1.2);c.restore()}}
function pr(c,s,o,R){const cone=o.ty=='cone';BG(c,'#f7eef2');
 for(const dx of[-6,6,0]){c.globalAlpha=dx?.35:1;c.save();c.translate(dx,0);
  if(cone){c.beginPath();c.moveTo(-2.4,-12);c.lineTo(-.6,-24);c.lineTo(.6,-24);c.lineTo(2.4,-12);c.closePath();F(c,'#b9a4e0','#6f55a8',.3)}
  else{c.beginPath();c.rect(-1,-38,2,24);F(c,'#c7b2ea','#6f55a8',.3);c.strokeStyle='#efe6fb';lw(c,.12);for(let y=-37.5;y<-14;y+=.7){c.beginPath();c.moveTo(-1,y);c.lineTo(1,y);c.stroke()}}
  E(c,0,-6,cone?2.8:1.4,cone?6:8);F(c,'#f3a6bd',K.ed,.3);c.strokeStyle=K.ed;lw(c,.5);c.beginPath();c.moveTo(0,0);c.lineTo(0,26);c.stroke();
  N(c,0,cone?4:10,cone?2.4:1.8,cone?3.2:2.6,{nl:0});E(c,0,27,cone?3:1.4,cone?1.6:1.2);F(c,'#f3a6bd',K.ed,.3);c.restore();c.globalAlpha=1}}
function lens(c,s,o,R){for(let i=-18;i<=18;i++){c.beginPath();c.rect(-200,i*6.4-3,400,6);F(c,i?'#e9eef9':'#dbe5fb','#9fb4dc',.35)}c.strokeStyle='#9fb4dc';lw(c,.25);for(let i=-6;i<=6;i++)for(let x=-60;x<60;x+=8){c.beginPath();c.arc(x+(i&1)*4,i*6.4+3,.8,0,PI);c.stroke()}}
function syn(c,s,o,R){if(o.ty=='p'){B(c,26,.18,R);F(c,'#f2a6bc','#a8406a',.45);c.save();c.clip();for(let i=0;i<5;i++){const x=(R()-.5)*30,y=(R()-.5)*30,q=3+R()*3;E(c,x,y,q,q);F(c,K.bl,'#c25c86',.25);if(!i){c.save();c.translate(x,y);rbc(c,Math.min(6,q*1.6));c.restore()}}for(let i=0;i<12;i++)N(c,(R()-.5)*40,(R()-.5)*36,1.8,1.4,{nl:0});c.restore();return}
 c.fillStyle=K.bl;c.fillRect(-200,-200,400,192);c.fillStyle='#f7e3ea';c.fillRect(-200,4,400,200);
 c.beginPath();c.rect(-200,-8,400,10);F(c,'#ee90aa','#a8406a',.4);
 c.strokeStyle='#c67a9a';lw(c,.18);for(let x=-60;x<60;x+=.45){c.beginPath();c.moveTo(x,-8);c.lineTo(x,-9.1);c.stroke()}
 for(let i=0;i<14;i++)N(c,-63+i*9+R()*3,-3,2,1.3,{nl:0});
 E(c,10,14,6,6);F(c,K.bl,'#e7a3bb',.4);c.save();c.translate(10,14);rbc(c,7);c.restore();
 for(const dx of[-24,-13]){c.beginPath();c.rect(dx-5,2,10,6);F(c,'#f6c4d1',K.ed,.3);N(c,dx,5,2.4,2,{nl:0})}}
function kc(c,s,o,R){const r=s/2,ty=o.ty,fy=ty=='gr'?.5:ty=='co'?.9:1,col=ty=='co'?'#f9d5e0':'#f4bccb',hx=(x,y)=>{c.beginPath();for(let i=0;i<6;i++){const a=i/6*TAU;c.lineTo(x+Math.cos(a)*r,y+Math.sin(a)*r*fy)}c.closePath()};
 c.globalAlpha=.3;for(let i=0;i<6;i++){const a=i/6*TAU+PI/6;hx(Math.cos(a)*r*1.73,Math.sin(a)*r*1.73*fy);F(c,col,K.ed)}c.globalAlpha=1;
 hx(0,0);F(c,col,K.ed,.4);
 if(ty=='sp'){c.strokeStyle=K.ed;lw(c,.25);for(let i=0;i<6;i++){const a=i/6*TAU,b=(i+1)/6*TAU,m=(a+b)/2;for(let k=1;k<6;k++){const f=k/6,x=(Math.cos(a)*(1-f)+Math.cos(b)*f)*r,y=(Math.sin(a)*(1-f)+Math.sin(b)*f)*r*fy;c.beginPath();c.moveTo(x,y);c.lineTo(x+Math.cos(m)*1.3,y+Math.sin(m)*1.3);c.stroke()}}}
 c.save();hx(0,0);c.clip();if(ty=='gr')G(c,R,40,0,0,r*.85,r*.4,'#3a2468',.5);if(ty=='co'){c.strokeStyle='#eab0c2';lw(c,.2);for(let q=-r;q<r;q+=1.8){c.beginPath();c.moveTo(q,-r);c.lineTo(q+r,r);c.stroke()}}c.restore();
 if(ty!='co')N(c,0,0,r*(ty=='gr'?.22:.3),r*(ty=='gr'?.15:.28),{nc:ty=='gr'?'#4a2f80':undefined})}
function myel(c,s,o,R){BG(c,'#f7f1fa');const seg=(x,y,Lg)=>{c.fillStyle='#f5dc8c';c.fillRect(-200,y-.75,400,1.5);c.beginPath();c.rect(x-Lg/2,y-4,Lg,8);F(c,'#f4f2fc','#9b8cc4',.35);c.strokeStyle='#cfc6ea';lw(c,.2);for(const d of[-3,-2.2,2.2,3]){c.beginPath();c.moveTo(x-Lg/2+1,y+d);c.lineTo(x+Lg/2-1,y+d);c.stroke()}};
 if(o.ty=='sch'){seg(0,4,56);c.beginPath();c.moveTo(-20,0);c.quadraticCurveTo(0,-7,20,0);c.closePath();F(c,'#e9dcf4','#8a6ab8',.3);N(c,0,-2.3,7,1.4,{nl:0});return}
 seg(-14,16,24);seg(16,16,22);seg(-4,28,30);seg(2,-24,26);
 const sd=R()*1e9|0;tw(c,sd,'#8a6ab8','#e9dcf4',(Q,col,ad)=>{for(const[x,y]of[[-14,12],[16,12],[-4,24],[2,-20]])br(c,0,0,Math.atan2(y,x),Math.hypot(x,y),.7,0,Q,col,ad,0,.2)});
 E(c,0,0,4.5,4);F(c,'#e9dcf4','#8a6ab8',.35);N(c,0,0,2.8,2.4,{nl:0})}
function satg(c,s,o,R){BG(c,'#f7f1fa');E(c,0,14,22,22);F(c,'#efcde3','#8e4f8a',.4);G(c,R,60,0,14,16,16,'#9a5aa5',.6,[0,14,8,8]);E(c,0,14,8,8);F(c,'#f6effc',K.nu,.3);
 for(let i=0;i<5;i++){const a=-PI*.95+i*.45;c.beginPath();c.arc(0,14,22.3,a-.2,a+.2);c.arc(0,14,25.2,a+.2,a-.2,true);c.closePath();F(c,'#d9e6f5','#6f8fb8',.3);N(c,Math.cos(a)*23.8,14+Math.sin(a)*23.8,2.6,1,{rot:a+PI/2,nl:0})}}

const SH={round,rbc,plt,epi,sheet,ves,sp,star,rad,neu,skm,card,adi,cart,bone,ocl,hep,podo,sperm,egg,pr,lens,syn,kc,myel,satg};
function drawCell(c,q,seed){c.save();c.lineJoin='round';(SH[q[0]]||round)(c,q[1],q[2]||{},rng(seed));c.restore()}
/* a round microscope field of radius rad (µm); c is already scaled to µm and centred */
function field(c,q,seed,rad,ring){c.save();c.beginPath();c.arc(0,0,rad,0,TAU);c.fillStyle='#fdf7fa';c.fill();c.clip();drawCell(c,q,seed);const g=c.createRadialGradient(0,0,rad*.72,0,0,rad);g.addColorStop(0,'rgba(70,30,80,0)');g.addColorStop(1,'rgba(70,30,80,.2)');c.fillStyle=g;c.fillRect(-rad,-rad,rad*2,rad*2);c.restore();if(ring){c.beginPath();c.arc(0,0,rad,0,TAU);c.strokeStyle=ring;c.lineWidth=Math.max(1.5/PXU,.5);c.stroke()}}
