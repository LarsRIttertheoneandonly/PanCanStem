/* ---------- frame of the body x time view: on the floor the embryo seen from its left side (head left, back up) with
   amnion, yolk sac, cord, placenta and the mother's uterine wall; organ names; a time axis with milestones; a compass ---------- */
const ell=(x,z,rx,rz,m=48)=>Array.from({length:m+1},(_,i)=>[x+Math.cos(i/m*TAU)*rx,z+Math.sin(i/m*TAU)*rz]);
/* body outline in body units (ap -1 head .. +1 tail, dv -1 back .. +1 belly): head, back, tail, leg bud, belly, arm bud, chest, jaw */
const BOUT=[[-.98,-.1],[-.94,-.32],[-.84,-.48],[-.7,-.57],[-.54,-.58],[-.42,-.53],[-.33,-.46],[-.25,-.44],[-.05,-.47],[.2,-.48],[.45,-.45],
 [.65,-.38],[.82,-.26],[.94,-.12],[1,0],[.92,.1],[.8,.28],[.74,.42],[.76,.6],[.7,.78],[.6,.78],[.55,.58],[.5,.54],[.35,.56],[.2,.58],[.05,.6],
 [-.04,.58],[-.05,.76],[-.13,.86],[-.22,.76],[-.21,.56],[-.26,.52],[-.35,.42],[-.45,.38],[-.58,.4],[-.75,.44],[-.88,.39],[-.96,.27],[-1.01,.1],[-.98,-.1]];
const BEYE=ell(-.88,-.04,.06,.06,20),BPLA=ell(.2,1.58,.5,.14),BYOLK=ell(-.15,1.1,.14,.14,32),BAMN=ell(0,.1,1.12,.86,72),
 BCORD=[[[.12,.58],[.12,1.45]],[[.3,.58],[.3,1.45]]],BVIT=[[-.02,.6],[-.1,.97]],BUT=[[-.75,1.88],[1.15,1.88]];
const ORG=[['Brain',-.66,-.5],['Eye',-.9,-.16],['Face and jaw',-.8,.38],['Inner ear',-.44,-.12],['Neck',-.38,.33],['Heart',-.17,.52],['Lungs',-.2,.11],
 ['Liver',.06,.53],['Stomach',-.06,.27],['Pancreas',.14,.2],['Gut',.38,.47],['Kidney',.37,-.16],['Gonads',.48,-.01],['Bladder',.77,.37],['Spinal cord',.44,-.43],
 ['Spine and marrow',.62,-.3],['Skin',.18,-.56],['Arm',-.13,.8],['Leg',.65,.74],['Umbilical cord',.21,1.2],['Yolk sac',-.15,1.1],['Placenta',.2,1.58],
 ['Amnion',.74,-.76],['Uterine wall (mother)',.2,1.95],
 /* smaller places, at the centre of their cells; drawn only where they do not crowd the big names */
 ['Pituitary',-.66,.16],['Teeth',-.92,.3],['Thymus',-.23,.41],['Breast',-.06,.56],['Spleen',.03,.13],['Uterus',.64,.13]];
/* milestones on the time axis; bold ones survive when space is short */
const MILE=[[0,'Fertilization',1],[1,'Day 1'],[3,'Day 3'],[5,'Day 5 · blastocyst',1],[8,'Day 8 · implanted'],[14,'Day 14 · gastrulation',1],
 [21,'Day 21 · neural tube'],[28,'Week 4',1],[42,'Week 6'],[56,'Week 8 · organs laid down',1],[84,'Week 12'],[140,'Week 20',1],[266,'Birth',1],
 [631,'Age 1'],[4649,'Age 12 · puberty',1],[9397,'Age 25']];
const PLANES=[14,56,266,4649];
/* what is happening at a given time (days after fertilization) */
const STAGE=[[1,'One totipotent cell'],[3.6,'Cleavage: divisions without growth'],[4.5,'Morula: the cells compact'],[7,'Blastocyst: trophectoderm or inner cell mass'],
 [14,'Implantation: epiblast, hypoblast, amnion and yolk sac'],[19,'Gastrulation: endoderm and mesoderm leave the streak'],
 [28,'Neural tube closes, the heart beats, somites form'],[56,'Organogenesis: every organ is laid down'],[266,'Fetal period: cells mature, organs grow'],
 [266+365.25*10,'Childhood: immune memory, tooth roots, adrenal maturation'],[266+365.25*16,'Puberty: gametes and cycling gonads'],[1e9,'Adulthood']];
