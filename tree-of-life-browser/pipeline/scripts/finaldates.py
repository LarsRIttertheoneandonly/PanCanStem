import pickle,sys,json,re,numpy as np
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); import stree,dates
from dates import N,E,wmed
R='/tmp/claude-0/s/406107989777/scratchpad/'
X=pickle.load(open(R+'work/est_extra.pkl','rb')); nid={x['n']:x['id'] for x in N if not x['sp']}
W={t:3. for t in dates.HIGH}|{t:1.5 for t in dates.MED}|{t:.12 for t in dates.LOW}
W.update({1001:4.,1002:4.,265:5.,278:.4,303:.8,23:0,147:.1,264:4.,20:3.,306:2.,136:1.,81:0,84:0,209:0,206:.1,42:.8,205:.8,217:3.,300:1.5,107:1.5,135:3.,70:.5,121:.8,199:.8,279:.5,187:1.,100:.5,60:.5,126:0,225:0,299:0,270:1.5,271:1.,269:1.5,277:1.5,235:3.,162:1.,165:1.,90:.5,242:1.,122:1.,223:1.,246:1.,44:.8,72:1.,208:1.,68:.8,152:1.,141:1.,91:.8,47:1.})
FULL=set(i for i in range(320))
# hand-read values: fork, study, age, low, high, weight
M='''LUCA|moody24|4181|4027|4311|3
LUCA|mahen23|4420|4320|4520|1
LUCA|betts18|4498|4477|4519|.5
Bacteria|moody24|3363|3221|3534|3
Bacteria|fournier21|3630|3480|3760|2
Cyanobacteriota|moody24|2129|1957|2391|2
Cyanobacteriota|fournier21|2900|2770|2960|2
Archaea + Eukaryota|moody24|3450|3194|3696|3
Archaea + Eukaryota|mahen23|3660|3370|3950|1
Euryarchaeota|moody24|3363|3107|3610|2
Halobacteriota|moody24|2877|2375|3281|2
Proteoarchaeota|moody24|2934|2690|3180|2
Thermoproteota|moody24|2652|2390|2912|2
Asgard + Eukaryota|moody24|2665|2419|2916|2
Eukaryota|strassert21|2172|1958|2386|3
Eukaryota|betts18|1526|1210|1842|2
Eukaryota|mahen23|1885|1840|1930|2
Eukaryota|moody24|1699|1536|1861|2
Amorphea|strassert21|1998|1763|2232|2
Amoebozoa|strassert21|1500|1007|1994|2
Opisthokonta|strassert21|1599|1336|1861|2
Opisthokonta|betts18|1416|1125|1707|1.5
Opisthokonta|dw17|1020|937|1130|2
Fungi|strassert21|1050|871|1229|2
Fungi|moody24|913|737|1101|2
Holozoa|strassert21|1276|970|1582|2
Choanozoa|strassert21|1126|837|1414|2
Choanozoa|dw17|914|850|1013|2
Metazoa|carlisle24|603|593|613|3
Metazoa|moody24|605|594|611|1.5
Metazoa|dosreis15|757|681|834|3
Metazoa|dw17|850|787|938|2
Myriazoa|dw17|840|778|925|2
ParaHoxozoa|dw17|829|766|912|2
Porifera|dw17|823|761|909|2
Calcarea + Homoscleromorpha|dw17|801|739|883|2
Demospongiae|dw17|752|704|820|1.5
Planulozoa|carlisle24|584|578|591|3
Planulozoa|moody24|567|561|579|1.5
Planulozoa|dosreis15|720|631|809|3
Planulozoa|dw17|818|758|898|2
Cnidaria|dosreis15|646|532|760|3
Cnidaria|dw17|783|731|847|2
Anthozoa|mcfadden21|771|648|894|3
Anthozoa|dw17|717|680|771|2
Medusozoa|dw17|644|608|688|2
Nephrozoa|carlisle24|575|569|582|3
Nephrozoa|dosreis15|687|615|759|3
Nephrozoa|dw17|684|656|728|2
Protostomia|carlisle24|565|558|571|3
Protostomia|dosreis15|655|598|712|3
Protostomia|dw17|632|615|657|2
Deuterostomia|carlisle24|566|558|574|3
Deuterostomia|dosreis15|658|594|722|3
Deuterostomia|dw17|648|627|676|2
Ecdysozoa|dosreis15|611|578|644|3
Panarthropoda|dosreis15|576|545|606|3
Arthropoda|dosreis15|551|531|571|3
Mandibulata|dosreis15|528|523|533|3
Pancrustacea|dosreis15|518|514|523|3
Eumetabola|dosreis15|351|305|397|3
Mollusca|dosreis15|544|538|550|3
Gastropoda|dosreis15|480|451|508|3
Decapoda|wolfe19|450|443|458|3
Chordata|dosreis15|624|555|693|3
Olfactores|dosreis15|587|517|656|3
Vertebrata|dosreis15|513|460|565|3
Cyclostomata|dosreis15|414|358|469|3
Ambulacraria|dosreis15|578|535|620|3
Gnathostomata|dosreis15|451|433|469|3
Gnathostomata|irisarri17|458|438|465|3
Osteichthyes|dosreis15|432|421|444|3
Osteichthyes|irisarri17|449|431|462|3
Tetrapoda|dosreis15|345|338|352|3
Tetrapoda|hime21|350|347|352|3
Amphibia|hime21|295|287|303|3
Batrachia|hime21|272|269|275|3
Amniota|dosreis15|325|318|331|3
Mammalia|dosreis15|183|165|201|3
Placentalia|foley23|102|90.4|114.5|3
Boreoeutheria|foley23|96|86.5|105.9|3
Atlantogenata|foley23|94|80.5|108.2|3
Euarchontoglires|foley23|80.7|75|88.3|3
Diphoda|strassert21|2150|1946|2353|2
Discoba|strassert21|1954|1772|2135|2
Euglenozoa|strassert21|1459|1254|1664|2
Diaphoretickes|strassert21|2079|1896|2262|2
TSAR + Haptista|strassert21|2037|1855|2219|2
SAR|strassert21|1830|1673|1986|2
SAR|betts18|1380|1115|1645|1.5
Rhizaria|strassert21|1387|1262|1512|2
Halvaria|strassert21|1748|1594|1901|2
Stramenopiles|strassert21|1227|1040|1413|2
Ochrophyta|strassert21|1022|819|1224|2
Alveolata|strassert21|1444|1194|1693|2
Myzozoa|strassert21|1131|860|1402|2
Archaeplastida + Cryptista|strassert21|2016|1845|2186|2
Archaeplastida|strassert21|1973|1807|2138|2
Archaeplastida|betts18|1393|1118|1667|1.5
Archaeplastida|moody24|1357|1222|1498|2
Rhodophyta|strassert21|1632|1606|1658|2
Rhodophyta|moody24|1050|903|1203|2
Glaucophyta + Viridiplantae|strassert21|1858|1674|2041|2
Viridiplantae|strassert21|1295|1065|1524|2
Chlorophyta|strassert21|1159|941|1376|2
Streptophyta|strassert21|955|758|1151|2
Embryophyta|harris22|499.5|479|514|3
Embryophyta|moody24|475|433|515|2
Bryophytes|harris22|454.5|436|475|3
Setaphyta|harris22|419.6|389|440|3
Tracheophyta|harris22|447.5|438|452|3
Euphyllophyta|harris22|412.3|397|425|3
Spermatophyta|harris22|348.4|334|363|3
Cephalopoda|tanner17|276|252|299|2
Homininae|yoo25|10.75|10.6|10.9|9
Hominini|yoo25|5.9|5.5|6.3|9
Hominidae|yoo25|18.9|18.2|19.6|9
Pan|prufer12|1.5|1.0|2.0|9
Crocodylia|darlim22|94.9|86.8|103.1|4
Crocodylia|leeyates18|100|90|110|3
Crocodylia|oaks11|85.5|81.1|90|3'''
man={}
for l in M.split('\n'):
    f,s,a,lo,hi,w=l.split('|'); assert f in nid,f; man.setdefault(nid[f],[]).append((s,float(a),float(lo),float(hi),float(w)))
