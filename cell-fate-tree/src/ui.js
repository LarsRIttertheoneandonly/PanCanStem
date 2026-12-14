/* ---------- page: search, lineage chips, cell sheet, list view ---------- */
const $=id=>document.getElementById(id),$q=$('q'),$res=$('res'),$sh=$('sh'),$pill=$('pill'),$hint=$('hint');
let OBJ=60,CUR=null,VIEW='map';
const KIND=n=>n.kids.length?(n.ct?'Branch point and a lasting cell type':'Branch point'):n.lin=='x'?'Extraembryonic cell':n.tr?'Fetal or transient cell':'Adult cell type';
const key=g=>g.split(/[ (]/)[0];
const chips=(a,cl)=>a.length?a.map(g=>`<button class="chip ${cl}" data-q="${esc(key(g))}">${esc(g)}</button>`).join(''):'<span class="none">none listed</span>';
const dot=l=>`<span class="dot" style="--c:${L[l][1]}"></span>`;
$('st').innerHTML=`<b>${root.ad}</b> adult cell types · <b>${root.xe}</b> extraembryonic · <b>${all.filter(n=>n.kids.length).length}</b> decisions`;
/* lineage chips fly to their sector */
$('lins').innerHTML=Object.keys(L).filter(l=>l!='r').map(l=>{const c=all.filter(n=>n.lin==l&&isType(n)).length;return`<button class="lc" data-l="${l}">${dot(l)}${L[l][0]} <small>${c}</small></button>`}).join('');
$('lins').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;view('map');closeSh();flyLin(b.dataset.l)};
/* search */
function find(s){s=s.trim().toLowerCase();if(s.length<2)return[];const out=[];
 for(const n of all){const nm=n.nm.toLowerCase();let sc=nm==s?100:nm.startsWith(s)?60:nm.includes(s)?40:0,why='';
  for(const[a,t]of[[n.on,'on'],[n.off,'off'],[n.sig,'signal']])for(const g of a){const gl=g.toLowerCase();const v=key(gl)==s||gl==s?52:gl.includes(s)?26:0;if(v>sc||(v&&!why)){if(v>sc)sc=v;why=`${t}: ${g}`}}
  if(!sc&&n.note.toLowerCase().includes(s)){sc=8;why='in the notes'}
  if(sc)out.push([sc,n,why])}
 return out.sort((a,b)=>b[0]-a[0]||a[1].dep-b[1].dep)}
function search(s){const r=find(s);markSet(r.map(x=>x[1]));
 if(!s.trim()){$res.hidden=true;$pill.hidden=true;return}
 $res.innerHTML=r.length?r.slice(0,40).map(([,n,why])=>`<button data-id="${n.id}">${dot(n.lin)}<span><b>${esc(n.nm)}</b><small>${esc(why||(n.par?'from '+n.par.nm:'start'))}</small></span></button>`).join('')+(r.length>40?`<p class="more">${r.length-40} more are ringed on the map</p>`:''):'<p class="more">No cell, gene or signal matches</p>';
 $res.hidden=false;$pill.hidden=!r.length;$pill.firstChild.textContent=`${r.length} ringed on the map for “${s.trim()}” `}
$q.addEventListener('input',()=>search($q.value));
$q.addEventListener('focus',()=>{if($q.value.trim())$res.hidden=false});
$q.addEventListener('keydown',e=>{if(e.key=='Enter'){const b=$res.querySelector('[data-id]');if(b)b.click()}if(e.key=='Escape'){clearQ()}});
$res.onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;$res.hidden=true;$q.blur();view('map');pick(byId[b.dataset.id],1)};
function clearQ(){$q.value='';search('');$q.blur()}
$('pc').onclick=clearQ;
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.srch'))$res.hidden=true});
function setQ(s){$q.value=s;search(s);$res.hidden=true}
/* cell sheet */
function pick(n,fly){CUR=n;setSel(n);render(n);$sh.classList.add('open');$sh.setAttribute('aria-hidden','false');
 try{history.replaceState(null,'','#'+n.id)}catch(e){}
 const was=$sh.dataset.o=='1';$sh.dataset.o='1';setTimeout(()=>{syncVis();if(fly)showNode(n);else ensure(n)},was?30:290)}
