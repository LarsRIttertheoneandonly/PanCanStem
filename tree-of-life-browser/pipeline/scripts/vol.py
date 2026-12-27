import struct,numpy as np,glob
R='/tmp/claude-0/s/406107989777/scratchpad/'
def readpin(path):
    f=open(path,'rb'); b=f.read(4096)
    p=0
    def i4():
        nonlocal p; v=struct.unpack('>i',b[p:p+4])[0]; p+=4; return v
    ver=i4(); typ=i4(); 
    vol=i4() if ver==5 else 0
    n=i4(); title=b[p:p+n]; p+=n
    lm=b''
    if ver==5: n=i4(); lm=b[p:p+n]; p+=n
    n=i4(); ts=b[p:p+n]; p+=n
    nseq=i4(); tot=struct.unpack('<q',b[p:p+8])[0]; p+=8; mx=i4()
    f.seek(p); hdr=np.frombuffer(f.read(4*(nseq+1)),dtype='>u4'); seq=np.frombuffer(f.read(4*(nseq+1)),dtype='>u4')
    return dict(ver=ver,typ=typ,vol=vol,title=title,lmdb=lm,nseq=nseq,tot=tot,mx=mx,hdr=hdr,seq=seq)
if __name__=='__main__':
    a=readpin(R+'dl/pin/refseq_protein.00.pin'); print({k:(v if not hasattr(v,'shape') else (v[:3],v[-1])) for k,v in a.items()})