const stageAt=t=>{for(const[a,b]of STAGE)if(t<a)return b;return''};
function tfmt(t){if(t<.5)return'Fertilization';if(t<28)return'Day '+Math.round(t);if(t<259)return'Week '+Math.round(t/7);if(t<266+21)return'Birth';
 const a=(t-266)/365.25,m=Math.round(a*12);return a<1?m+(m>1?' months':' month')+' after birth':'Age '+Math.round(a)}
/* "first appears" wording for the cell sheet */
const tWhen=t=>t<.5?'at fertilization':t<266-10?'≈ '+tfmt(t).toLowerCase()+' after fertilization':t<266+21?'around birth':'≈ '+tfmt(t).replace('Age','age');
function fline(c,pts,close){let pen=0,k=0;c.beginPath();for(const[a,d]of pts){if(prj(a*STU,-3,d*STU)>NEAR){pen?c.lineTo(P3[0],P3[1]):c.moveTo(P3[0],P3[1]);pen=1;k++}else pen=0}
 if(close&&k==pts.length)c.closePath();return k}
function boxAt(c,y){const B=LP.body,x0=B.a[0]-260,x1=B.b[0]+260,z0=B.a[2]-260,z1=B.b[2]+260,q=[[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]];
 let pen=0,k=0;c.beginPath();for(const[x,z]of q){if(prj(x,y,z)>NEAR){pen?c.lineTo(P3[0],P3[1]):c.moveTo(P3[0],P3[1]);pen=1;k++}else pen=0}return k==5}
