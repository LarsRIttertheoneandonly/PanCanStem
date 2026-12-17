/* ---------- 3D: two arrangements of the same tree under one orbit camera.
   body: up is developmental time, fertilization on the floor and adulthood at the top. The floor is the body seen from
         its left side, head to tail and back to belly, so each cell type sits where and when it first appears
         (positions from st-layout.js and src/st.txt).
   cone: the radial tree lifted into a cone, zygote at the apex, every end state on the base ring. ---------- */
const D3={cv:document.getElementById('cv3'),W:1,H:1,init:0,anim:null,mom:null,spin:1,bar:0};D3.c=D3.cv.getContext('2d');
const FOV=50*PI/180,TF0=Math.tan(FOV/2),FN=9*PI/180,NEAR=4,BS=10,SL3=SLOTS+(Ls[0].lin!=Ls[Ls.length-1].lin?GAP:0),R3=SL3*SLOT/TAU,H3=R3*1.1;
const RG3=d=>R3*Math.pow(d/(MAXD+1.25),.85);
/* a cubic that leaves the parent heading up the time axis and reaches the child heading up it too */
function bez(o,x0,y0,z0,x1,y1,z1){const ym=(y0+y1)/2;for(let i=0;i<=BS;i++){const s=i/BS,a=(1-s)**3,b=3*(1-s)**2*s,c=3*(1-s)*s*s,d=s**3;
 o[i*3]=(a+b)*x0+(c+d)*x1;o[i*3+1]=a*y0+(b+c)*ym+d*y1;o[i*3+2]=(a+b)*z0+(c+d)*z1}return o}
for(const n of all){n.a3=(n.sc+.5)/SL3*TAU;n.r3=n.kids.length?RG3(n.dep):R3;n.t=STT[n.i]/10;n.em=new Float32Array(BS*3+3);
 n.P={cone:[Math.cos(n.a3)*n.r3,n.kids.length?H3-n.dep*H3/(MAXD+1):0,Math.sin(n.a3)*n.r3],body:[STX[n.i],STY[n.i],STZ[n.i]]}}
for(const n of all){const p=n.par;if(!p)continue;
 /* cone edge: an arc around the axis at the parent's level, then a straight run down to the child */
 const da=n.a3-p.a3,seg=Math.min(64,Math.max(1,Math.ceil(Math.abs(da)*p.r3/140))),q=[],py=p.P.cone[1];
 for(let i=0;i<=seg;i++){const a=p.a3+da*i/seg;q.push(Math.cos(a)*p.r3,py,Math.sin(a)*p.r3)}q.push(...n.P.cone);
 const b=p.P.body,c=n.P.body;n.E={cone:new Float32Array(q),body:bez(new Float32Array(BS*3+3),b[0],b[1],b[2],c[0],c[1],c[2])}}
/* each arrangement: bounds, centre, radius and the view that shows all of it */
function lay(k,f,dy,pitch,yaw){const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];let r=0;
 for(const n of all)for(let j=0;j<3;j++){a[j]=Math.min(a[j],n.P[k][j]);b[j]=Math.max(b[j],n.P[k][j])}
 const c=a.map((v,j)=>(v+b[j])/2);for(const n of all){const p=n.P[k];r=Math.max(r,Math.hypot(p[0]-c[0],p[1]-c[1],p[2]-c[2]))}r+=90;
 const df=r/Math.sin(FOV/2)*f;return{k,a,b,c,RB:r,DFIT:df,fit:{tx:c[0],ty:c[1]+dy*r,tz:c[2],pitch,yaw,dist:df,fov:FOV}}}
