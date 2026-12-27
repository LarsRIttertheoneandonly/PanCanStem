import sys,pickle,json; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import tq,stree,struct,lmdb,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'
RS=pickle.load(open(R+'work/rs_counts.pkl','rb')); NR={k:v[0] for k,v in pickle.load(open(R+'work/nr_counts.pkl','rb')).items()}
env=lmdb.open(R+'dl/tsaidx/tsa_nr.ptf',subdir=False,readonly=True,lock=False,max_dbs=8,map_size=1<<34); h=env.open_db(b'taxid2offset',create=False)
pto=np.fromfile(R+'dl/tsaidx/tsa_nr.pto',dtype='<i4'); TS={}
with env.begin(db=h) as t:
    for k,v in t.cursor(): TS[struct.unpack('<i',k)[0]]=int(pto[struct.unpack('<q',v)[0]//4])
MAN={'Escherichia coli':511145,'Helicobacter pylori':85962,'Bacillus subtilis':224308,'Mycobacterium tuberculosis':83332,'Myxococcus xanthus':246197,'Bacteroides thetaiotaomicron':226186,'Prochlorococcus marinus':59919,'Nostoc punctiforme':63737,'Homo sapiens':9606}
out={};tot={'r':0,'n':0,'t':0}
for x in stree.load():
    if not x['sp']: continue
    s=x['n']; t=tq.tid(s)
    if t is None: print('NO TAXID',s); continue
    src=x['src']; C={'r':RS,'n':NR,'t':TS,'o':NR}[src]
    if s in MAN and C.get(MAN[s],0)>800: tid=MAN[s]
    else:
        c=sorted(((C.get(y,0),y) for y in tq.sub(t)),reverse=True); tid=c[0][1]
    n=C.get(tid,0); out[s]=dict(src='n' if src=='o' else src,taxid=tid,sp=t,n=n,part=src=='o')
    tot['n' if src=='o' else src]+=n
    if n<5000 or n>110000: print(src,s,tid,tq.name(tid),n)
print(tot); json.dump(out,open(R+'work/picked.json','w'))
