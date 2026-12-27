import re,collections,subprocess,os,statistics,sys,concurrent.futures as cf,json
R='/tmp/claude-0/s/406107989777/scratchpad/'; W=R+'work/pk/'; os.makedirs(W,exist_ok=True)
rp=lambda k:rf'(30S|50S) ribosomal protein (u?)({k})(e|P)?$'
U={'rpsa':rp('S2'),'rps3':rp('S3'),'rps9':rp('S4'),'rps2':rp('S5'),'rps5':rp('S7'),'rps15a':rp('S8'),'rps16':rp('S9'),'rps20':rp('S10'),'rps14':rp('S11'),'rps23':rp('S12'),'rps18':rp('S13'),'rps13':rp('S15'),'rps11':rp('S17'),'rps15':rp('S19'),
'rpl10a':rp('L1'),'rpl8':rp('L2'),'rpl3':rp('L3'),'rpl4':rp('L4'),'rpl11':rp('L5'),'rpl9':rp('L6'),'rplp0':rp('L10')+r'|acidic ribosomal protein P0$','rpl12':rp('L11'),'rpl13a':rp('L13'),'RPL23':rp('L14'),'rpl27a':rp('L15'),'rpl10':rp('L16|L10e'),'rpl5':rp('L18'),'rpl17':rp('L22'),'rpl26':rp('L24'),'rpl35':rp('L29'),'rpl7':rp('L30'),
'POLR2B':r"DNA-directed RNA polymerase subunit (beta|B|B'|B''|rpoB2?|rpoB1)$",'polr2a':r"DNA-directed RNA polymerase subunit (beta'|beta''|gamma|A|A'|A'')$",'POLR1C':r'DNA-directed RNA polymerase subunit (alpha|D)$',
'sec61':r'preprotein translocase subunit SecY$','srp54':r'(signal recognition particle protein|signal recognition particle protein Srp54|signal recognition particle)$','srpr':r'signal recognition particle-docking protein FtsY$','eef2':r'elongation factor (G|EF-2)$','eif5b':r'translation initiation factor (IF-2|aIF-2.*)$','eif1a':r'translation initiation factor (IF-1|eIF-1A|IF-1A)$',
'osgep':r'(transferase subunit TsaD|synthase Kae1|threonylcarbamoyladenine synthase/serine/threonine protein kinase)','DKC1':r'(pseudouridine\(55\) synthase TruB|synthase subunit Cbf5|synthase/PUA domain-containing protein)$','DIMT1L':r'(dimethyltransferase RsmA|16S ribosomal RNA methyltransferase A)$','rad51':r'(recombinase RecA|recombination protein RadA)$','sars':r'serine--tRNA ligase$'}
S={};T={}
for l in open(R+'work/prok.faa'):
    if l[0]=='>': t,a,d=l[1:].rstrip('\n').split('|',2); cur=(int(t),a); T[cur]=re.sub(r'^MULTISPECIES: ','',d)
    else: S[cur]=l.strip()
def run(g):
    rx=re.compile(U[g]); c=collections.defaultdict(list)
    for k,d in T.items():
        if 'partial' in d: continue
        if rx.search(d): c[k[0]].append(k)
    if not c: return g,None
    allL=[len(S[k]) for v in c.values() for k in v]; med=statistics.median(allL)
    seed=[min(v,key=lambda k:abs(len(S[k])-med)) for v in c.values()]
    f=W+g; open(f+'.seed.fa','w').write(''.join(f'>{k[0]}|{k[1]}\n{S[k]}\n' for k in seed))
    if not os.path.exists(f+'.dom'): subprocess.run(f'mafft --quiet --auto {f}.seed.fa > {f}.seed.aln && hmmbuild --amino {f}.hmm {f}.seed.aln >/dev/null && hmmsearch --cpu 1 -E 1e-5 --domtblout {f}.dom {f}.hmm {R}work/prok.faa >/dev/null',shell=True,check=True)
    hits=collections.defaultdict(list)
    for l in open(f+'.dom'):
        if l[0]=='#': continue
        p=l.split(); t,a,_=p[0].split('|',2); k=(int(t),a); hits[int(t)].append((float(p[7]),int(p[5]),int(p[15]),int(p[16]),k))
    return g,(c,hits,med)
if __name__=='__main__':
    miss=collections.Counter()
    with cf.ThreadPoolExecutor(3) as ex: res=dict(ex.map(run,U))
    out={}
    # SRP54 and FtsY are paralogues: give each protein to the profile it matches best
    A_,B_=res['srp54'][1],res['srpr'][1]
    sc=lambda H:{x[4]:x[0] for t in H for x in sorted(H[t])}
    sa,sb=sc(A_),sc(B_)
    for H,o,m in ((A_,sb,sa),(B_,sa,sb)):
        for t in H: H[t]=[x for x in H[t] if m[x[4]]>o.get(x[4],-1)]
    ids=json.load(open(R+'work/prok_taxids.json'))
    for g,r in res.items():
        if r is None: print(g,'NO TITLES'); continue
        c,h,med=r; sel={}; odd=[]
        for t in ids:
            L=sorted(h.get(t,[]),key=lambda x:-x[0])
            if not L: miss[t]+=1; odd.append(f'{t}:none'); continue
            # keep best sequence; for split genes, add sequences that cover other profile parts
            best=L[0]; keep=[best[4]]; cov=set(range(best[2],best[3]))
            for x in L:
                if x[4]==best[4]: cov|=set(range(x[2],x[3]))
            for x in L:
                if x[4] in keep: continue
                r_=set(range(x[2],x[3]))
                if len(r_)>80 and len(r_&cov)<0.15*len(r_) and x[0]>60: keep.append(x[4]); cov|=r_
            st={x[4]:min(y[2] for y in L if y[4]==x[4]) for x in L}; keep.sort(key=lambda k:st[k])
            sel[t]=keep
            if not any(k in c.get(t,[]) for k in keep): odd.append(f'{t}:{T[keep[0]][:34]}')
        out[g]={str(t):[k[1] for k in v] for t,v in sel.items()}
        print(g,'n',len(sel),'len',int(med),'odd',odd[:5])
    json.dump(out,open(R+'work/prok_sel.json','w')); print('missing per taxon',miss.most_common(6))
