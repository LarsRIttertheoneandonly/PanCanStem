import rdata,pickle,warnings; warnings.filterwarnings('ignore')
R='/tmp/claude-0/s/406107989777/scratchpad/'
p=rdata.parser.parse_file('/home/user/phylotastic/datelife/data/opentree_chronograms.rda')
d=rdata.conversion.convert(p,default_encoding='utf8')
o=d['opentree_chronograms']
print(type(o), list(o.keys()) if hasattr(o,'keys') else '')
pickle.dump(o,open(R+'work/chron.pkl','wb'))
for k in o:
    try: print(k,type(o[k]),len(o[k]))
    except Exception as e: print(k,type(o[k]))
t=o['trees'][0]; print(type(t), t.keys() if hasattr(t,'keys') else '')
