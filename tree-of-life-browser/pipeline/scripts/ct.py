"""chronogram helpers: node ages, newick-ish printing"""
import sys,numpy as np; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import chron
L=chron.load()
class C:
    def __init__(s,i):
        s.name,t=L[i]; s.tips=[str(x) for x in t['tip.label']]; s.n=len(s.tips)
        e=np.asarray(t['edge']).astype(int); el=np.asarray(t['edge.length'],float)
        s.kids={};s.par={};s.len={}
        for (p,c),l in zip(e,el): s.kids.setdefault(int(p),[]).append(int(c)); s.par[int(c)]=int(p); s.len[int(c)]=l
        s.root=[p for p in s.kids if p not in s.par][0]
        s.dep={s.root:0.0}; st=[s.root]; s.order=[]
        while st:
            x=st.pop(); s.order.append(x)
            for c in s.kids.get(x,()): s.dep[c]=s.dep[x]+s.len[c]; st.append(c)
        s.H=max(s.dep[i+1] for i in range(s.n)); s.age={x:s.H-d for x,d in s.dep.items()}
        s.nl=[str(x) for x in t['node.label']] if 'node.label' in t and t['node.label'] is not None else None
    def show(s,x=None,mina=0,maxd=99,d=0):
        x=x or s.root
        if x<=s.n: return s.tips[x-1]
        if s.age[x]<mina or d>=maxd:
            y=x; c=0; st=[x]; names=[]
            while st:
                q=st.pop()
                if q<=s.n: c+=1; names.append(s.tips[q-1])
                else: st+=s.kids[q]
            return f"[{c}:{names[0][:18]}..{names[-1][:18]}]"
        return '('+','.join(s.show(c,mina,maxd,d+1) for c in s.kids[x])+f'){s.age[x]:.0f}'
if __name__=='__main__':
    i=int(sys.argv[1]); c=C(i); print(c.name[:260]); print(c.show(mina=float(sys.argv[2]))[:int(sys.argv[3])])
