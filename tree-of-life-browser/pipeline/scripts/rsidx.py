import lmdb, struct, numpy as np, sys
R='/tmp/claude-0/s/406107989777/scratchpad/'
env=lmdb.open(R+'dl/rsidx/refseq_protein.ptf',subdir=False,readonly=True,lock=False,max_dbs=8,map_size=1<<34)
def dbs():
    with env.begin() as t: return [bytes(k) for k,_ in t.cursor()][:8]
_db=None
def taxmap():
    """taxid -> list of byte offsets into .pto"""
    d={}
    db=env.open_db(b'taxid2offset',create=False) if b'taxid2offset' in dbs() else None
    with env.begin(db=db) as t:
        for k,v in t.cursor(): d.setdefault(k,[]).append(v)
    return d
if __name__=='__main__':
    print('sub-dbs',dbs()); 
    with env.begin() as t: print(t.stat())
