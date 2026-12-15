/* ---------- fate journey: a marble rolls from the zygote down the path, pausing at every decision ---------- */
const JR={on:0,steps:[],i:0,ph:0,t0:0,el:0,pts:null,cum:null,paused:0,target:null},JMOVE=950,JHOLD=1400;
function startJourney(n){const p=path(n);if(p.length<2)return;if(VIEW=='list')view('pyr');setSpin(0);
 JR.on=1;JR.steps=p;JR.target=n;JR.paused=0;closeSh(1);setSel(n);$jr.hidden=false;$('c3').hidden=true;hideHint();jrGo(1);TICK=jrTick;AV.need()}
function jrGo(i){JR.i=i;JR.ph=0;JR.t0=0;JR.el=0;const n=JR.steps[i],pts=AV.epts(n),cum=[0];
 for(let j=1;j<pts.length;j++){let d=0;for(let q=0;q<pts[j].length;q++)d+=(pts[j][q]-pts[j-1][q])**2;cum.push(cum[j-1]+Math.sqrt(d))}
 JR.pts=pts;JR.cum=cum;jrCard();AV.track(n);setMarb(0)}
function setMarb(f){const c=JR.cum,d=f*c[c.length-1];let j=1;while(j<c.length-1&&c[j]<d)j++;const a=JR.pts[j-1],b=JR.pts[j],u=Math.min(1,Math.max(0,(d-c[j-1])/((c[j]-c[j-1])||1)));
 MARB={v:AV,x:a[0]+(b[0]-a[0])*u,y:a[1]+(b[1]-a[1])*u,z:a.length>2?a[2]+(b[2]-a[2])*u:0}}
function jrTick(t){if(!JR.on||JR.paused)return 0;if(!JR.t0)JR.t0=t-JR.el;const e=t-JR.t0;
 if(JR.ph==0){const p=Math.min(1,e/JMOVE);setMarb(p<.5?2*p*p:1-(-2*p+2)**2/2);if(p>=1){JR.ph=1;JR.t0=t;JR.el=0}return 1}
 if(e>JHOLD){if(JR.i>=JR.steps.length-1){endJourney(1);return 0}jrGo(JR.i+1)}return 1}
function jrPause(){JR.paused=!JR.paused;if(JR.paused)JR.el=performance.now()-JR.t0;else{JR.t0=0;AV.track(JR.steps[JR.i]);AV.need()}jrCard()}
function stopJourney(){if(JR.on&&!JR.paused)jrPause()}
function endJourney(open){if(!JR.on)return;JR.on=0;TICK=null;MARB=null;$jr.hidden=true;$('c3').hidden=VIEW!='3d';syncVis();if(open)pick(JR.target,0);else AV.need()}
function jrCard(){const n=JR.steps[JR.i],N=JR.steps.length-1,ch=(a,cl,m)=>a.slice(0,m).map(g=>`<span class="chip ${cl}">${esc(g)}</span>`).join('');
 $jr.innerHTML=`<div class="jh"><span class="jn">${esc(n.nm)}</span><span class="js">step ${JR.i} of ${N}</span></div>
 <div class="jg">${ch(n.on,'on',4)}${ch(n.off,'off',2)}${ch(n.sig,'sg',2)}</div>
 <div class="jc"><button data-j="p" aria-label="Previous step">◀</button><button data-j="t" aria-label="${JR.paused?'Play':'Pause'}">${JR.paused?'▶':'❚❚'}</button><button data-j="n" aria-label="Next step">▶▶</button><button class="jx" data-j="x" aria-label="Stop the journey">✕</button></div>`;syncVis()}
$jr.addEventListener('click',e=>{const b=e.target.closest('[data-j]');if(!b)return;const j=b.dataset.j;
 if(j=='x')endJourney(0);else if(j=='t')jrPause();
 else if(j=='p'){if(JR.i>1){JR.paused=0;jrGo(JR.i-1);AV.need()}}
 else if(j=='n'){if(JR.i<JR.steps.length-1){JR.paused=0;jrGo(JR.i+1);AV.need()}else endJourney(1)}});
/* ---------- views: pyramid, 3D, list ---------- */
function setSpin(on){D3.spin=on?1:0;$('spin').setAttribute('aria-pressed',on?'true':'false');if(on)D3.need()}
$('spin').onclick=()=>setSpin(!D3.spin);$('vtop').onclick=()=>{setSpin(0);D3.view(1.5)};$('vside').onclick=()=>{setSpin(0);D3.view(.1)};
const HINT={pyr:'Pinch or scroll to zoom · drag to move · tap any cell','3d':'Drag to turn · pinch or scroll to zoom · two fingers to move · tap a cell'},HINTED={};
function hideHint(){$hint.classList.add('gone')}
function hint(v){if(HINTED[v])return;HINTED[v]=1;$hint.textContent=HINT[v];$hint.classList.remove('gone');clearTimeout(hint.h);hint.h=setTimeout(hideHint,9000)}
function sizeAll(){const r=$stg.getBoundingClientRect();if(r.width<2)return;DPR=Math.min(devicePixelRatio||1,2.5);PY.resize(r.width,r.height);D3.resize(r.width,r.height)}
function view(v){if(v==VIEW)return;endJourney(0);VIEW=v;const st=v!='list';$stg.hidden=!st;$('list').hidden=st;PY.cv.hidden=v!='pyr';D3.cv.hidden=v!='3d';$('c3').hidden=v!='3d';
 for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v==v);
 if(!st){buildList();return}AV=v=='3d'?D3:PY;sizeAll();hint(v);if(CUR){render(CUR);setTimeout(()=>{syncVis();AV.show(CUR)},40)}AV.need()}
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
theme();sizeAll();hint('pyr');
const fromHash=()=>{const h=decodeURIComponent(location.hash.slice(1));if(byId[h]&&byId[h]!==CUR)pick(byId[h],1)};setTimeout(fromHash,80);addEventListener('hashchange',fromHash);
window.__cf={PY,D3,CAM,PV,VIS,byId,JR,view,startJourney,get sel(){return SEL&&SEL.nm},get av(){return AV===D3?'3d':'pyr'}};