const LP={cone:lay('cone',1.02,-.08,.3,.55),body:lay('body',.84,-.03,.2,.42)};
let L3=LP.body,MO=null,TT=Infinity,GROW=null;
const shown=n=>n.t<=TT,setW=k=>{for(const n of all){[n.wx,n.wy,n.wz]=n.P[k];if(n.E)n.e3=n.E[k]}};setW(L3.k);
/* the time axis: milestones and their heights (fractions of STH), log-interpolated between */
const TMAX=STS[STS.length-1][0];
function frac(t){if(!(t>0))return 0;for(let i=1;i<STS.length;i++){const[a,fa]=STS[i-1],[b,fb]=STS[i];if(t<=b)return fa+(Math.log1p(t)-Math.log1p(a))/(Math.log1p(b)-Math.log1p(a))*(fb-fa)}return 1}
function tOf(f){if(f<=0)return 0;for(let i=1;i<STS.length;i++){const[a,fa]=STS[i-1],[b,fb]=STS[i];if(f<=fb)return Math.expm1(Math.log1p(a)+(f-fa)/(fb-fa)*(Math.log1p(b)-Math.log1p(a)))}return TMAX}
const CAM={...L3.fit},NX=new Float32Array(all.length),NY=new Float32Array(all.length),NZ=new Float32Array(all.length);
/* camera frame: r right, u up, f forward; C the eye */
let C3=[0,0,0],R3v=[1,0,0],U3v=[0,1,0],F3v=[0,0,-1],FL=500,CX=0,CY=0,KF=1;
const vbot=()=>Math.max(VIS.b,D3.bar);
function basis(){const cp=Math.cos(CAM.pitch),sp=Math.sin(CAM.pitch),cy=Math.cos(CAM.yaw),sy=Math.sin(CAM.yaw);
 C3=[CAM.tx+CAM.dist*cp*sy,CAM.ty+CAM.dist*sp,CAM.tz+CAM.dist*cp*cy];R3v=[cy,0,-sy];U3v=[-sy*sp,cp,-cy*sp];F3v=[-cp*sy,-sp,-cp*cy];
 const vw=D3.W-VIS.r,vh=D3.H-vbot(),tf=Math.tan(CAM.fov/2);KF=tf/TF0;FL=.5*Math.min(vw,vh)/tf;CX=vw/2;CY=vh/2}
/* project a world point; returns depth (z<NEAR means behind the eye) and writes screen x,y into P3 */
const P3=[0,0];
function prj(x,y,z){const dx=x-C3[0],dy=y-C3[1],dz=z-C3[2],zc=dx*F3v[0]+dy*F3v[1]+dz*F3v[2];if(zc>NEAR){P3[0]=CX+FL*(dx*R3v[0]+dz*R3v[2])/zc;P3[1]=CY-FL*(dx*U3v[0]+dy*U3v[1]+dz*U3v[2])/zc}return zc}
function coneFloor(c,al){/* lineage sectors on the base, faint rings every fourth decision level, the axis */
 for(const s of SECT){const a0=(s.a.s-.15)/SL3*TAU,a1=(s.b.s+1.15)/SL3*TAU,m=Math.max(2,Math.ceil((a1-a0)/.04)),o=[];let ok=1;
  for(let i=0;i<=m&&ok;i++){const a=a0+(a1-a0)*i/m;if(prj(Math.cos(a)*(R3+150),0,Math.sin(a)*(R3+150))<=NEAR)ok=0;else o.push(P3[0],P3[1])}
  for(let i=m;i>=0&&ok;i--){const a=a0+(a1-a0)*i/m;if(prj(Math.cos(a)*R3*.62,0,Math.sin(a)*R3*.62)<=NEAR)ok=0;else o.push(P3[0],P3[1])}
  if(!ok)continue;c.beginPath();c.moveTo(o[0],o[1]);for(let i=2;i<o.length;i+=2)c.lineTo(o[i],o[i+1]);c.closePath();c.fillStyle=LC[s.lin].c;c.globalAlpha=.09*al;c.fill()}
 c.strokeStyle=COL.mu;c.lineWidth=1;
 for(let d=4;d<=MAXD;d+=4){const r=RG3(d),y=H3-d*H3/(MAXD+1);c.globalAlpha=.2*al;c.beginPath();let pen=0;
  for(let i=0;i<=96;i++){const a=i/96*TAU;if(prj(Math.cos(a)*r,y,Math.sin(a)*r)>NEAR){pen?c.lineTo(P3[0],P3[1]):c.moveTo(P3[0],P3[1]);pen=1}else pen=0}c.stroke()}
 c.globalAlpha=.16*al;c.setLineDash([4,6]);c.beginPath();if(prj(0,H3,0)>NEAR){c.moveTo(P3[0],P3[1]);if(prj(0,0,0)>NEAR)c.lineTo(P3[0],P3[1])}c.stroke();c.setLineDash([])}
