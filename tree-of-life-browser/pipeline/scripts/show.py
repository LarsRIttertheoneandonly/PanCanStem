import sys; sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src'); from dates import *
top=sys.argv[1]; stop=set(sys.argv[2].split(',')) if len(sys.argv)>2 else set()
def go(i,d):
    x=N[i]
    if x['sp'] or x['n'] in stop: return
    e=est(i); print('.'*d+x['n'][:26],'|',(f"{e['age']:.0f} "+' '.join(f"{t}:{v:.3g}" for t,v,w in e['L'][:9])) if e else 'NONE')
    for k in x['k']: go(k,d+1)
go(next(x['id'] for x in N if x['n']==top),0)
