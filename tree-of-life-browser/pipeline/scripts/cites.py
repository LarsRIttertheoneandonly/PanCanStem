"""short citation + DOI for every dating source actually used -> work/cites.json"""
import pickle,re,json,collections,sys
R='/tmp/claude-0/s/406107989777/scratchpad/'; sys.path.insert(0,R+'src'); import chron,dates
D,F=pickle.load(open(R+'work/dates.pkl','rb')); T=chron.load(); use=collections.Counter(x[0] for d in D.values() if d for x in d['src'])
def fix(s):
    for e in ('latin1','cp1252'):
        try: return s.encode(e).decode('utf8')
        except Exception: pass
    return s
MAN={1001:('Álvarez-Carretero et al. 2022','10.1038/s41586-021-04341-1'),1002:('Title et al. 2024','10.1126/science.adh2449'),1003:('Moody et al. 2024','10.1038/s41559-024-02461-1'),
'moody24':('Moody et al. 2024','10.1038/s41559-024-02461-1'),'mahen23':('Mahendrarajah et al. 2023','10.1038/s41467-023-42924-w'),'strassert21':('Strassert et al. 2021','10.1038/s41467-021-22044-z'),'betts18':('Betts et al. 2018','10.1038/s41559-018-0644-x'),'harris22':('Harris et al. 2022','10.1038/s41559-022-01885-x'),'irisarri17':('Irisarri et al. 2017','10.1038/s41559-017-0240-5'),'carlisle24':('Carlisle et al. 2024','10.1126/sciadv.adp7161'),'dosreis15':('dos Reis et al. 2015','10.1016/j.cub.2015.09.066'),'dw17':('Dohrmann & Wörheide 2017','10.1038/s41598-017-03791-w'),'tanner17':('Tanner et al. 2017','10.1098/rspb.2016.2818'),'fournier21':('Fournier et al. 2021','10.1098/rspb.2021.0675'),'foley23':('Foley et al. 2023','10.1126/science.abl8189'),'hime21':('Hime et al. 2021','10.1093/sysbio/syaa034'),'mcfadden21':('McFadden et al. 2021','10.1093/sysbio/syaa103'),'wolfe19':('Wolfe et al. 2019','10.1098/rspb.2019.0079'),'yoo25':('Yoo et al. 2025','10.1038/s41586-025-08816-3'),'prufer12':('Prüfer et al. 2012','10.1038/nature11128'),'darlim22':('Darlim et al. 2022','10.1098/rsbl.2021.0603'),'leeyates18':('Lee & Yates 2018','via 10.1098/rsbl.2021.0603'),'oaks11':('Oaks 2011','via 10.1098/rsbl.2021.0603')}
out={}
for k in use:
    if k in MAN: out[str(k)]=dict(c=MAN[k][0],d=MAN[k][1]); continue
    s=fix(T[k][0]); y=re.search(r'\b(19|20)\d\d\b',s); doi=re.search(r'10\.\d{4,9}/[^\s,;]+',s)
    a=s[:y.start()] if y else s[:60]; first=re.split(r'[,.&]| and ',a.strip())[0].strip(); n=len(re.findall(r',',a))
    out[str(k)]=dict(c=f"{first}{' et al.' if n>2 or '&' not in a and n>1 else ''} {y[0] if y else ''}".strip(),d=doi[0].rstrip('.)') if doi else '',full=s)
json.dump(out,open(R+'work/cites.json','w'),ensure_ascii=False,indent=0)
if __name__=='__main__':
    for k,v in out.items():
        if 'full' in v: print(k,'|',v['c'],'|',v['d'],'|',v['full'][:95])
