/* ---------- fate journey: a marble rolls from the zygote down the path, pausing at every decision ---------- */
const JR={on:0,steps:[],i:0,ph:0,t0:0,el:0,pts:null,cum:null,paused:0,target:null},JMOVE=950,JHOLD=1400;
function startJourney(n){const p=path(n);if(p.length<2)return;if(VIEW=='list')view('pyr');setSpin(0);
 JR.on=1;JR.steps=p;JR.target=n;JR.paused=0;closeSh(1);setSel(n);$jr.hidden=false;$('c3').hidden=true;barH();hideHint();GROW=null;jrGo(1);TICK=jrTick;AV.need()}
function jrGo(i){JR.i=i;JR.ph=0;JR.t0=0;JR.el=0;const n=JR.steps[i],pts=AV.epts(n),cum=[0];
 for(let j=1;j<pts.length;j++){let d=0;for(let q=0;q<pts[j].length;q++)d+=(pts[j][q]-pts[j-1][q])**2;cum.push(cum[j-1]+Math.sqrt(d))}
 JR.pts=pts;JR.cum=cum;jrCard();AV.track(n);setMarb(0)}
function setMarb(f){const c=JR.cum,d=f*c[c.length-1];let j=1;while(j<c.length-1&&c[j]<d)j++;const a=JR.pts[j-1],b=JR.pts[j],u=Math.min(1,Math.max(0,(d-c[j-1])/((c[j]-c[j-1])||1)));
 MARB={v:AV,x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,z:a.length>2?a[2]+(b[2]-a[2])*u:0};
 /* in body x time, the world grows with the marble: only what exists by then is drawn */
 if(AV===D3&&L3.k=='body'&&!MO)setTF(Math.min(1,MARB.y/STH+.003),1)}
function jrTick(t){if(!JR.on||JR.paused)return 0;if(!JR.t0)JR.t0=t-JR.el;const e=t-JR.t0;
 if(JR.ph==0){const p=Math.min(1,e/JMOVE);setMarb(p<.5?2*p*p:1-(-2*p+2)**2/2);if(p>=1){JR.ph=1;JR.t0=t;JR.el=0}return 1}
 if(e>JHOLD){if(JR.i>=JR.steps.length-1){endJourney(1);return 0}jrGo(JR.i+1)}return 1}
function jrPause(){JR.paused=!JR.paused;if(JR.paused)JR.el=performance.now()-JR.t0;else{JR.t0=0;AV.track(JR.steps[JR.i]);AV.need()}jrCard()}
function stopJourney(){if(JR.on&&!JR.paused)jrPause()}
function endJourney(open){if(!JR.on)return;JR.on=0;TICK=null;MARB=null;$jr.hidden=true;$('c3').hidden=VIEW!='3d';barH();syncVis();
 if(TT<Infinity&&VIEW=='3d'){const f=+$tsl.value/1000;GROW={f0:f,f1:1,t0:performance.now(),ms:2600};D3.need()}if(open)pick(JR.target,0);else AV.need()}
function jrCard(){const n=JR.steps[JR.i],N=JR.steps.length-1,ch=(a,cl,m)=>a.slice(0,m).map(g=>`<span class="chip ${cl}">${esc(g)}</span>`).join('');
 $jr.innerHTML=`<div class="jh"><span class="jn">${esc(n.nm)}</span><span class="js">step ${JR.i} of ${N} · ${tfmt(n.t)}</span></div>
 <div class="jg">${ch(n.on,'on',4)}${ch(n.off,'off',2)}${ch(n.sig,'sg',2)}</div>
 <div class="jc"><button data-j="p" aria-label="Previous step">◀</button><button data-j="t" aria-label="${JR.paused?'Play':'Pause'}">${JR.paused?'▶':'❚❚'}</button><button data-j="n" aria-label="Next step">▶▶</button><button class="jx" data-j="x" aria-label="Stop the journey">✕</button></div>`;syncVis()}
$jr.addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(!b)return;const j=b.dataset.j;
 if(j=='x')endJourney(0);else if(j=='t')jrPause();
 else if(j=='p'){if(JR.i>1){JR.paused=0;jrGo(JR.i-1);AV.need()}}
 else if(j=='n'){if(JR.i<JR.steps.length-1){JR.paused=0;jrGo(JR.i+1);AV.need()}else endJourney(1)}});