D3.draw=function(){const c=D3.c,W=D3.W,H=D3.H;basis();c.setTransform(1,0,0,1,0,0);c.clearRect(0,0,D3.cv.width,D3.cv.height);c.setTransform(DPR,0,0,DPR,0,0);
 const[mx,my,mz]=L3.c,zm=prj(mx,my,mz),zN=zm-L3.RB,zF=zm+L3.RB,fk=.72*Math.min(1,.25+KF),fog=z=>1-fk*Math.pow(Math.min(1,Math.max(0,(z-zN)/(zF-zN))),1.25);
 for(const n of all){const z=prj(n.wx,n.wy,n.wz);NZ[n.i]=z;NX[n.i]=P3[0];NY[n.i]=P3[1]}
 c.lineJoin='round';c.lineCap='round';
 /* the floor of whichever arrangement is showing; both, cross-faded, during a morph */
 const fb=MO?(MO.b=='body'?MO.e:1-MO.e):L3.k=='body'?1:0,YT=TT<TMAX?frac(TT)*STH:Infinity;
 if(fb<1)coneFloor(c,1-fb);if(fb>0)bodyFloor(c,fb,YT);
 /* edges and cells together, far to near; in the body view an edge to a cell not yet born grows up to the current time */
 const ord=[];for(const n of all)if(NZ[n.i]>NEAR)ord.push(n);ord.sort((a,b)=>NZ[b.i]-NZ[a.i]);
 const grow=L3.k=='body'&&!MO;
 const edge=(n,w,col,al)=>{let cut=Infinity;if(!shown(n)){if(!grow||!n.par||!shown(n.par))return;cut=YT}
  const q=n.e3;c.beginPath();let pen=0,px=q[0],py=q[1],pz=q[2];
  for(let i=0;i<q.length;i+=3){let x=q[i],y=q[i+1],z=q[i+2];
   if(y>cut){const u=(cut-py)/((y-py)||1);x=px+(x-px)*u;z=pz+(z-pz)*u;y=cut;i=q.length}
   if(prj(x,y,z)>NEAR){pen?c.lineTo(P3[0],P3[1]):c.moveTo(P3[0],P3[1]);pen=1}else pen=0;px=x;py=y;pz=z}
  c.strokeStyle=col;c.lineWidth=w;c.globalAlpha=al;c.stroke()};
 const pf=z=>Math.min(2.2,Math.max(.55,L3.DFIT/(z*KF))),pth=SEL?path(SEL):[],lim=JR.on?Math.min(pth.length,JR.i+1):pth.length;
 for(const n of ord){const z=NZ[n.i],fa=fog(z),sx=NX[n.i],sy=NY[n.i],rs=n.rf*FL/z;
  if(n.par){const on=!!(SEL&&(PATH.has(n)||SUB.has(n)));edge(n,Math.min(7,(.6+.22*Math.sqrt(n.lc))*pf(z)),SEL&&!on?LC[n.lin].d:LC[n.lin].c,fa)}
  if(!shown(n)||sx+rs<0||sx-rs>W||sy+rs<0||sy-rs>H)continue;sprite(c,n,sx,sy,rs,fa)}
 /* the chosen path stays visible through everything in front of it */
 for(let i=1;i<lim;i++){const n=pth[i];edge(n,2.4+.2*Math.sqrt(n.lc),LC[n.lin].c,NZ[n.i]>NEAR?Math.max(.5,fog(NZ[n.i])):.5)}
 c.globalAlpha=1;
 for(const n of HOT){const z=NZ[n.i];if(z<=NEAR||!shown(n))continue;const r=Math.max(n.rf*FL/z+6,7);hotRing(c,NX[n.i],NY[n.i],r,fog(z))}
 if(SEL&&NZ[SEL.i]>NEAR&&shown(SEL))selRing(c,NX[SEL.i],NY[SEL.i],Math.max(SEL.rf*FL/NZ[SEL.i],5)+3);
 if(MARB&&MARB.v===D3){const z=prj(MARB.x,MARB.y,MARB.z);if(z>NEAR)marble(c,P3[0],P3[1],Math.max(6,Math.min(40,24*FL/z)))}
 /* labels: the chosen path first, then the nearest big cells, then the biggest branch points */
 const fits=placer(),seen=new Set(),mlc=Math.max(1,14*CAM.dist*KF/L3.DFIT),rsz=n=>n.rf*FL/NZ[n.i];c.textBaseline='middle';c.lineWidth=3.5;
 if(fb>0)timeAxis(c,fb,YT,fits);
 if(fb<1&&CAM.dist>R3*.75){c.font=`700 11.5px ${FONT}`;c.textAlign='center';
  for(const s of SECT){if(s.n<3)continue;const am=(s.a.s+s.b.s+1)/2/SL3*TAU,z=prj(Math.cos(am)*(R3+520),-40,Math.sin(am)*(R3+520));if(z<=NEAR)continue;
   const t=L[s.lin][0],w=c.measureText(t).width+6,sx=P3[0],sy=P3[1];if(sx<w/2||sx>W-VIS.r-w/2||sy<10||sy>H-vbot()-10)continue;
   if(fits([sx-w/2,sy-8,sx+w/2,sy+8])){c.globalAlpha=fog(z)*(1-fb);halo(c,t,sx,sy,s.lin=='r'?COL.mu:LC[s.lin].c)}}}
 /* during a journey: only the road travelled plus the alternatives at the decision just made */
 const cand=pth.slice(0,lim).reverse();
 if(JR.on){const pa=JR.steps[JR.i-1];if(pa)for(const k of pa.kids)cand.push(k)}
 else{for(const n of ord.filter(n=>shown(n)&&rsz(n)>=7).sort((a,b)=>rsz(b)-rsz(a)).slice(0,90))cand.push(n);
  for(const n of INL){if(n.lc<mlc)break;cand.push(n)}}
 let cnt=0;c.textAlign='left';
 for(const n of cand){if(cnt>50||seen.has(n))continue;seen.add(n);const z=NZ[n.i];if(z<=NEAR||!shown(n))continue;const sx=NX[n.i],sy=NY[n.i],rs=rsz(n);
  if(sx<-40||sx>W+40||sy<-20||sy>H+20)continue;const big=n===SEL||PATH.has(n),f=big?12.5:11.5,w=txw(n)*f+6,key=n===SEL||(JR.on&&n===JR.steps[JR.i]),RE=W-VIS.r-(VIS.r?6:58),o=Math.max(rs,2)+5;let lx=sx+o;
  if(!key&&(sy<9||sy>H-vbot()-9))continue;
  if(lx+w>RE){const l2=sx-o-w+6;if(l2>=2)lx=l2;else if(key)lx=Math.max(2,RE-w);else continue}else if(lx<2){if(key)lx=2;else continue}
  if(!fits([lx,sy-8,lx+w,sy+8]))continue;cnt++;c.font=`${big?700:600} ${f}px ${FONT}`;c.globalAlpha=key?1:Math.max(.5,fog(z));halo(c,n.nm,lx,sy,dim(n)?COL.mu:COL.tx)}
 c.globalAlpha=1;if(fb>0)compass(c,fb)};
