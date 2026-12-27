"""everything the page needs -> work/out/data.json"""
import sys,json,pickle,re,base64,os,numpy as np; R='@WORK@/'; sys.path.insert(0,R+'src'); import stree
N=stree.load(); n=len(N); PA=[(-1 if x['p'] is None else x['p']) for x in N]; nm={x['n']:x['id'] for x in N}; SP=[x['id'] for x in N if x['sp']]; W=R+'work/ml2/'
def anc(i):
    while i!=-1: yield i; i=PA[i]
D,F=stree.rd('dates'); CI=json.load(open(R+'work/cites.json'))
BL=json.load(open(R+'work/bl_final.json')) if os.path.exists(R+'work/bl_final.json') else {}
if 'nuc' in BL: L=np.array([0.]+BL['nuc'])
else:
    b=json.load(open(R+'work/bl_ml.json')); L=np.array([0.]+[float(b[str(i)])*.625 for i in range(1,n)])
    for s,v in (('Welwitschia mirabilis',.35),('Equisetum arvense',.35),('Anthoceros agrestis',.4),('Cycas revoluta',.12),('Ginkgo biloba',.1),('Cycads + Ginkgo',.08)): L[nm[s]]=v
    print('NOTE: provisional lengths')
L=np.maximum(L,2e-5)
# ages: interpolate undated forks from branch lengths
age=np.zeros(n); meth=['']*n
for i in F: age[i]=F[i]
def fill(i):
    for k in N[i]['k']: fill(k)
    if N[i]['sp'] or i in F: return
    p=PA[i]; q=0
    while p not in F: p=PA[p]
    v=[]
    for k in N[i]['k']:
        kk=k; l=L[k]; v.append(age[kk]+(F[p]-age[kk])*l/(l+sum(L[a] for a in anc(i) if a!=p and a in list(anc(i))[:list(anc(i)).index(p)])))
    m=max(age[k] for k in N[i]['k']); age[i]=min(max(np.mean(v),m*1.02),F[p]*.985); meth[i]='i'
sys.setrecursionlimit(5000); fill(0)
bad=[(N[i]['n'],age[i],age[PA[i]]) for i in range(1,n) if age[i]>=age[PA[i]]]; assert not bad,bad[:5]
SL=json.load(open(R+'work/sublayouts.json')); LASTi=[0]*n
for i in range(n-1,-1,-1): LASTi[i]=LASTi[N[i]['k'][-1]] if N[i]['k'] else i
FK=[i for i in range(n) if N[i]['k']]; hh=[]; bb=[]
for i in FK:
    o=SL[str(i)]; assert len(o['h'])==LASTi[i]-i and not o['bad']; hh+=o['h']; bb+=o['b']
