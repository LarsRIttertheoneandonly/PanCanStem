import sys,pickle; sys.path.insert(0,'@WORK@/src')
import tq
C=pickle.load(open('@WORK@/work/nr_counts.pkl','rb'))
mn=int(sys.argv[1])
for g in sys.argv[2:]:
    t=tq.tid(g)
    if t is None: print('##',g,'??'); continue
    r=sorted([(C[x][0],tq.name(x)) for x in tq.sub(t) if x in C and C[x][0]>=mn],reverse=True)
    print(f'## {g} [{len(r)}]:','; '.join(f'{b} {a/1000:.1f}k' for a,b in r[:9]))