D3.step=dt=>{let more=false;const now=performance.now();if(D3.anim){if(D3.anim(now))more=true;else D3.anim=null}
 if(MO){const p=Math.min(1,(now-MO.t0)/MO.dur),e=p<.5?4*p*p*p:1-(-2*p+2)**3/2,A=MO.a,B=MO.b;MO.e=e;
  for(const n of all){const a=n.P[A],b=n.P[B];n.wx=a[0]+(b[0]-a[0])*e;n.wy=a[1]+(b[1]-a[1])*e;n.wz=a[2]+(b[2]-a[2])*e}
  for(const n of all)if(n.par)n.e3=bez(n.em,n.par.wx,n.par.wy,n.par.wz,n.wx,n.wy,n.wz);
  if(p>=1){MO=null;setW(B)}more=true}
 if(GROW){const g=GROW,p=Math.min(1,(now-g.t0)/g.ms);setTF(g.f0+(g.f1-g.f0)*Math.pow(p,g.pw||1),1);if(D3.follow&&L3.k=='body'&&!MO)follow(dt);
  if(p>=1&&GROW===g){GROW=null;setTF(g.f1);if(D3.follow){fly3({...L3.fit,yaw:CAM.yaw},1600)}}more=true}
 const m=D3.mom;if(m){CAM.yaw-=m.vx*dt*.0055;CAM.pitch+=m.vy*dt*.0055;const f=Math.pow(.92,dt/16);m.vx*=f;m.vy*=f;if(Math.hypot(m.vx,m.vy)<.01)D3.mom=null;else more=true}
 if(D3.spin&&!D3.anim&&!m&&!D3.drag){CAM.yaw+=dt*.00016;more=true}d3Clamp();return more};
