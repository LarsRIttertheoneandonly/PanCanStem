/* ---------- page: views, search, lineage chips, cell sheet, fate journeys, list ---------- */
const $=id=>document.getElementById(id),$q=$('q'),$res=$('res'),$sh=$('sh'),$pill=$('pill'),$hint=$('hint'),$stg=$('stage'),$jr=$('jr');
let OBJ=60,CUR=null,VIEW='pyr';AV=PY;
const KIND=n=>n.kids.length?(n.ct?'Branch point and a lasting cell type':'Branch point'):n.lin=='x'?'Extraembryonic cell':n.tr?'Fetal or transient cell':'Adult cell type';
const POT=n=>n.dep<=4?['Totipotent','can make the whole embryo and the placenta']
 :/^(Inner cell mass|Epiblast|Formative epiblast|Primed epiblast)/.test(n.nm)?['Pluripotent','can make every cell of the body, but not the placenta']
 :n.lin=='g'?(n.kids.length?['Germ line','its gametes restart totipotency at fertilisation']:['Germ cell','restarts totipotency at fertilisation'])
 :!n.kids.length?(n.tr?['Transient','a temporary cell type']:['Differentiated','an end state'])
 :(n.ad+n.xe+n.fe)>1?['Multipotent',`${n.ad+n.xe+n.fe} cell types downstream`]:['Unipotent','one cell type downstream'];