PRO=set()
def under(i,acc):
    acc.add(i); [under(k,acc) for k in N[i]['k']]; return acc
euk=under(nid['Eukaryota'],set()); PRO=set(nid.values())-euk
# specialised trees: only the forks they set out to date; their outgroups are undated passengers
SCOPE={270:{'Lophophorata','Nemertea + Lophophorata','Annelida to brachiopods'},100:{'Psittaciformes','Psittacopasserae','Australaves'},165:{'Polypodiopsida','Leptosporangiate ferns','Euphyllophyta','Tracheophyta','Lycopodiopsida'}}
SKIP={(306,'Nephrozoa'),(235,'Eukaryota'),(235,'Neoptera'),(79,'Osteichthyes'),(262,'Monocots + Eudicots'),(269,'Polyneoptera'),(269,'Dictyoptera + Phasmatodea')}
ONE={20:'dosreis15',1003:'moody24'}   # tree files of studies that were also read by hand: one key per study
def collect(i):
    out=[]
    for e in E[i]+[z for z in X[i] if z['t'] in (1001,1002) or (z['t']==1003 and i in PRO and z['agree']>=.95 and i not in man)]:
        t=e['t']; w=W.get(t,.7)
        if t==278: w=1.5 if e['age']>=40 else .5
        if N[i]['n']=='Crocodylia': continue
        if t==1003: w=2.
        if t in dates.DUP and any(x['t']==dates.DUP[t] for x in E[i]): continue
        if e['agree']<.6 or e['age']<=0 or w==0 or t in SCOPE and N[i]['n'] not in SCOPE[t] or (t,N[i]['n']) in SKIP: continue
        if t==20 and any(m[0]=='dosreis15' for m in man.get(i,[])): continue   # same study, read by hand with its interval
        w*=(.5+.5*e['agree'])*min(1,(e['na']*e['nb'])**.25/1.5+.4)
        out.append((ONE.get(t,t),e['age'],e.get('lo'),e.get('hi'),w))
    return out+[(s,a,lo,hi,w) for s,a,lo,hi,w in man.get(i,[])]