function d3Clamp(){CAM.pitch=Math.min(1.53,Math.max(-.3,CAM.pitch));const kf=Math.tan(CAM.fov/2)/TF0;CAM.dist=Math.min(L3.DFIT*2.2/kf,Math.max(40/kf,CAM.dist));
 const[cx,,cz]=L3.c,m=L3.RB+900,dx=CAM.tx-cx,dz=CAM.tz-cz,r=Math.hypot(dx,dz);if(r>m){CAM.tx=cx+dx*m/r;CAM.tz=cz+dz*m/r}
 CAM.ty=Math.min(L3.b[1]+600,Math.max(L3.a[1]-600,CAM.ty))}
/* switch arrangement: every cell glides to its new place while the camera moves to the new overview */
D3.layout=k=>{if(MO){MO=null;setW(L3.k)}if(L3.k==k)return;MO={t0:performance.now(),dur:1500,a:L3.k,b:k,e:0};L3=LP[k];fly3({...L3.fit,yaw:CAM.yaw},1500)};
/* camera flight: ease between views, pulling back in the middle when the move is long */
function fly3(to,ms){D3.mom=null;D3.follow=0;to={fov:FOV,...to};const fr={...CAM},g0=Math.log(Math.tan(fr.fov/2)),g1=Math.log(Math.tan(to.fov/2)),dyw=((to.yaw-fr.yaw)%TAU+TAU*1.5)%TAU-TAU/2,dT=Math.hypot(to.tx-fr.tx,to.ty-fr.ty,to.tz-fr.tz),
 bump=Math.log(1+dT/Math.max(fr.dist*Math.exp(g0),to.dist*Math.exp(g1))/TF0)*.9,dur=Math.max(1,ms??Math.min(1800,520+bump*520+Math.abs(dyw)*180)),t0=performance.now(),l0=Math.log(fr.dist)+g0,l1=Math.log(to.dist)+g1;
 D3.anim=t=>{const p=Math.min(1,(t-t0)/dur),e=p<.5?2*p*p:1-(-2*p+2)**2/2;CAM.tx=fr.tx+(to.tx-fr.tx)*e;CAM.ty=fr.ty+(to.ty-fr.ty)*e;CAM.tz=fr.tz+(to.tz-fr.tz)*e;
  CAM.yaw=fr.yaw+dyw*e;CAM.pitch=fr.pitch+(to.pitch-fr.pitch)*e;const g=g0+(g1-g0)*e;CAM.fov=2*Math.atan(Math.exp(g));CAM.dist=Math.exp(l0+(l1-l0)*e+bump*Math.sin(PI*e)-g);return p<1};D3.need()}
