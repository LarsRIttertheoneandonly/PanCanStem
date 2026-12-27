import struct, sqlite3, numpy as np, pickle, os
R='/tmp/claude-0/s/406107989777/scratchpad/'
def names():
    p=R+'work/names.pkl'
    if os.path.exists(p): return pickle.load(open(p,'rb'))
    b=open(R+'dl/tax/taxdb.bti','rb').read(); magic,n=struct.unpack('>II',b[:8])
    # header: magic, count, then padding ints; entries (taxid,offset) big-endian
    for hdr in (8,12,16,20,24):
        if (len(b)-hdr)//8 in (n,n-1,n+1) and (len(b)-hdr)%8==0: break
    a=np.frombuffer(b[hdr:],dtype='>u4').reshape(-1,2)
    t=open(R+'dl/tax/taxdb.btd','rb').read()
    d={}
    for i in range(len(a)):
        o=int(a[i,1]); e=int(a[i+1,1]) if i+1<len(a) else len(t)
        s=t[o:e].split(b'\t'); d[int(a[i,0])]=(s[0].decode('utf8','replace'), s[1].decode('utf8','replace') if len(s)>1 else '')
    pickle.dump(d,open(p,'wb')); return d
def parents():
    c=sqlite3.connect(R+'dl/tax/taxonomy4blast.sqlite3'); return dict(c.execute('select taxid,parent from TaxidInfo'))
