"""parse tree.txt -> nodes with ids; checks bifurcation"""
import re
R='@WORK@/'
def load(p=R+'src/tree.txt'):
    nodes=[];st=[]
    for ln in open(p):
        if ln.startswith('#') or not ln.strip(): continue
        d=len(ln)-len(ln.lstrip(' ')); s=ln.strip()
        kind,rest=s.split(' ',1); f=rest.split('|')
        nd=dict(id=len(nodes),d=d,sp=kind=='S',q=kind.endswith('?'),n=f[0],c=f[1] if len(f)>1 else '',src=f[2] if len(f)>2 else '',k=[],p=None)
        while st and st[-1]['d']>=d: st.pop()
        if st: 
            assert st[-1]['d']==d-1,ln; nd['p']=st[-1]['id']; st[-1]['k'].append(nd['id'])
        nodes.append(nd); st.append(nd)
    return nodes
def rd(name): # tables of ages: work/<name>.json, fork numbers are the keys
    import json; j=json.load(open(R+'work/'+name+'.json')); f=lambda d:{int(k):v for k,v in d.items()}; return tuple(map(f,j)) if isinstance(j,list) else f(j)
def wr(name,x):
    import json; t=json.dumps(x,default=float,ensure_ascii=False,separators=(',',':')); open(R+'work/'+name+'.json','w').write(re.sub(r'("\d+":[\[{])',r'\n\1',t)+'\n')
if __name__=='__main__':
    N=load(); sp=[x for x in N if x['sp']]; print('species',len(sp),'forks',len(N)-len(sp))
    for x in N:
        if (not x['sp'] and len(x['k'])!=2) or (x['sp'] and x['k']): print('BAD',x['n'],[N[i]['n'] for i in x['k']])
    import collections; print([k for k,v in collections.Counter(x['n'] for x in N).items() if v>1], collections.Counter(x['src'] for x in sp))
