import sys,json,struct,os,numpy as np,pickle; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
R='/tmp/claude-0/s/406107989777/scratchpad/'
import tq,rsidx
P=json.load(open(R+'work/picked.json'))
RS=pickle.load(open(R+'work/rs_counts.pkl','rb'))
u=max(tq.sub(5270),key=lambda y:RS.get(y,0)); P['Ustilago maydis']=dict(src='r',taxid=u,sp=5270,n=RS.get(u,0),part=False); print('Ustilago',u,RS.get(u))
json.dump(P,open(R+'work/picked.json','w'))
st=np.load(R+'work/volstart.npy'); h=rsidx.env.open_db(b'taxid2offset'); pto=np.memmap(R+'dl/rsidx/refseq_protein.pto',dtype='<i4',mode='r')
O=[];T=[]
with rsidx.env.begin(db=h) as tx:
    for s,p in P.items():
        if p['src']!='r': continue
        o=struct.unpack('<q',tx.get(struct.pack('<i',p['taxid'])))[0]//4; c=int(pto[o]); x=np.asarray(pto[o+1:o+1+c]); O.append(x); T.append(np.full(c,p['taxid'],np.int32))
O=np.concatenate(O).astype(np.int64);T=np.concatenate(T); v=np.searchsorted(st,O,side='right')-1; loc=(O-st[v]).astype(np.int32)
os.makedirs(R+'work/want_rs',exist_ok=True)
for i in range(57):
    m=v==i; np.stack([loc[m],T[m]],1).astype('<i4').tofile(R+f'work/want_rs/{i:02d}.bin')
print('refseq wanted',len(O))
