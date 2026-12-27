import gzip,sys,collections,json
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); from stree import load
R='/tmp/claude-0/s/406107989777/scratchpad/'
sp=[t['n'] for t in load() if t['sp']]
syn={'Ustilago maydis':'Mycosarcoma maydis','Chelonoidis abingdonii':'Chelonoidis niger','Strigops habroptila':'Strigops habroptilus'}
rel={'Nymphaea colorata':['Nymphaea'],'Penicillium rubens':['Penicillium'],'Paramacrobiotus metropolitanus':['Paramacrobiotus','Macrobiotidae','Tardigrada'],'Acanthamoeba castellanii':['Acanthamoeba'],'Rhizophagus irregularis':['Glomeromycota','Glomeromycetes'],'Trypanosoma brucei':['Trypanosoma'],'Symbiodinium microadriaticum':['Symbiodiniaceae','Symbiodinium'],'Klebsormidium nitens':['Klebsormidium'],'Closterium sp. NIES-68':['Closterium'],'Streptomyces coelicolor':['Streptomyces'],'Thermus aquaticus':['Thermus'],'Borreliella burgdorferi':['Borreliella','Borrelia'],'Naegleria gruberi':['Naegleria'],'Ostreococcus tauri':['Ostreococcus','Mamiellophyceae'],'Prochlorococcus marinus':['Prochlorococcus'],'Gemmata obscuriglobus':['Planctomycetota','Planctomycetes'],'Thermococcus kodakarensis':['Thermococcus'],'Nitrosopumilus maritimus':['Nitrosopumilus'],'Bacteroides thetaiotaomicron':['Bacteroides'],'Myxococcus xanthus':['Myxococcus','Myxococcota'],'Halobacterium salinarum':['Halobacteria']}
act={};anc={};nm={}
with gzip.open(R+'dl/inat/taxa.csv.gz','rt') as f:
    next(f)
    want=set(sp)|set(syn.values())|{x for v in rel.values() for x in v}
    rows=[l.rstrip('\n').split('\t') for l in f]
for p in rows:
    if p[4] in want and p[5]=='true': act.setdefault(p[4],[]).append((p[0],p[3],p[1]))
out={}  # taxon id -> (species, how)
for s in sp:
    q=syn.get(s,s)
    if q in act: out[act[q][0][0]]=(s,'exact' if q==s else 'synonym')
gen={}
for s,v in rel.items():
    if s in act or syn.get(s) in act: continue
    for g in v:
        if g in act: gen[act[g][0][0]]=(s,g); break
    else: print('no relative either:',s)
for p in rows:
    if p[5]!='true': continue
    a=p[1].split('/')
    for g,(s,n) in gen.items():
        if g in a or p[0]==g: out[p[0]]=(s,'rel:'+p[4])
json.dump(out,open(R+'work/inat_ids.json','w')); open(R+'work/inat_ids.txt','w').write('\n'.join(out)+'\n')
c=collections.Counter(v[0] for v in out.values()); print(len(out),'taxa for',len(c),'species; none for',[s for s in sp if s not in c])
