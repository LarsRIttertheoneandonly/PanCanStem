import json,glob,re,sys
n=0
for f in glob.glob(sys.argv[1]+'/??.txt'):
    for l in open(f):
        try: r=json.loads(l)
        except Exception: continue
        n+=1; t=r.get('title',''); s=json.dumps(r)
        if not re.search(r'orilla|asmanian devil|Sarcophilus|ray wolf|Canis lupus|Kiwi|kiwi|rangutan',s): continue
        d=r['content'].get('descriptiveNonRepeating',{}); m=(d.get('online_media') or {}).get('media') or []
        for x in m[:3]: print(t[:60],'|',(x.get('usage') or {}).get('access'),'|',x.get('type'),'|',x.get('idsId'),'|',str(r['content'].get('freetext',{}).get('name','')) [:90])
print(n,'records')