const key=g=>g.split(/[ (]/)[0];
const chips=(a,cl)=>a.length?a.map(g=>`<button class="chip ${cl}" data-q="${esc(key(g))}">${esc(g)}</button>`).join(''):'<span class="none">none listed</span>';
const dot=l=>`<span class="dot" style="--c:${L[l][1]}"></span>`;
$('st').innerHTML=`<b>${root.ad}</b> adult cell types · <b>${root.xe}</b> extraembryonic · <b>${all.filter(n=>n.kids.length).length}</b> decisions`;
/* lineage chips fly to their part of the tree */
$('lins').innerHTML=Object.keys(L).filter(l=>l!='r').map(l=>{const c=all.filter(n=>n.lin==l&&isType(n)).length;return`<button class="lc" data-l="${l}">${dot(l)}${L[l][0]} <small>${c}</small></button>`}).join('');
$('lins').onclick=e=>{const b=e.target.closest('[data-l]');if(!b)return;if(VIEW=='list')view('pyr');endJourney(0);closeSh();setSpin(0);AV.lin(b.dataset.l)};
/* search */
function find(s){s=s.trim().toLowerCase();if(s.length<2)return[];const out=[];
 for(const n of all){const nm=n.nm.toLowerCase();let sc=nm==s?100:nm.startsWith(s)?60:nm.includes(s)?40:0,why='';
  for(const[a,t]of[[n.on,'on'],[n.off,'off'],[n.sig,'signal']])for(const g of a){const gl=g.toLowerCase();const v=key(gl)==s||gl==s?52:gl.includes(s)?26:0;if(v>sc||(v&&!why)){if(v>sc)sc=v;why=`${t}: ${g}`}}
  if(!sc&&n.note.toLowerCase().includes(s)){sc=8;why='in the notes'}
  if(sc)out.push([sc,n,why])}
 return out.sort((a,b)=>b[0]-a[0]||a[1].dep-b[1].dep)}
function search(s){const r=find(s);markSet(r.map(x=>x[1]));
 if(!s.trim()){$res.hidden=true;$pill.hidden=true;return}
 $res.innerHTML=r.length?r.slice(0,40).map(([,n,why])=>`<button data-id="${n.id}">${dot(n.lin)}<span><b>${esc(n.nm)}</b><small>${esc(why||(n.par?'from '+n.par.nm:'start'))}</small></span></button>`).join('')+(r.length>40?`<p class="more">${r.length-40} more are ringed in the tree</p>`:''):'<p class="more">No cell, gene or signal matches</p>';
 $res.hidden=false;$pill.hidden=!r.length;$pill.firstChild.textContent=`${r.length} ringed for “${s.trim()}” `}
$q.addEventListener('input',()=>search($q.value));
$q.addEventListener('focus',()=>{if($q.value.trim())$res.hidden=false});
$q.addEventListener('keydown',e=>{if(e.key=='Enter'){const b=$res.querySelector('[data-id]');if(b)b.click()}if(e.key=='Escape')clearQ()});
$res.onclick=e=>{const b=e.target.closest('[data-id]');if(!b)return;$res.hidden=true;$q.blur();if(VIEW=='list')view('pyr');setSpin(0);pick(byId[b.dataset.id],1)};
function clearQ(){$q.value='';search('');$q.blur()}
$('pc').onclick=clearQ;
document.addEventListener('pointerdown',e=>{if(!e.target.closest('.srch'))$res.hidden=true});
function setQ(s){$q.value=s;search(s);$res.hidden=true}
/* cell sheet */
function pick(n,fly){if(JR.on)endJourney(0);CUR=n;setSel(n);render(n);$sh.classList.add('open');$sh.setAttribute('aria-hidden','false');
 try{history.replaceState(null,'','#'+n.id)}catch(e){}
 const was=$sh.dataset.o=='1';$sh.dataset.o='1';setTimeout(()=>{syncVis();if(VIEW=='list')return;if(fly)AV.show(n);else AV.ensure(n)},was?30:290)}
function closeSh(keep){if(!$sh.classList.contains('open'))return;$sh.dataset.o='';$sh.classList.remove('open','full');$sh.setAttribute('aria-hidden','true');CUR=null;if(!keep)setSel(null);syncVis();
 try{history.replaceState(null,'',location.pathname+location.search)}catch(e){}}
function syncVis(){const o=$sh.classList.contains('open'),r=$sh.getBoundingClientRect(),wide=innerWidth>=900;VIS.r=o&&wide?r.width:0;VIS.b=o&&!wide?Math.max(0,innerHeight-r.top):0;
 if(!$jr.hidden)VIS.b=Math.max(VIS.b,$stg.getBoundingClientRect().bottom-$jr.getBoundingClientRect().top+8);$zm.style.right=VIS.r+10+'px';AV.need()}
const $zm=document.querySelector('.zm');
$sh.addEventListener('transitionend',syncVis);
function render(n){const p=path(n),cn=n.kids.length,po=POT(n),vn=VIEW=='3d'?'3D':'pyramid';
 $('shb').innerHTML=`<nav class="crumbs" aria-label="Path from the zygote">${p.map((q,i)=>`${i?'<span>›</span>':''}<button data-id="${q.id}"${q===n?' aria-current="true"':''}>${esc(q.nm)}</button>`).join('')}</nav>
 <h2>${esc(n.nm)}</h2>
 <p class="meta">${dot(n.lin)}<b>${L[n.lin][0]}</b><span>${KIND(n)}</span>${n.z?`<span>${esc(n.z)}</span>`:''}<span class="pot" title="${esc(po[1])}">${po[0]} · ${esc(po[1])}</span><span class="when">First appears ${tWhen(n.t)}</span></p>
 <div class="figw"><canvas id="fc" role="img" aria-label="Drawing of ${esc(n.nm)} at true scale"></canvas>
  <div class="obj" role="group" aria-label="Objective">${[[240,'10×'],[60,'40×'],[24,'100×']].map(([v,t])=>`<button data-o="${v}" aria-pressed="${v==OBJ}">${t}</button>`).join('')}</div></div>
 <p class="cap">Schematic drawing, not a photograph. Every cell here is drawn at the same magnification, so sizes compare directly; the red blood cell beside it is 7.5 µm.</p>
 <div class="grid"><div><h3>Genes switched on</h3><div class="chips">${chips(n.on,'on')}</div></div>
 <div><h3>Genes switched off</h3><div class="chips">${chips(n.off,'off')}</div></div>
 <div><h3>Signals and growth factors</h3><div class="chips">${chips(n.sig,'sg')}</div></div></div>
 ${n.note?`<p class="note">${esc(n.note)}</p>`:''}${evidHTML(n)}
 ${cn?`<h3 class="nx">${cn==1?'Next step':`Decides between ${cn} fates`}</h3><div class="kids">${n.kids.map(q=>`<button class="kid" data-id="${q.id}"><canvas class="th" data-t="${q.id}" width="96" height="96" aria-hidden="true"></canvas><span><b>${esc(q.nm)}</b><small>${q.kids.length?`${q.ad+q.xe} cell type${q.ad+q.xe==1?'':'s'} downstream`:KIND(q)}${q.on.length?' · '+esc(q.on.slice(0,3).join(', ')):''}</small></span></button>`).join('')}</div>`:''}
 ${p.length>1?`<section class="jy"><h3 class="nx">The path from the zygote<small>${p.length-1} step${p.length>2?'s':''}</small></h3>
  <div class="acts"><button class="act play" id="play">▶ Follow this fate</button></div>
  <details class="jd"><summary>Every step with its genes and signals</summary><ol class="steps">${p.map(q=>`<li><button data-id="${q.id}">${esc(q.nm)}</button><small>${esc(q.on.slice(0,4).join(', ')||'—')}${q.sig.length?' · '+esc(q.sig.slice(0,2).join('; ')):''}</small></li>`).join('')}</ol></details></section>`:''}
 <div class="acts"><button class="act" id="som">Zoom to it in the ${vn}</button>${n.par?`<button class="act" data-id="${n.par.id}">↑ ${esc(n.par.nm)}</button>`:''}</div>`;
 fig(n);for(const c of $('shb').querySelectorAll('canvas.th'))thumb(c,byId[c.dataset.t]);$('shb').scrollTop=0;$sh.scrollTop=0}
$sh.addEventListener('click',e=>{const t=e.target.closest('button');if(!t)return;
 if(t.dataset.id){pick(byId[t.dataset.id],VIEW!='list');return}
 if(t.dataset.o){OBJ=+t.dataset.o;for(const b of $sh.querySelectorAll('[data-o]'))b.setAttribute('aria-pressed',b===t);fig(CUR);return}
 if(t.dataset.q){if(VIEW=='list')view('pyr');setQ(t.dataset.q);return}
 if(t.id=='play'){startJourney(CUR);return}
 if(t.id=='som'){if(VIEW=='list')view('pyr');setSpin(0);AV.show(CUR);return}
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