const yawOut=n=>L3.k=='cone'&&n.r3>1?Math.atan2(Math.cos(n.a3),Math.sin(n.a3)):CAM.yaw;
const vmin3=()=>Math.min(D3.W-VIS.r,D3.H-vbot());
D3.fit=ms=>fly3({...L3.fit,yaw:CAM.yaw},ms);
D3.show=(n,ms)=>{const fl=.5*vmin3()/Math.tan(FOV/2);fly3({tx:n.wx,ty:n.wy,tz:n.wz,yaw:yawOut(n),pitch:.38,dist:Math.max(80,2*n.rf*fl/(.3*vmin3()))},ms)};
D3.lin=l=>{if(L3.k=='body'){const ns=all.filter(n=>n.lin==l&&shown(n));if(!ns.length)return;const a=[1e9,1e9,1e9],b=[-1e9,-1e9,-1e9];
  for(const n of ns)for(let j=0;j<3;j++){a[j]=Math.min(a[j],n.P.body[j]);b[j]=Math.max(b[j],n.P.body[j])}
  const r=Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/2+150;fly3({tx:(a[0]+b[0])/2,ty:(a[1]+b[1])/2,tz:(a[2]+b[2])/2,yaw:CAM.yaw,pitch:Math.max(.12,Math.min(.6,CAM.pitch)),dist:Math.max(900,r/Math.sin(FOV/2))});return}
 const s=SECT.filter(q=>q.lin==l).sort((p,q)=>q.n-p.n)[0];if(!s)return;const a0=s.a.s/SL3*TAU,a1=(s.b.s+1)/SL3*TAU,am=(a0+a1)/2,ch=2*R3*Math.sin(Math.min(PI,a1-a0)/2);
 fly3({tx:Math.cos(am)*R3*.82,ty:H3*.2,tz:Math.sin(am)*R3*.82,yaw:Math.atan2(Math.cos(am),Math.sin(am)),pitch:.42,dist:Math.max(ch,H3*.45)/2/Math.tan(FOV/2)*1.3})};
D3.ensure=n=>{basis();const z=prj(n.wx,n.wy,n.wz),m=30;if(z<=NEAR||P3[0]<m||P3[1]<m||P3[0]>D3.W-VIS.r-m||P3[1]>D3.H-vbot()-m||n.rf*FL/z<3)
 fly3({tx:n.wx,ty:n.wy,tz:n.wz,yaw:yawOut(n),pitch:Math.max(.25,CAM.pitch),dist:Math.min(CAM.dist*KF,L3.DFIT*.5)})};
D3.track=n=>{const p=n.par,L2=Math.hypot(n.wx-p.wx,n.wy-p.wy,n.wz-p.wz);fly3({tx:(p.wx+n.wx)/2,ty:(p.wy+n.wy)/2,tz:(p.wz+n.wz)/2,yaw:yawOut(n),pitch:L3.k=='body'?.3:.5,dist:Math.max(520,L2*1.3+320)},700)};
D3.scr=n=>{basis();prj(n.wx,n.wy,n.wz);return[P3[0],P3[1]]};
/* the points of the edge into a cell, for the journey marble */
D3.epts=n=>{const q=n.e3,o=[];for(let i=0;i<q.length;i+=3)o.push([q[i],q[i+1],q[i+2]]);return o};
/* zoom about a screen point: the world point under it stays put */
function d3ZoomAt(px,py,s,anim){basis();const k=CAM.dist/FL,ox=(px-CX)*k,oy=-(py-CY)*k,P=[CAM.tx+R3v[0]*ox+U3v[0]*oy,CAM.ty+U3v[1]*oy,CAM.tz+R3v[2]*ox+U3v[2]*oy];
 const ns=Math.min(L3.DFIT*2.2/KF,Math.max(40/KF,CAM.dist*s))/CAM.dist,to={...CAM,tx:P[0]+(CAM.tx-P[0])*ns,ty:P[1]+(CAM.ty-P[1])*ns,tz:P[2]+(CAM.tz-P[2])*ns,dist:CAM.dist*ns};
 if(anim)fly3(to,320);else{Object.assign(CAM,to);D3.need()}}
