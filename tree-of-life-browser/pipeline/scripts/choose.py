import json,os,sys,pickle,numpy as np,collections
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import orth2 as o,qc
G,ref,r,z,cor,Ls=pickle.load(open(R+'work/qc2.pkl','rb')); K=set(json.load(open(R+'work/prok_sel.json'))); bad=z>1.9
rare={'Welwitschia mirabilis','Equisetum arvense','Euperipatoides rowelli','Anthoceros agrestis','Cycas revoluta','Ginkgo biloba'}
sc=[]
for k,g in enumerate(G):
    S=qc.readfa(qc.A+g+'.fa'); occ=sum(o.isE[s] and not bad[k,s] for s in S); fl=int(bad[k].sum()); rr=sum(o.sp[s] in rare for s in S)
    sc.append((g,cor[k],occ,fl,Ls[g],rr,g in K,r[k]))
print('universal genes: corr',[(g,round(c,2),oc,fl) for g,c,oc,fl,L,rr,u,_ in sc if u and (c<.85 or oc<245 or fl>20)])
ok=[x for x in sc if (x[6] and x[1]>.7 and x[2]>200) or (x[1]>=.86 and x[2]>=258 and x[3]<=16) or (x[5]>=2 and x[1]>=.8 and x[2]>=240)]
print('chosen',len(ok),'universal among them',sum(x[6] for x in ok),'sites (quick alignment)',sum(x[4] for x in ok),'rare-species genes',{s:sum(o.ix[s] in qc.readfa(qc.A+x[0]+'.fa') for x in ok) for s in rare}); print('rate range',np.round(np.quantile([x[7] for x in ok],[0,.1,.5,.9,1]),2))
os.makedirs(R+'work/al2',exist_ok=True); n=0
for x in ok:
    k=G.index(x[0]); S=qc.readfa(qc.A+x[0]+'.fa'); keep={s:q for s,q in S.items() if not bad[k,s]}; n+=len(S)-len(keep); open(R+f'work/al2/{x[0]}.fa','w').write(''.join(f'>{s}\n{q}\n' for s,q in keep.items()))
json.dump([x[0] for x in ok],open(R+'work/chosen.json','w')); print('sequences dropped',n)