function closeSh(){if(!$sh.classList.contains('open'))return;$sh.dataset.o='';$sh.classList.remove('open','full');$sh.setAttribute('aria-hidden','true');CUR=null;setSel(null);syncVis();try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
function syncVis(){const o=$sh.classList.contains('open'),r=$sh.getBoundingClientRect(),wide=innerWidth>=900;VIS.r=o&&wide?r.width:0;VIS.b=o&&!wide?Math.max(0,innerHeight-r.top):0;need()}
function ensure(n){const k=VW.k,sx=W/2+(n.x-VW.x)*k,sy=H/2+(n.y-VW.y)*k,m=30;if(sx<m||sy<m||sx>W-VIS.r-m||sy>H-VIS.b-m)flyTo(n.x,n.y,VW.k)}
$sh.addEventListener('transitionend',syncVis);
function render(n){const p=path(n),cn=n.kids.length;
 $('shb').innerHTML=`<nav class="crumbs" aria-label="Path from the zygote">${p.map((q,i)=>`${i?'<span>›</span>':''}<button data-id="${q.id}"${q===n?' aria-current="true"':''}>${esc(q.nm)}</button>`).join('')}</nav>
 <h2>${esc(n.nm)}</h2>
 <p class="meta">${dot(n.lin)}<b>${L[n.lin][0]}</b><span>${KIND(n)}</span>${n.z?`<span>${esc(n.z)}</span>`:''}</p>
 <div class="figw"><canvas id="fc" role="img" aria-label="Drawing of ${esc(n.nm)} at true scale"></canvas>
  <div class="obj" role="group" aria-label="Objective">${[[240,'10×'],[60,'40×'],[24,'100×']].map(([v,t])=>`<button data-o="${v}" aria-pressed="${v==OBJ}">${t}</button>`).join('')}</div></div>
 <p class="cap">Schematic drawing, not a photograph. Every cell in this map is drawn at the same magnification, so sizes compare directly; the red blood cell beside it is 7.5 µm.</p>
 <div class="grid"><div><h3>Genes switched on</h3><div class="chips">${chips(n.on,'on')}</div></div>
 <div><h3>Genes switched off</h3><div class="chips">${chips(n.off,'off')}</div></div>
 <div><h3>Signals and growth factors</h3><div class="chips">${chips(n.sig,'sg')}</div></div></div>
 ${n.note?`<p class="note">${esc(n.note)}</p>`:''}
 ${cn?`<h3 class="nx">${cn==1?'Next step':`Decides between ${cn} fates`}</h3><div class="kids">${n.kids.map(q=>`<button class="kid" data-id="${q.id}"><canvas class="th" data-t="${q.id}" width="96" height="96" aria-hidden="true"></canvas><span><b>${esc(q.nm)}</b><small>${q.kids.length?`${q.ad+q.xe} cell type${q.ad+q.xe==1?'':'s'} downstream`:KIND(q)}${q.on.length?' · '+esc(q.on.slice(0,3).join(', ')):''}</small></span></button>`).join('')}</div>`:''}
 <div class="acts"><button class="act" id="som">Show on map</button>${n.par?`<button class="act" data-id="${n.par.id}">↑ ${esc(n.par.nm)}</button>`:''}</div>`;
 fig(n);for(const c of $('shb').querySelectorAll('canvas.th'))thumb(c,byId[c.dataset.t]);$('shb').scrollTop=0;$sh.scrollTop=0}
$sh.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.id){pick(byId[t.dataset.id],VIEW=='map');return}
 if(t.dataset.o){OBJ=+t.dataset.o;for(const b of $sh.querySelectorAll('[data-o]'))b.setAttribute('aria-pressed',b===t);fig(CUR);return}
 if(t.dataset.q){view('map');setQ(t.dataset.q);return}
 if(t.id=='som'){view('map');showNode(CUR);return}
 if(t.id=='shx')closeSh();if(t.id=='shf'){$sh.classList.toggle('full');setTimeout(syncVis,260)}});
/* the figure: one microscope field at the chosen objective, plus a red blood cell and a scale bar at the same scale */
function fig(n){const c=$('fc');if(!c||!n)return;const w=Math.max(260,c.clientWidth||300),h=236,d=Math.min(devicePixelRatio||1,2.5);c.width=w*d;c.height=h*d;
 const x=c.getContext('2d');x.setTransform(d,0,0,d,0,0);x.clearRect(0,0,w,h);const R=h/2-4,cx=R+4,cy=h/2,sc=2*R/OBJ;
 x.save();x.translate(cx,cy);x.scale(sc,sc);PXU=sc*d;try{field(x,n.q,n.sd,OBJ/2,null)}catch(err){console.warn(err)}x.restore();
 x.beginPath();x.arc(cx,cy,R,0,TAU);x.strokeStyle=L[n.lin][1];x.lineWidth=2.5;x.stroke();
 const col=cssc('--ink'),mu=cssc('--mut'),rx=(cx+R+w)/2;x.fillStyle=col;x.textAlign='center';x.font=`600 12px ${FONT}`;
 x.save();x.translate(rx,62);x.scale(sc,sc);PXU=sc*d;rbc(x,7.5);x.restore();x.fillText('red blood cell',rx,62+7.5*sc/2+16);x.fillStyle=mu;x.fillText('7.5 µm',rx,62+7.5*sc/2+31);
 const L0=[1,2,5,10,20,50,100].find(v=>v*sc>=36)||100,bl=L0*sc;x.fillStyle=col;x.fillRect(rx-bl/2,176,bl,4);x.fillText(L0+' µm',rx,198);
 x.fillStyle=mu;x.font=`11px ${FONT}`;x.fillText('field '+OBJ+' µm',rx,h-12);
 if(n.q[1]>OBJ*.92){x.fillStyle='rgba(43,31,85,.78)';x.fillRect(cx-R*.72,cy+R*.62,R*1.44,22);x.fillStyle='#fff';x.font=`600 11.5px ${FONT}`;x.fillText(OBJ>30?'Larger than this field: try 10×':'Zoomed into part of the cell',cx,cy+R*.62+15)}}
