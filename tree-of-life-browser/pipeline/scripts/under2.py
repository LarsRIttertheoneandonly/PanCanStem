import sys,pickle; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import tq
C=pickle.load(open('/tmp/claude-0/s/406107989777/scratchpad/work/rs_counts.pkl','rb'))
mn=int(sys.argv[1])
for g in sys.argv[2:]:
    t=tq.tid(g)
    if t is None: print('##',g,'?? no taxid'); continue
    r=sorted([(C[x],tq.name(x)) for x in tq.sub(t) if C.get(x,0)>=mn],reverse=True)
    print(f'## {g} {t} [{len(r)}]:','; '.join(f'{b} {a//1000}k' for a,b in r[:11]))