def keep(L):
    """leave out single far-off values (more than 1.9 times away) only when most studies agree; tiny weights only when three better ones remain"""
    if len(L)<3: return L
    m=wmed([x[1] for x in L],[x[4] for x in L]); k=[x for x in L if m/1.9<x[1]<m*1.9]
    if len(k)<max(2,.6*len(L)) or sum(x[4] for x in k)<.75*sum(x[4] for x in L): k=L
    s=[x for x in k if x[4]>=.2*max(y[4] for y in k)]; return s if len(s)>=3 else k
D={}
for i in nid.values():
    L=collect(i); L=[x for x in L if x[4]>=.3] or L   # secondary supertrees only when nothing better exists
    if not L: D[i]=None; continue
    k=keep(L); m=wmed([x[1] for x in k],[x[4] for x in k]); D[i]=dict(age=m,lo=min(x[2] or x[1] for x in k),hi=max(x[3] or x[1] for x in k),src=sorted(k,key=lambda x:-x[4]),w=sum(x[4] for x in k),out=[x for x in L if x not in k and x[4]>=.3 and not m/1.9<x[1]<m*1.9])
# order constraint: weighted least squares in log time with parent >= 1.012*child (Dykstra)
def fit(D,gap=np.log(1.012)):
    ids=[i for i in D if D[i]]; ix={i:j for j,i in enumerate(ids)}; y=np.array([np.log(D[i]['age']) for i in ids]); w=np.array([min(D[i]['w'],12) for i in ids]); C=[]
    for i in ids:
        p=N[i]['p']; g=gap
        while p not in (None,-1) and not D.get(p): p=N[p]['p']; g+=gap
        if p not in (None,-1): C.append((ix[p],ix[i],g))
    x=y.copy(); lam=np.zeros(len(C))
    for it in range(4000):
        mx=0
        for q,(p,c,g) in enumerate(C):
            # constraint x_p-x_c>=g ; correction with memory
            v=g-(x[p]-x[c]); s=1/w[p]+1/w[c]; d=max(-lam[q],v/s); lam[q]+=d; x[p]+=d/w[p]; x[c]-=d/w[c]; mx=max(mx,abs(d))
        if mx<1e-9: break
    return {i:float(np.exp(x[ix[i]])) for i in ids}
D[nid['Mussels + oysters']]=None   # one weak single estimate only: interpolate instead
F=fit(D)
if __name__=='__main__':
    pickle.dump((D,F),open(R+'work/dates.pkl','wb'))
    miss=[N[i]['n'] for i in D if not D[i]]; print('undated',len(miss),miss)
    ch=sorted(((abs(np.log(F[i]/D[i]['age'])),N[i]['n'],D[i]['age'],F[i]) for i in F),reverse=True); print('moved >8%:',[(n[:26],round(a,1),round(b,1)) for d,n,a,b in ch if d>.08])
    out=[]
    def go(i,d):
        x=N[i]
        if x['sp']: return
        out.append(f"{x['n'][:22]} "+(f"{F[i]:.3g}[{D[i]['lo']:.3g}-{D[i]['hi']:.3g}]n{len(D[i]['src'])}" if D[i] else '?')); [go(k,d+1) for k in x['k']]
    go(0,0); print('; '.join(out))