function thumb(c,n){const x=c.getContext('2d'),s=c.width/(2*n.rf);x.setTransform(s,0,0,s,c.width/2,c.height/2);PXU=s;try{field(x,n.q,n.sd,n.rf,null)}catch(e){}
 x.setTransform(1,0,0,1,0,0);x.beginPath();x.arc(c.width/2,c.height/2,c.width/2-2,0,TAU);x.strokeStyle=L[n.lin][1];x.lineWidth=4;x.stroke()}
/* drag the sheet handle: up to expand, down to collapse or close */
{const g=$('grab');let y0=null;g.addEventListener('pointerdown',e=>{y0=e.clientY;g.setPointerCapture(e.pointerId)});
 g.addEventListener('pointerup',e=>{if(y0==null)return;const dy=e.clientY-y0;y0=null;
  if(dy>60){if($sh.classList.contains('full'))$sh.classList.remove('full');else closeSh()}else if(dy<-40||Math.abs(dy)<6)$sh.classList.toggle('full',dy<-40||!$sh.classList.contains('full'));setTimeout(syncVis,260)})}
/* map / list views */
function view(v){if(v==VIEW)return;VIEW=v;$('map').hidden=v!='map';$('list').hidden=v!='list';for(const b of document.querySelectorAll('[data-v]'))b.setAttribute('aria-pressed',b.dataset.v==v);if(v=='list')buildList();else need()}
document.querySelectorAll('[data-v]').forEach(b=>b.onclick=()=>view(b.dataset.v));
let BUILT=0;
function buildList(){if(BUILT)return;BUILT=1;
 const o=n=>n.kids.length?`<details${n.dep<2?' open':''}><summary>${dot(n.lin)}<button data-id="${n.id}">${esc(n.nm)}</button><small>${n.ad+n.xe}</small></summary>${n.kids.map(o).join('')}</details>`:`<div class="lf">${dot(n.lin)}<button data-id="${n.id}">${esc(n.nm)}</button>${n.tr?'<small>fetal</small>':''}</div>`;
 $('outl').innerHTML=o(root);
 $('bars').innerHTML=Object.keys(L).filter(l=>l!='r').map(l=>{const c=all.filter(n=>n.lin==l&&isType(n)).length;return`<div class="bar">${dot(l)}<span>${L[l][0]}</span><i style="--c:${L[l][1]};width:${(c/Math.max(...Object.keys(L).map(k=>all.filter(n=>n.lin==k&&isType(n)).length))*100).toFixed(1)}%"></i><b>${c}</b></div>`}).join('')}
$('list').addEventListener('click',e=>{const b=e.target.closest('[data-id]');if(b){e.preventDefault();pick(byId[b.dataset.id],0)}});
/* zoom buttons */
$('zi').onclick=()=>{const[vw,vh]=vis();zoomAt(vw/2,vh/2,2,1)};$('zo').onclick=()=>{const[vw,vh]=vis();zoomAt(vw/2,vh/2,.5,1)};$('zf').onclick=()=>{closeSh();fit()};
addEventListener('keydown',e=>{if(e.key=='Escape'){if(!$res.hidden)$res.hidden=true;else closeSh()}});
addEventListener('resize',()=>{setTimeout(()=>{syncVis();if(CUR)fig(CUR)},60)});
/* first-use hint */
const hideHint=()=>$hint.classList.add('gone');cv.addEventListener('pointerdown',hideHint,{once:true});cv.addEventListener('wheel',hideHint,{once:true});setTimeout(hideHint,9000);
theme();
const fromHash=()=>{const h=decodeURIComponent(location.hash.slice(1));if(byId[h]&&byId[h]!==CUR)pick(byId[h],1)};setTimeout(fromHash,80);addEventListener('hashchange',fromHash);
window.__cf={draw,VW,VIS,byId,field:(x,n)=>field(x,n.q,n.sd,n.rf,null),get sel(){return SEL&&SEL.nm},get W(){return [W,H,KF,RL]},scr:id=>{const n=byId[id];return[W/2+(n.x-VW.x)*VW.k,H/2+(n.y-VW.y)*VW.k]}};