function bodyFloor(c,al,YT){c.save();c.lineWidth=1.2;c.strokeStyle=COL.mu;c.fillStyle=COL.tx;
 if(fline(c,BOUT,1)){c.globalAlpha=.05*al;c.fill();c.globalAlpha=.45*al;c.stroke()}
 c.globalAlpha=.4*al;if(fline(c,BEYE,1))c.stroke();
 c.fillStyle=LC.x.c;for(const s of[BPLA,BYOLK])if(fline(c,s,1)){c.globalAlpha=.08*al;c.fill();c.globalAlpha=.4*al;c.stroke()}
 c.globalAlpha=.32*al;for(const l of BCORD){if(fline(c,l))c.stroke()}if(fline(c,BVIT))c.stroke();
 c.setLineDash([5,6]);c.globalAlpha=.32*al;if(fline(c,BAMN,1))c.stroke();c.globalAlpha=.28*al;if(fline(c,BUT))c.stroke();c.setLineDash([]);
 /* organ names on the floor: faint, never over each other */
 const fit=placer(),pl=Math.min(1,Math.max(0,(CAM.pitch-.1)/.3));c.font=`600 10.5px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;
 if(pl>.04)for(const[t,a,d]of ORG){if(prj(a*STU,-3,d*STU)<=NEAR)continue;const w=c.measureText(t).width+4,x=P3[0],y=P3[1];
  if(fit([x-w/2,y-7,x+w/2,y+7])){c.globalAlpha=.78*al*pl;halo(c,t,x,y,COL.mu)}}
 /* thin frames at the big milestones, and the present moment while scrubbing through time */
 const pv=Math.min(1,Math.max(0,(1.38-CAM.pitch)/.3));c.lineWidth=1;c.strokeStyle=COL.mu;if(pv>.03)for(const t of PLANES){const y=frac(t)*STH;if(y>YT)break;c.globalAlpha=.12*al*pv;if(boxAt(c,y))c.stroke()}
 if(YT<Infinity&&boxAt(c,YT)){c.fillStyle=COL.ac;c.globalAlpha=.05*al;c.fill();c.strokeStyle=COL.ac;c.globalAlpha=.55*al;c.lineWidth=1.5;c.stroke()}
 c.restore()}
/* the time axis stands on the box corner that is furthest left on screen, of the two behind the middle */
function timeAxis(c,al,YT,fits){/* not from straight above, and not in close-ups, where it would cut through the cells */
 al*=Math.min(1,Math.max(0,(1.38-CAM.pitch)/.3))*Math.min(1,Math.max(0,(CAM.dist*KF/LP.body.DFIT-.22)/.18));if(al<.03)return;const B=LP.body,x0=B.a[0]-260,x1=B.b[0]+260,z0=B.a[2]-260,z1=B.b[2]+260,ym=STH*.5;
 const cs=[[x0,z0],[x1,z0],[x0,z1],[x1,z1]].map(([x,z])=>{const d=prj(x,ym,z);return{x,z,d,sx:P3[0]}}).filter(q=>q.d>NEAR).sort((a,b)=>b.d-a.d).slice(0,2).sort((a,b)=>a.sx-b.sx);
 if(!cs.length)return;const{x,z}=cs[0];c.save();c.strokeStyle=COL.mu;c.lineWidth=1.2;c.globalAlpha=.55*al;c.beginPath();let pen=0;
 for(let i=0;i<=30;i++){if(prj(x,STH*i/30,z)>NEAR){pen?c.lineTo(P3[0],P3[1]):c.moveTo(P3[0],P3[1]);pen=1}else pen=0}c.stroke();
 if(prj(x,STH+180,z)>NEAR){c.globalAlpha=.8*al;c.font=`700 11px ${FONT}`;c.textAlign='center';c.textBaseline='middle';c.lineWidth=3;halo(c,'Time ↑',P3[0],P3[1],COL.mu)}
 let mk=null;if(YT<Infinity&&prj(x,YT,z)>NEAR){const sx=P3[0],sy=P3[1],t=tfmt(TT);c.font=`800 12px ${FONT}`;const w=c.measureText(t).width+8,left=sx-14-w>=2;
  mk={sx,sy,t,left};fits(left?[sx-12-w,sy-8,sx-10,sy+8]:[sx+10,sy-8,sx+12+w,sy+8])}
 c.font=`600 11px ${FONT}`;c.textBaseline='middle';const nar=D3.W-VIS.r<520;
 for(const pass of[1,0])for(const[t,l0,big]of MILE){if(!!big!=!!pass)continue;const lab=nar?l0.split(' · ')[0]:l0;const y=frac(t)*STH;if(prj(x,y,z)<=NEAR)continue;const sx=P3[0],sy=P3[1];
  c.lineWidth=1.2;c.globalAlpha=.6*al;c.beginPath();c.moveTo(sx-5,sy);c.lineTo(sx+5,sy);c.stroke();
  const w=c.measureText(lab).width+4,left=sx-9-w>=2,r=left?[sx-9-w,sy-7,sx-8,sy+7]:[sx+8,sy-7,sx+9+w,sy+7];if(!fits(r))continue;
  c.textAlign=left?'right':'left';c.lineWidth=3;c.globalAlpha=(big?.95:.72)*al;halo(c,lab,left?sx-9:sx+9,sy,big?COL.tx:COL.mu)}
 if(mk){const{sx,sy,t,left}=mk;c.font=`800 12px ${FONT}`;
  c.globalAlpha=al;c.fillStyle=COL.ac;c.beginPath();c.arc(sx,sy,4.5,0,TAU);c.fill();c.textAlign=left?'right':'left';c.lineWidth=3.5;halo(c,t,left?sx-12:sx+12,sy,COL.ac)}
 c.restore()}
/* compass: where head, tail, back, belly and later time point on screen right now */
function compass(c,al){const W=D3.W-VIS.r,H=D3.H-vbot();if(W<260||H<200)return;const ox=W-58,oy=H-54,L=26;
 const ax=[[1,0,0,'Tail'],[-1,0,0,'Head'],[0,0,-1,'Back'],[0,0,1,'Belly'],[0,1,0,'Later']];
 const ps=ax.map(([x,y,z,t])=>({t,sx:x*R3v[0]+z*R3v[2],sy:-(x*U3v[0]+y*U3v[1]+z*U3v[2]),d:x*F3v[0]+y*F3v[1]+z*F3v[2]})).sort((a,b)=>b.d-a.d);
 c.save();c.font=`700 10.5px ${FONT}`;c.textAlign='center';c.textBaseline='middle';
 for(const p of ps){const col=p.t=='Later'?COL.ac:COL.mu,len=Math.hypot(p.sx,p.sy);c.globalAlpha=al*(.4+.45*(1-Math.max(0,p.d)));c.strokeStyle=col;c.lineWidth=2;
  c.beginPath();c.moveTo(ox,oy);c.lineTo(ox+p.sx*L,oy+p.sy*L);c.stroke();
  if(len>.3){c.lineWidth=3;halo(c,p.t,ox+p.sx*(L+13)/Math.max(.6,len)*len,oy+p.sy*(L+11)/Math.max(.6,len)*len,p.t=='Later'?COL.ac:COL.tx)}}
 c.restore()}