hh=np.round(np.array(hh)*5000); assert np.abs(hh).max()<32767; lay={'h':base64.b64encode(hh.astype('<i2').tobytes()).decode(),'b':base64.b64encode(np.round(np.array(bb)*255).astype(np.uint8).tobytes()).decode(),'rho':[float(f"{SL[str(i)]['rho']:.4g}") for i in FK]}
rs=[SL[str(i)]['r'] for i in FK if SL[str(i)]['r'] is not None]; r=SL['0']['r']; fit={'r':round(r,3),'med':round(float(np.median(rs)),3),'n':len(rs),'straight':round(float(np.mean([SL[str(i)]['straight'] for i in FK])),3)}; _b=json.load(open(R+'work/bl_final.json')); _n,_h,_k=[np.array(_b[q]) for q in ('nuc','half0','half1')]; _m=_n>1e-4; fit['half']=[round(float(np.corrcoef(np.log(_h[_m]+1e-5),np.log(_k[_m]+1e-5))[0,1]),2),round(float(np.median(np.abs(_h[_m]-_k[_m])/(_h[_m]+_k[_m])*2))*100)]; print('fit',fit,'layout KB',(len(lay['h'])+len(lay['b']))//1000)
# groups
g=[8]*n
under=lambda i,c: nm[c] in set(anc(i))
for i in range(n):
    if under(i,'Vertebrata'): g[i]=0
    elif under(i,'Arthropoda'): g[i]=1
    elif under(i,'Metazoa'): g[i]=2
    elif under(i,'Fungi'): g[i]=3
    elif under(i,'Archaeplastida'): g[i]=5
    elif under(i,'Bacteria'): g[i]=7
    elif under(i,'Archaea + Eukaryota') and not under(i,'Eukaryota'): g[i]=6
def nt(i): return 1 if N[i]['sp'] else sum(nt(k) for k in N[i]['k'])
def solo(i): return N[i]['sp'] or all(solo(k) and g[k] in(4,8) for k in N[i]['k'])
for i in range(n):
    if g[i]==8 and i and solo(i): g[i]=4
# representative pictures
REP=dict(l.split('=') for l in '''Bacteria=Nostoc punctiforme|Gracilicutes=Borreliella burgdorferi|Archaea + Eukaryota=Halobacterium salinarum|Fungi=Amanita muscaria|Metazoa=Panthera leo|Protostomia=Danaus plexippus|Ecdysozoa=Danaus plexippus|Arthropoda=Danaus plexippus|Insecta=Danaus plexippus|Spiralia=Octopus bimaculoides|Mollusca=Octopus bimaculoides|Ambulacraria=Asterias rubens|Vertebrata=Panthera leo|Actinopterygii=Amphiprion ocellaris|Amphibia=Dendrobates tinctorius|Mammalia=Panthera leo|Atlantogenata=Loxodonta africana|Euarchontoglires=Gorilla gorilla|Glires=Sciurus carolinensis|Primates=Gorilla gorilla|Laurasiatheria=Panthera leo|Artiodactyla=Cervus elaphus|Carnivora=Panthera leo|Sauropsida=Aquila chrysaetos|Lepidosauria=Furcifer pardalis|Archosauria=Aquila chrysaetos|Aves=Aquila chrysaetos|Archaeplastida + Cryptista=Quercus robur|Embryophyta=Quercus robur|Magnoliopsida=Helianthus annuus|Liliopsida=Phalaenopsis equestris|TSAR + Haptista=Laminaria digitata|Diphoda=Quercus robur'''.split('|'))
pf=json.load(open(R+'work/photo_final.json')); ob=json.load(open(R+'work/observers.json'))
ok=lambda s: bool(pf.get(s)) and pf[s]['how'] in('exact','synonym')
rep=[None]*n
def default(i): 
    if N[i]['sp']: return i
    a,b=sorted(N[i]['k'],key=lambda k:-nt(k)); x,y=default(a),default(b); return x if ok(N[x]['n']) or not ok(N[y]['n']) else y
def setrep(i,inh):
    c=nm[REP[N[i]['n']]] if N[i]['n'] in REP else None
    if c is not None: assert i in set(anc(c)),N[i]['n']
    rep[i]=c if c is not None else inh if inh is not None and i in set(anc(inh)) else default(i)
    for k in N[i]['k']: setrep(k,rep[i])
setrep(0,None)
# traits, sources
TR={}
for l in open(R+'src/traits.txt'): a=l.rstrip('\n').split(' ',3); TR[int(a[0])]=[int(a[1]),a[2],a[3] if len(a)>3 else '']
FIX={'132':'Portillo et al. 2018','73':'Alencar et al. 2016','40':'Sharma et al. 2018','274':'Peters et al. 2017','122':'Toussaint et al. 2016','108':'Sorenson et al. 2014','160':'Rabosky et al. 2018','80':'Malmstrøm et al. 2016','148':'Alfaro et al. 2018','70':'Santini et al. 2009','57':'Testo et al. 2018','91':'Pease et al. 2018','114':'Mao et al. 2012','149':'Zheng & Wiens 2016','68':'Lack & Van den Bussche 2010','10':'Righetti et al. 2025','107':'Toljagić et al. 2017','93':'Pyron & Burbrink 2013','72':'Upham & Patterson 2015','152':'Steppan & Schenk 2017','42':'Nyakatura & Bininda-Emonds 2012','187':'Claramunt & Cracraft 2015','162':'Harris & Davies 2016','64':'Blanchard & Moreau 2016','264':'Wang & Luo 2025','165':'Testo & Sundue 2016','298':'Heritage & Seiffert 2022'}
MID={'tanner17','leeyates18','oaks11','prufer12'}; src=[]; six={}
LK=dict(l.rstrip('\n').split('=') for l in open(R+'src/links.txt') if l[0]!='#')
PLUS={'Mckenna et al. 2015':'McKenna et al. 2015, Systematic Entomology','Toussaint et al. 2016':'Toussaint et al. 2016, Systematic Entomology','Lack & Van den Bussche 2010':'Lack & Van den Bussche 2010, Journal of Mammalogy','Wang et al. 2016':'Wang et al. 2016, Journal of Biogeography','Upham & Patterson 2015':'Upham & Patterson 2015, in Biology of Caviomorph Rodents'}
def sid(k):
    k=str(k)
    if k not in six:
        c=CI[k]; t=FIX.get(k,c.get('c','')); d=c.get('d',''); o={'c':PLUS.get(t,t)}; v=LK.get(t,''); full=re.sub(r'\s+',' ',c.get('full','')).strip().lstrip('0123456789 ')
        if d or '/' in v: o['d']=d or v
        elif v: o['p']=v
        q=[j for j,s in enumerate(src) if s['c']==o['c'] and s.get('d')==o.get('d') and s.get('p')==o.get('p')]
        if full: o['f']=full.replace('&#263;','ć')
        if not q: src.append(o)
        six[k]=q[0] if q else len(src)-1
    return six[k]
REN={}
for l in open(R+'src/rename.txt'):
    if l[0]!='#' and l.strip(): a=[q.strip() for q in l.rstrip('\n').split('|')]; assert a[0] in nm and not N[nm[a[0]]]['sp'],a[0]; REN[nm[a[0]]]=a[1:]
DEB={}; deb=[]; nx={**nm,**{r[0]:i for i,r in REN.items() if r[0]}}  # both the names in tree.txt and the exact names work
for l in open(R+'src/debated.txt'): # disputed forks: [sentence, number of the paper]
    if l[0]=='#' or not l.strip(): continue
    who,say,c,d=[q.strip() for q in l.split('|')]; s={'c':c,'d' if '/' in d else 'p':d}
    if s not in deb: deb.append(s)
    for a in who.split(';'): assert a in nx,a; DEB[nx[a]]=[say,deb.index(s)]
rnd=lambda x,s=4: None if x is None else float(f'{x:.{s}g}'); nodes=[]
for i,x in enumerate(N):
    o={'p':PA[i],'n':x['n'],'c':x['c'],'g':g[i],'r':SP.index(rep[i]),'L':rnd(L[i],5)}
    if x['sp']: o['s']=SP.index(i)
    else:
        o['a']=rnd(age[i],5); o['t']=TR[i]
        if i in DEB: o['q']=DEB[i]
        if i in F:
            d=D[i]; o['lo'],o['hi']=rnd(min(d['lo'],age[i])),rnd(max(d['hi'],age[i])); o['S']=[[sid(s[0]),rnd(s[1]),rnd(s[2]),rnd(s[3])]+([1] if str(s[0]) in MID else []) for s in d['src']]
            if not d['lo']-1e-6<=age[i]<=d['hi']+1e-6: o['m']='a'
        else: o['m']='i'; o['lo'],o['hi']=rnd(max(age[k] for k in x['k'])),rnd(age[PA[i]])
    if i in REN:
        a,b,w=REN[i]
        if a: o['al'],o['n']=o['n'] if a.lower()!=o['n'].lower() else None,a
        if o.get('al',1) is None: del o['al']
        if b: o['c']=b
        if w: o['w']=w
    if len(BL)==3: o['e']=[rnd(BL['half0'][i-1],3),rnd(BL['half1'][i-1],3)] if i else [0,0]
    nodes.append(o)
sites=json.load(open(W+'nuc_sites.json')) if os.path.exists(W+'nuc_sites.json') else {}; sp=[]
for i in SP:
    s=N[i]['n']; p=pf.get(s); o={'f':s.replace(' ','_').replace('.','')}
    if s=='Gorilla gorilla': o.update(l='CC0',b="Smithsonian's National Zoo",u='https://www.si.edu/object/NZP-20020429-7740JC')
    elif p: o.update(i=p['id'],e=p['ext'],l=p['lic'],b=(ob[p['obs']][1] or ob[p['obs']][0])); 
    else: o['d']=1
    if p and p['how'].startswith('rel:'): o['k']=p['how'][4:]
    o['x']=sites.get(s,0); sp.append(o)
# % identical amino acids between species (nuclear genes, sites present in both)
seq={}
if os.path.exists(W+'nuc.fa'):
    k=None
    for l in open(W+'nuc.fa'):
        if l[0]=='>': k=int(l[2:])
        else: seq[k]=np.frombuffer(l.strip().encode(),np.uint8)
idn=np.full((len(SP),)*2,65535,np.uint16); ks=sorted(seq); A=np.array([seq[k] for k in ks]); V=A!=45
for q,a in enumerate(ks):
    both=V[q]&V[q+1:]; same=(A[q]==A[q+1:])&both; c=both.sum(1); s_=same.sum(1)
    for j,b in enumerate(ks[q+1:]):
        if c[j]>=250: idn[a,b]=idn[b,a]=round(10000*s_[j]/c[j])
assert len({o['n'] for o in nodes})==n,'names must be unique'
iu=np.triu_indices(len(SP),1); js=lambda x:json.load(open(R+x)); ics=[]
if not seq: # without the alignment, keep the identities of the last export (same species only)
    old=js('work/out/data.json'); assert [s['f'] for s in old['sp']]==[s['f'] for s in sp],'the species changed: identities need work/ml2/nuc.fa'; idn[iu]=np.frombuffer(base64.b64decode(old['idn']),'<u2'); idn.T[iu]=idn[iu]; print('identities kept from the last export')
for rk,name,(a,b),col in js('work/ics.json'):
    if name.startswith('International'): continue
    ics.append([rk,name,a,b,col])
if os.path.exists(R+'work/compare.json'): fit['pub']=js('work/compare.json') # agreement with published trees, from compare.py
out={'nodes':nodes,'sp':sp,'src':src,'deb':deb,'ics':ics,'ev':js('work/events.json'),'idn':base64.b64encode(idn[iu].astype('<u2').tobytes()).decode(),'fit':fit,'lay':lay}
os.makedirs(R+'work/out',exist_ok=True); json.dump(out,open(R+'work/out/data.json','w'),ensure_ascii=False,separators=(',',':')); print('data KB',os.path.getsize(R+'work/out/data.json')//1000,'sources',len(src),'groups',np.bincount([g[i] for i in SP],minlength=9).tolist(),'interpolated',sum(o.get('m')=='i' for o in nodes),'adjusted',[o['n'] for o in nodes if o.get('m')=='a'])
z=lambda a,b: idn[SP.index(nm[a]),SP.index(nm[b])]/100
print('identity human vs:',{b:z('Homo sapiens',b) for b in ('Pan troglodytes','Mus musculus','Gallus gallus','Danio rerio','Drosophila melanogaster','Saccharomyces cerevisiae','Escherichia coli')})