/* ---------- views: pyramid, 3D, list ---------- */
function setSpin(on){D3.spin=on?1:0;$('spin').setAttribute('aria-pressed',on?'true':'false');if(on)D3.need()}
$('spin').onclick=()=>setSpin(!D3.spin);$('vtop').onclick=()=>{setSpin(0);D3.view(1.5)};$('vside').onclick=()=>{setSpin(0);D3.view(.1)};
/* arrangement: body x time, or the lineage cone */
function setLay(k){D3.layout(k);for(const b of document.querySelectorAll('[data-l]'))b.setAttribute('aria-pressed',b.dataset.l==k);
 $('vtop').textContent=k=='body'?'Body plan':'Top';$('vside').textContent=k=='body'?'Timeline':'Side';$('tl').classList.toggle('cone',k=='cone')}
document.querySelectorAll('[data-l]').forEach(b=>b.onclick=()=>{endJourney(0);setLay(b.dataset.l)});
/* developmental time: the slider runs evenly along the time axis, so every stage gets room */
const $tsl=$('tsl'),$tcap=$('tcap'),$tplay=$('tplay');
function setTF(f,anim){f=Math.min(1,Math.max(0,f));TT=f>=.9995?Infinity:tOf(f);if(!anim)GROW=null;$tsl.value=Math.round(f*1000);
 const t=TT===Infinity?TMAX:TT,k=all.reduce((s,n)=>s+(n.t<=t),0);
 $tcap.innerHTML=TT===Infinity?`<b>All stages</b> · ${all.length} cell states, from the zygote to adult cells`:`<b>${tfmt(t)}</b> · ${esc(stageAt(t))} · ${k} cell states`;
 $tplay.textContent=GROW?'❚❚':'▶';$tplay.setAttribute('aria-label',GROW?'Pause':'Play development');D3.need()}
/* from the start, the first days get more of the run: a power curve on the slider's own (already log-like) scale */
function grow(f0,ms,pw){GROW={f0,f1:1,t0:performance.now(),ms:Math.max(300,ms),pw:pw||1};setTF(f0,1)}
$tsl.addEventListener('input',()=>{setSpin(0);D3.follow=0;setTF($tsl.value/1000)});
$tplay.onclick=()=>{if(GROW){GROW=null;setTF($tsl.value/1000)}else{const f=$tsl.value/1000,f0=f>=.999?0:f;if(f0)grow(f0,16000*(1-f0));else{grow(0,16000,1.35);if(L3.k=='body')D3.followStart()}}};
/* how to read the map: the axes, the controls and what is approximate */
const ABOUT=`<h2>How to read the 3D map</h2><div class="ab">
<h3>Up: developmental time</h3><p>Fertilization is on the floor and age 25 at the top. The scale is stretched like a logarithm so the first days, when most decisions are made, get room: the first five days take the lowest tenth, and birth is three quarters of the way up. The time axis marks the milestones.</p>
<h3>The floor: the body seen from its left side</h3><p>Head to tail runs one way, back to belly the other, as in the outline on the floor. The placenta, umbilical cord and yolk sac lie outside the body on the belly side; the amnion arches over the back.</p>
<h3>Each cell: where and when its type first appears</h3><p>A line leaves every cell upwards and bends over to each cell type it gives rise to. Up the lines you move forward in time; across the floor you move through the body.</p>
<h3>Controls</h3><ul><li><b>Slider and ▶</b>: the embryo at one moment. Cells not yet born are hidden and lines grow up to the present.</li>
<li><b>Body plan</b> shows the floor from straight above, drawn flat; <b>Timeline</b> shows time from the side, drawn flat.</li>
<li><b>Cone</b> arranges the same tree by lineage only.</li>
<li><b>Follow this fate</b>, in any cell's sheet: a marble runs from the zygote to that cell and the world grows with it.</li></ul>
<h3>What is approximate</h3><ul><li>Times are rounded estimates of when each cell type first appears in the human embryo, from embryology texts and single-cell atlases. Many types keep arising for weeks or years afterwards.</li>
<li>The body is one schematic, straightened embryo. Cells sit where their type is when it first appears: the testes form high in the abdomen, but sperm appear at puberty, in the scrotum.</li>
<li>Blood: the yolk-sac wave and the stem cells of the aorta are shown; the fetal liver stage is folded into the route to the bone marrow.</li>
<li>The <button data-id="c-neuromesodermal-progenitor-nmp">neuromesodermal progenitor</button> branch is kept for now; its sheet lists the evidence.</li></ul></div>`;
function about(){if(JR.on)endJourney(0);CUR=null;setSel(null);$('shb').innerHTML=ABOUT;$('shb').scrollTop=0;$sh.classList.add('open');$sh.setAttribute('aria-hidden','false');
 const was=$sh.dataset.o=='1';$sh.dataset.o='1';setTimeout(syncVis,was?30:290)}
