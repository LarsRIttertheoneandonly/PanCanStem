import json,struct,os,sys,numpy as np,subprocess
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
from want_nr import rng
R='/tmp/claude-0/s/406107989777/scratchpad/'
m=json.load(open(R+'work/manifest.json'))['tsa_nr']; vols=sorted({f.split('tsa_nr.')[1].split('.')[0] for f in m['files'] if f.endswith('.pin')}); print('volumes',vols)
def nseq(v):
    b=rng(f'tsa_nr.{v}.pin',0,4096); p=0
    def i4():
        nonlocal p; x=struct.unpack('>i',b[p:p+4])[0]; p+=4; return x
    i4();i4();i4(); n=i4();p+=n; n=i4();p+=n; n=i4();p+=n; return i4()
st=np.concatenate([[0],np.cumsum([nseq(v) for v in vols])]); print('total',st[-1])
P=json.load(open(R+'work/picked.json'))
# tsa_nr.ptf is an lmdb: taxid -> offset into .pto
import lmdb
env=lmdb.open(R+'dl/tsaidx/tsa_nr.ptf',subdir=False,readonly=True,lock=False,max_dbs=8)
pto=open(R+'dl/tsaidx/tsa_nr.pto','rb').read(); O=[];T=[]
with env.begin() as t:
    names=[k for k,_ in t.cursor()]; print(names)
    db=env.open_db(b'taxid2offset',t)
    for s,p in P.items():
        if p['src']!='t': continue
        v=t.get(struct.pack('<i',p['taxid']),db=db) 
        assert v,(s,p); off=struct.unpack('<q',v[:8])[0]; c=struct.unpack('<i',pto[off:off+4])[0]; a=np.frombuffer(pto[off+4:off+4+4*c],dtype='<i4').astype(np.int64); print(s,p['taxid'],c); O.append(a);T.append(np.full(c,p['taxid']))
O=np.concatenate(O);T=np.concatenate(T); v=np.searchsorted(st,O,side='right')-1; loc=O-st[v]; os.makedirs(R+'work/want_tsa',exist_ok=True)
for i,n in enumerate(vols):
    q=v==i; np.stack([loc[q],T[q]],1).astype('<i4').tofile(R+f'work/want_tsa/{n}.bin')
print('wanted',len(O))
