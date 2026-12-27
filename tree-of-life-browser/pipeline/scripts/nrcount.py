import lmdb,struct,numpy as np,pickle,sys
R='/tmp/claude-0/s/406107989777/scratchpad/'
env=lmdb.open(R+'dl/nridx/nr.ptf',subdir=False,readonly=True,lock=False,max_dbs=8,map_size=1<<34)
h=env.open_db(b'taxid2offset',create=False)
ks=[];vs=[]
with env.begin(db=h) as t:
    for k,v in t.cursor(): ks.append(struct.unpack('<i',k)[0]); vs.append(struct.unpack('<q',v)[0])
vs=np.array(vs,dtype=np.int64); o=np.argsort(vs); s=vs[o]; end=np.concatenate([s[1:],[6374433040]])
cnt=(end-s)//4-1
C={ks[i]:(int(c),int(vs[i])) for i,c in zip(o,cnt)}
pickle.dump(C,open(R+'work/nr_counts.pkl','wb')); print(len(C), 'human',C.get(9606), 'fly',C.get(7227), 'neg',sum(1 for c in cnt if c<0))
