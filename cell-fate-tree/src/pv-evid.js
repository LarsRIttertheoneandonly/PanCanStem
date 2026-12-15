/* ---------- evidence notes shown in the cell sheet; every reference was checked in PubMed ---------- */
const REF={
 tz09:['Tzouanacou et al. 2009, Developmental Cell','Single cells labelled in mouse embryos gave clones containing both neural tube and mesoderm, all through body-axis elongation.','10.1016/j.devcel.2009.08.002','s'],
 ch98:['Chapman & Papaioannou 1998, Nature','Mice without Tbx6 grow extra neural tubes where the posterior somites should be; somites in the neck still form, irregularly.','10.1038/35624','s'],
 ta11:['Takemoto et al. 2011, Nature','Tbx6 switches off Sox2 (enhancer N1) in the axial stem cells; that switch decides somite over neural tube.','10.1038/nature09729','s'],
 go14:['Gouti et al. 2014, PLoS Biology','WNT plus FGF turn mouse and human stem cells into SOX2+ TBXT+ progenitors that make spinal cord (not brain) and paraxial mesoderm.','10.1371/journal.pbio.1001937','s'],
 ve18:['Verrier et al. 2018, Development','Human NMP-like cells in culture, picked out with an NKX1-2 reporter and turned into spinal cord progenitors.','10.1242/dev.166215','s'],
 su24:['Sun et al. 2024, Cell Reports Methods','Self-renewing human NMPs in culture; even single cells still make both neurons and skeletal muscle.','10.1016/j.crmeth.2024.100897','s'],
 yu25:['Yuan et al. 2025, Cell Stem Cell','Spatial transcriptomics of a whole human Carnegie stage 9 embryo locates the NMP cells at its tail end.','10.1016/j.stem.2025.04.007','s'],
 ol12:['Olivera-Martinez et al. 2012, PLoS Biology','Mostly the chick tail bud, but the same shift in progenitor markers is seen in the human tail bud.','10.1371/journal.pbio.1001415','s'],
 he15:['Henrique et al. 2015, Development','Review: NMPs arise in epiblast beside the primitive streak, a second route to the nervous system besides the neural plate.','10.1242/dev.119768','r'],
 sm25:['Saade & Martí 2025, Nature Reviews Neuroscience','Review: the spinal cord comes from NMPs; its front part forms by folding of the neural plate, its tail end by hollowing of a solid cord.','10.1038/s41583-025-00906-5','r'],
 mc24:['Martins-Costa, Wilson & Binagui-Casas 2024, Curr Top Dev Biol','Review: neuromesodermal competent cells and NMPs make the neural tube and the trunk and tail somites; WNT, FGF and low retinoic acid keep them.','10.1016/bs.ctdb.2024.02.012','r'],
 at18:['Attardi et al. 2018, Development','Zebrafish: NMPs make only part of the spinal cord, and late tail bud cells are mostly single-fated.','10.1242/dev.166728','c'],
 sa17:['Steventon & Martinez Arias 2017, Developmental Biology','Two competing models of spinal cord origin (posteriorised neural plate versus bipotent stem cells) and how they differ between species.','10.1016/j.ydbio.2017.01.021','c'],
 ed19:['Edri et al. 2019, Development','SOX2 and TBXT together do not by themselves define an NMP; NMP-like cells made in culture are mixed populations.','10.1242/dev.180190','c']};
const RK={s:'Supports',r:'Review',c:'Nuance or doubt'};
const EVID={
 'Neuromesodermal progenitor (NMP)':{t:'Evidence and open questions',l:null,p:[
  'Mainstream, not fringe: single-cell lineage tracing and mutants in mouse, plus chick and zebrafish work, show that one progenitor beside the primitive streak can make both spinal cord and somites. That cuts across the classic germ layers, which is why it looks odd in a germ-layer tree.',
  'In humans it is inferred rather than traced: NMP-like cells (SOX2+ TBXT+) are made from human stem cells and show up in molecular maps of early human embryos, but nobody can lineage-trace a human embryo.',
  'What this tree simplifies: NMPs build the body behind the head. The brain and hindbrain come from the anterior neural plate, and the head mesoderm (and probably the first, occipital somites) forms directly from cells passing through the primitive streak. Whether NMPs are a stable cell type or a passing state of the epiblast is still debated.'],
  r:['tz09','ch98','ta11','go14','ve18','su24','yu25','ol12','he15','sm25','mc24','at18','sa17','ed19']},
 'Spinal cord neural tube':{t:'Where it comes from',l:'Neuromesodermal progenitor (NMP)',p:['The spinal cord grows out of NMPs as the body lengthens; the brain and hindbrain do not. Its front part still forms by folding of the neural plate and its tail end by hollowing of a solid cord.'],r:['go14','sm25','at18']},
 'Paraxial (presomitic) mesoderm':{t:'Where it comes from',l:'Neuromesodermal progenitor (NMP)',p:['Trunk and tail somites come from NMPs. The head mesoderm (its own card) and probably the first, occipital somites form directly from cells passing through the primitive streak. Without Tbx6 the posterior somite cells become neural tube instead.'],r:['ch98','ta11','tz09']}};
function evidHTML(n){const e=EVID[n.nm];if(!e)return'';const go=e.l&&all.find(q=>q.nm==e.l);
 return`<section class="ev"><h3>${esc(e.t)}</h3>${e.p.map(t=>`<p>${esc(t)}</p>`).join('')}<ol>${e.r.map(k=>{const r=REF[k];return`<li><span class="rk rk-${r[3]}">${RK[r[3]]}</span><a href="https://doi.org/${r[2]}" target="_blank" rel="noopener">${esc(r[0])}</a><small>${esc(r[1])}</small></li>`}).join('')}</ol>
 ${go?`<button class="act" data-id="${go.id}">Sources on the NMP card</button>`:'<p class="evn">References checked in PubMed; DOI links open the papers.</p>'}</section>`}
