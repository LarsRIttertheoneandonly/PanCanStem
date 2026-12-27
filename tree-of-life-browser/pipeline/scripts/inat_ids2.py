import gzip,json
R='/tmp/claude-0/s/406107989777/scratchpad/'
rel={'Deinococcus radiodurans':['Deinococcus'],'Myxococcus xanthus':['Myxococcota','Myxococcales','Myxobacteria'],'Dictyostelium discoideum':['Dictyostelium','Dictyostelia','Dictyosteliales'],'Bombyx mori':['Bombyx'],'Magnolia sinica':['Magnolia'],'Volvox carteri':['Volvox'],'Chlamydomonas reinhardtii':['Chlamydomonas'],'Paramecium tetraurelia':['Paramecium'],'Thalassiosira pseudonana':['Thalassiosira','Thalassiosirales','Coscinodiscophyceae'],'Eutreptiella gymnastica':['Eutreptiella','Euglena','Euglenaceae'],'Helobdella robusta':['Helobdella'],'Schistosoma mansoni':['Schistosoma','Fasciola'],'Trichoplax adhaerens':['Placozoa'],'Adineta ricciae':['Adineta','Bdelloidea'],'Salpingoeca rosetta':['Choanoflagellatea','Choanoflagellata','Choanozoa'],'Cyanidioschyzon merolae':['Cyanidiophyceae','Cyanidiales','Galdieria'],'Guillardia theta':['Cryptophyceae','Cryptophyta','Cryptista'],'Emiliania huxleyi':['Coccolithophyceae','Haptophyta','Prymnesiophyceae'],'Schizosaccharomyces pombe':['Taphrina'],'Ailuropoda melanoleuca':['Ailuropoda melanoleuca'],'Ambystoma mexicanum':['Ambystoma mexicanum'],'Rhyacophila brunnea':['Rhyacophila'],'Caenorhabditis elegans':['Caenorhabditis'],'Latimeria chalumnae':['Latimeria chalumnae','Latimeria'],'Nostoc punctiforme':['Nostoc'],'Nasonia vitripennis':['Nasonia'],'Rhizopus microsporus':['Rhizopus'],'Reticulomyxa filosa':['Foraminifera'],'Neurospora crassa':['Neurospora'],'Naegleria gruberi':['Heterolobosea'],'Chloroflexus aurantiacus':['Chloroflexota','Chloroflexi'],'Halobacterium salinarum':['Halobacteria','Halobacteriaceae']}
rows=[l.rstrip('\n').split('\t') for l in gzip.open(R+'dl/inat/taxa.csv.gz','rt')][1:]
act={}; want={x for v in rel.values() for x in v}
for p in rows:
    if p[4] in want and p[5]=='true': act.setdefault(p[4],p[0])
gen={}; 
for s,v in rel.items():
    g=next((g for g in v if g in act),None)
    if g: gen[act[g]]=(s,g)
    else: print('no',s)
out={}
for p in rows:
    if p[5]!='true': continue
    a=p[1].split('/')
    for g,(s,n) in gen.items():
        if p[0]==g or g in a: out[p[0]]=(s,'exact' if p[4]==s else 'rel:'+p[4])
json.dump(out,open(R+'work/inat_ids2.json','w')); open(R+'work/inat_ids2.txt','w').write('\n'.join(out)+'\n'); print(len(out),'taxa for',len(gen),'species',[ (s,g) for s,g in gen.values()][:40])