D3.zoom=f=>d3ZoomAt((D3.W-VIS.r)/2,(D3.H-vbot())/2,1/f,1);
function d3Pan(dx,dy){const k=CAM.dist/FL;CAM.tx-=(R3v[0]*dx-U3v[0]*dy)*k;CAM.ty+=U3v[1]*dy*k;CAM.tz-=(R3v[2]*dx-U3v[2]*dy)*k}
D3.hit=(px,py)=>{basis();let best=null,bz=1e12,bd=1e9;
 for(const n of all){const z=NZ[n.i];if(z<=NEAR||!shown(n))continue;const rs=n.rf*FL/z,d=Math.hypot(px-NX[n.i],py-NY[n.i]);
  if(d<Math.max(rs,4)){if(z<bz){bz=z;best=n}}else if(!best&&d<14&&d<bd){bd=d;best=n;bz=1e12}}return best};
D3.resize=(w,h)=>{D3.W=w;D3.H=h;D3.cv.width=Math.round(w*DPR);D3.cv.height=Math.round(h*DPR);D3.init=1;D3.need()};
/* presets. body: the body plan from above (head left, back up) or the timeline from the side; cone: top or side */
D3.view=p=>{const top=p>1.2;if(L3.k=='body'){const B=LP.body,vw=D3.W-VIS.r,vh=D3.H-vbot(),fl=.5*Math.min(vw,vh)/Math.tan(FN/2),
  x0=B.a[0]-260,x1=B.b[0]+260,z0=B.a[2]-260,z1=B.b[2]+260;
  /* a long lens from far away, so the body plan and the timeline read nearly flat, like a drawing */
  /* on a phone the zoom buttons cover the right edge and the time labels are short */
  const nar=vw<520,rm=nar?50:0;
  if(top){const s=Math.min((vw-40-rm)/(x1-x0),(vh-24)/(z1-z0))/1.12;fly3({tx:(x0+x1+rm/s)/2,ty:0,tz:(z0+z1)/2,yaw:0,pitch:1.53,fov:FN,dist:fl/s},1200)}
  else{const lm=nar?66:176,s=Math.min((vw-lm-rm-24)/(x1-x0),(vh-40)/(STH+520)),m=lm/s;fly3({tx:(x0-m+x1+rm/s)/2,ty:STH*.5+40,tz:(z0+z1)/2,yaw:0,pitch:.05,fov:FN,dist:fl/s},1200)}return}
 fly3({...CAM,fov:FOV,pitch:p,dist:top?L3.DFIT*.98:CAM.dist*KF,tx:top?0:CAM.tx,tz:top?0:CAM.tz},900)};
/* while development plays from the start, the camera keeps what exists so far in frame */
function follow(dt){let a0=1e9,b0=-1e9,a2=1e9,b2=-1e9;for(const n of all)if(shown(n)){const p=n.P.body;a0=Math.min(a0,p[0]);b0=Math.max(b0,p[0]);a2=Math.min(a2,p[2]);b2=Math.max(b2,p[2])}
 const f=frac(TT),yt=f*STH,r=Math.max(560,Math.hypot(b0-a0,yt,b2-a2)/2+220),k=1-Math.exp(-dt/500),F=L3.fit,
  to={tx:(a0+b0)/2,ty:yt*.5,tz:(a2+b2)/2,pitch:F.pitch+.32*(1-f)*(1-f),dist:Math.min(F.dist,r/Math.sin(FOV/2)*.92)};for(const j in to)CAM[j]+=(to[j]-CAM[j])*k}
