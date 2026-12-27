"""geological layers from the official ICS chart (dl/ics/chart.ttl, https://github.com/i-c-stratigraphy/chart) -> work/ics.json
Every rank is checked: its layers must follow each other without a gap, and finer layers must fill their parent exactly."""
import re,json; R='/tmp/claude-0/s/406107989777/scratchpad/'
t=open(R+'dl/ics/chart.ttl').read(); V={}
for b in re.split(r'\n(?=gtsd:[A-Za-z0-9]+\n)',t):
    m=re.match(r'gtsd:([A-Za-z0-9]+)\n',b); b=b.split('\n.\n')[0]  # a record ends with a lone full stop
    if not m or 'gts:rank' not in b: continue
    rk=re.findall(r'rank:([A-Za-z-]+)',re.search(r'gts:rank(.*?);',b,re.S)[1]); col=re.search(r'schema:color "(#[0-9A-Fa-f]{6})"',b); nm=re.search(r'skos:prefLabel(.*?);\n',b,re.S); en=(re.search(r'"([^"]+)"@en\b',nm[1]) if nm else None) or m
    ag=[re.search(r'gtsd:inMYA ([\d.]+)',x[1])[1] if (x:=re.search(r'time:has%s(.*?)\] ;'%k,b,re.S)) and 'inMYA' in x[1] else None for k in ('Beginning','End')]; up=re.findall(r'gtsd:(\w+)',(re.search(r'skos:broader(.*?);',b,re.S) or [0,''])[1])
    V[m[1]]=dict(r=rk,n=en[1],a=ag[0],b=ag[1],c=col and col[1],up=up)
out=[]; assert V['Ludlow']['b']=='419.62' and V['Ludfordian']['b']==V['Pridoli']['a']=='422.7'; V['Ludlow']['b']='422.7'  # slip in the source file: Ludlow's last age ends, and Pridoli starts, at 422.7
for rank in ('Eon','Era','Period','Sub-Period','Epoch'):
    L=sorted([(float(v['b'] or 0),float(v['a'] or 4567),k,v) for k,v in V.items() if rank in v['r']],key=lambda x:x[0])
    for (b,a,k,v),nx in zip(L,L[1:]+[None]):
        if nx and abs(nx[0]-a)>1e-9: print('  gap or overlap in',rank,'after',v['n'],a,'->',nx[3]['n'],nx[0])
    for b,a,k,v in L:
        out.append([rank,v['n'],[v['a'] or '4567',v['b'] or '0'],v['c']]); u=[V[x] for x in v['up'] if x in V and V[x]['a']]
        for p in u:
            if not (float(p['b'] or 0)-1e-9<=b and a<=float(p['a'])+1e-9): print('  outside its parent:',v['n'],b,a,p['n'],p['b'],p['a'])
    print(rank,len(L),'from',L[0][0],'to',L[-1][1])
if __name__=='__main__':
    old={(x[0],x[1]):x for x in json.load(open(R+'work/ics_v1.json'))}; new={(x[0],x[1]):x for x in out}
    for k in sorted(set(old)|set(new)):
        if k not in old: print('new  ',new[k])
        elif k not in new: print('gone ',old[k])
        elif old[k]!=new[k]: print('other',old[k],'->',new[k])
    json.dump(out,open(R+'work/ics.json','w'),ensure_ascii=False)
