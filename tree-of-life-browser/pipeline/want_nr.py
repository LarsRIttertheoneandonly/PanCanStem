import sys,json,struct,os,numpy as np,pickle,subprocess,concurrent.futures as cf
R='/tmp/claude-0/s/406107989777/scratchpad/'; B='https://ncbi-blast-databases.s3.amazonaws.com/'+open(R+'work/blastdir').read().strip()+'/'
def rng(k,a,b): return subprocess.run(['curl','-s','--retry','5','-r',f'{a}-{b-1}',B+k],capture_output=True).stdout
def nseq(v):
    b=rng(f'nr.{v:03d}.pin',0,4096); p=0
    def i4():
        nonlocal p; x=struct.unpack('>i',b[p:p+4])[0]; p+=4; return x
    i4();i4();i4(); n=i4();p+=n; n=i4();p+=n; n=i4();p+=n; return i4()
if __name__=='__main__':
    with cf.ThreadPoolExecutor(16) as ex: ns=list(ex.map(nseq,range(180)))
    st=np.concatenate([[0],np.cumsum(ns)]); np.save(R+'work/nrstart.npy',st); print('nr total',st[-1])
    P=json.load(open(R+'work/picked.json')); C=pickle.load(open(R+'work/nr_counts.pkl','rb')); O=[];T=[]
    for s,p in P.items():
        if p['src']!='n': continue
        c,off=C[p['taxid']]; b=np.frombuffer(rng('nr.pto',off,off+4+4*c),dtype='<i4'); assert b[0]==c,(s,b[0],c); O.append(b[1:].astype(np.int64)); T.append(np.full(c,p['taxid'],np.int32)); print(s,c,end='; ')
    O=np.concatenate(O);T=np.concatenate(T); v=np.searchsorted(st,O,side='right')-1; loc=(O-st[v]).astype(np.int32); os.makedirs(R+'work/want_nr',exist_ok=True)
    for i in range(180):
        m=v==i; np.stack([loc[m],T[m]],1).astype('<i4').tofile(R+f'work/want_nr/{i:03d}.bin')
    print('\nwanted',len(O))