D3.followStart=()=>{CAM.fov=FOV;D3.follow=1;D3.anim=null;follow(1e9);D3.need()};
loop(D3);
/* input: one finger turns, two fingers pinch and move, right button or shift-drag moves, wheel zooms */
{const cv=D3.cv,PT=new Map();let gs=null,tap=null;const rel=e=>{const b=cv.getBoundingClientRect();return[e.clientX-b.left,e.clientY-b.top]};
 cv.addEventListener('contextmenu',e=>e.preventDefault());
 cv.addEventListener('pointerdown',e=>{cv.setPointerCapture(e.pointerId);const p=rel(e);PT.set(e.pointerId,p);D3.mom=null;D3.anim=null;D3.drag=1;D3.follow=0;stopJourney(1);setSpin(0);
  if(PT.size==1)gs={t:performance.now(),lt:performance.now(),vx:0,vy:0,moved:0,multi:0,pan:e.button==2||e.shiftKey};
  else if(PT.size==2&&gs){const[a,b]=[...PT.values()];gs.multi=1;gs.d0=Math.hypot(a[0]-b[0],a[1]-b[1]);gs.k0=CAM.dist;gs.m=[(a[0]+b[0])/2,(a[1]+b[1])/2]}});
 cv.addEventListener('pointermove',e=>{if(!PT.has(e.pointerId)||!gs)return;const p=rel(e),q=PT.get(e.pointerId);PT.set(e.pointerId,p);basis();
  if(PT.size==1&&!gs.multi){const dx=p[0]-q[0],dy=p[1]-q[1];gs.moved+=Math.abs(dx)+Math.abs(dy);
   if(gs.pan)d3Pan(dx,dy);else{CAM.yaw-=dx*.0055;CAM.pitch+=dy*.0055;const t=performance.now(),dt=Math.max(1,t-gs.lt);gs.vx=gs.vx*.6+dx/dt*.4;gs.vy=gs.vy*.6+dy/dt*.4;gs.lt=t}D3.need()}
  else if(PT.size==2){const[a,b]=[...PT.values()],d=Math.hypot(a[0]-b[0],a[1]-b[1]),m=[(a[0]+b[0])/2,(a[1]+b[1])/2];
   CAM.dist=Math.min(L3.DFIT*2.2/KF,Math.max(40/KF,gs.k0*gs.d0/Math.max(1,d)));d3Pan(m[0]-gs.m[0],m[1]-gs.m[1]);gs.m=m;gs.moved=99;D3.need()}});
 const up=e=>{if(!PT.has(e.pointerId))return;const p=PT.get(e.pointerId);PT.delete(e.pointerId);if(!gs){D3.drag=0;return}if(PT.size){gs.multi=1;return}D3.drag=0;
  const t=performance.now();
  if(!gs.multi&&gs.moved<10&&t-gs.t<450){if(tap&&t-tap.t<320&&Math.hypot(p[0]-tap.p[0],p[1]-tap.p[1])<36){clearTimeout(tap.h);tap=null;d3ZoomAt(p[0],p[1],1/2.6,1)}
   else tap={t,p,h:setTimeout(()=>{tap=null;const n=D3.hit(p[0],p[1]);if(n)pick(n,0)},260)}}
  else if(!gs.multi&&!gs.pan&&t-gs.lt<80&&Math.hypot(gs.vx,gs.vy)>.08){D3.mom={vx:gs.vx,vy:gs.vy};D3.need()}gs=null};
 cv.addEventListener('pointerup',up);cv.addEventListener('pointercancel',up);
 cv.addEventListener('wheel',e=>{e.preventDefault();D3.follow=0;stopJourney(1);setSpin(0);const p=rel(e);d3ZoomAt(p[0],p[1],Math.exp(e.deltaY*(e.ctrlKey?.01:.0016)))},{passive:false})}
D3.key=k=>{if(k=='+'||k=='=')D3.zoom(1.6);else if(k=='-')D3.zoom(1/1.6);else if(k=='0')D3.fit();
 else if(k.startsWith('Arrow')){setSpin(0);D3.follow=0;CAM.yaw+=k=='ArrowLeft'?.12:k=='ArrowRight'?-.12:0;CAM.pitch+=k=='ArrowUp'?.08:k=='ArrowDown'?-.08:0;D3.need()}else return 0;return 1};