$('tinfo').onclick=about;
function barH(){D3.bar=VIEW!='3d'||$('c3').hidden?0:$('c3').offsetHeight+12;$hint.style.bottom=(VIEW=='3d'?D3.bar+6:62)+'px'}
const HINT={pyr:'Pinch or scroll to zoom · drag to move · tap any cell','3d':'Drag to turn · pinch or scroll to zoom · tap a cell · slide through time'},HINTED={};
function hideHint(){$hint.classList.add('gone')}
function hint(v){if(HINTED[v])return;HINTED[v]=1;$hint.textContent=HINT[v];$hint.classList.remove('gone');clearTimeout(hint.h);hint.h=setTimeout(hideHint,9000)}
function sizeAll(){const r=$stg.getBoundingClientRect();if(r.width<2)return;DPR=Math.min(devicePixelRatio||1,2.5);barH();PY.resize(r.width,r.height);D3.resize(r.width,r.height)}
function view(v){if(v==VIEW)return;endJourney(0);VIEW=v;const st=v!='list';$stg.hidden=!st;$('list').hidden=st;PY.cv.hidden=v!='pyr';D3.cv.hidden=v!='3d';$('c3').hidden=v!='3d';
 for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v==v);
 if(!st){buildList();return}AV=v=='3d'?D3:PY;sizeAll();hint(v);if(CUR){render(CUR);setTimeout(()=>{syncVis();AV.show(CUR)},40)}
 /* the first visit to 3D plays development once, from fertilization to adulthood */
 if(v=='3d'&&!view.grown){view.grown=1;if(!location.hash&&!RM){grow(0,14000,1.35);D3.followStart()}}AV.need()}
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v));
let BUILT=0;
function buildList(){if(BUILT)return;BUILT=1;
 const o=n=>n.kids.length?`<details${n.dep<2?' open':''}><summary>${dot(n.lin)}<button data-id="${n.id}">${esc(n.nm)}</button><small>${n.ad+n.xe}</small></summary>${n.kids.map(o).join('')}</details>`:`<div class="lf">${dot(n.lin)}<button data-id="${n.id}">${esc(n.nm)}</button>${n.tr?'<small>fetal</small>':''}</div>`;
 $('outl').innerHTML=o(root);const cnt=l=>all.filter(n=>n.lin==l&&isType(n)).length,mx=Math.max(...Object.keys(L).map(cnt));
 $('bars').innerHTML=Object.keys(L).filter(l=>l!='r').map(l=>`<div class="bar">${dot(l)}<span>${L[l][0]}</span><i style="--c:${L[l][1]};width:${(cnt(l)/mx*100).toFixed(1)}%"></i><b>${cnt(l)}</b></div>`).join('')}
$('list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){e.preventDefault();pick(byId[b.dataset.id],0)}});
$('zi').onclick=()=>{setSpin(0);AV.zoom(2)};$('zo').onclick=()=>{setSpin(0);AV.zoom(.5)};$('zf').onclick=()=>{endJourney(0);closeSh();AV.fit()};
addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$res.hidden)$res.hidden=true;else if(JR.on)endJourney(0);else closeSh();return}
 if(VIEW=='list'||/INPUT|TEXTAREA|SELECT/.test(document.activeElement.tagName))return;if(AV.key(e.key)){e.preventDefault();hideHint()}});
addEventListener('resize',()=>{setTimeout(()=>{syncVis();if(CUR)fig(CUR)},60)});
for(const c of[PY.cv,D3.cv]){c.addEventListener('pointerdown',hideHint);c.addEventListener('wheel',hideHint,{passive:true})}
matchMedia('(prefers-color-scheme: dark)').addEventListener('change',theme);
new MutationObserver(theme).observe(document.documentElement,{attributes:true,attributeFilter:['data-theme','class','style']});
document.fonts&&document.fonts.ready.then(()=>{for(const n of all)n.tw=null;AV.need()});
new ResizeObserver(sizeAll).observe($stg);
/* reduced motion: no spinning and no intro film */
const RM=matchMedia('(prefers-reduced-motion: reduce)').matches;if(RM)setSpin(0);
setTF(1);theme();view('3d');
const fromHash=()=>{const h=decodeURIComponent(location.hash.slice(1));if(byId[h]&&byId[h]!==CUR)pick(byId[h],1)};setTimeout(fromHash,80);addEventListener('hashchange',fromHash);
window.__cf={PY,D3,CAM,PV,VIS,byId,JR,view,startJourney,setLay,setTF,get L3(){return L3.k},get TT(){return TT},get MO(){return !!MO},get sel(){return SEL&&SEL.nm},get av(){return AV===D3?'3d':'pyr'}};
