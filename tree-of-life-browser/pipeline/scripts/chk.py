import sys,struct; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import tax,rsidx,numpy as np
R='/tmp/claude-0/s/406107989777/scratchpad/'
n=tax.names(); par=tax.parents()
byname={}
for t,(s,c) in n.items(): byname.setdefault(s.lower(),t)
kids={}
for t,p in par.items(): kids.setdefault(p,[]).append(t)
def sub(t,depth=6):
    out=[t]; st=[t]
    while st:
        x=st.pop()
        for k in kids.get(x,[]):
            if k!=x: out.append(k); st.append(k)
    return out
h=rsidx.env.open_db(b'taxid2offset'); pto=np.memmap(R+'dl/rsidx/refseq_protein.pto',dtype='<i4',mode='r')
def cnt(t):
    with rsidx.env.begin(db=h) as tx: v=tx.get(struct.pack('<i',t))
    if v is None: return 0,None
    o=struct.unpack('<q',v)[0]//4; c=int(pto[o]); return c,np.asarray(pto[o+1:o+1+c])
if __name__=='__main__':
    for line in open(sys.argv[1]):
        line=line.strip()
        if line.startswith('#'): print(line); continue
        r=[]
        for s in line.split('|'):
            t=byname.get(s.lower())
            if t is None: r.append(f'{s}=??'); continue
            best=max(((cnt(x)[0],x) for x in sub(t)),default=(0,t))
            r.append(f'{s.split()[0][:6]}.{s.split()[1][:6] if len(s.split())>1 else ""}={best[0]}'+('' if best[1]==t else f'@{best[1]}'))
        print('  '.join(r))
