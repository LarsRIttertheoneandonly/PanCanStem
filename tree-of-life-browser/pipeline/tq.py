"""Offline NCBI taxonomy (names, ranks, lineages, wiki text)."""
import sys,types
for m in ('ncbi_refseq_accession_db','ncbi_refseq_accession_lengths','ncbi_refseq_accession_offsets'):
    x=types.ModuleType(m); x.db='/dev/null'; sys.modules.setdefault(m,x)
import taxoniq
from functools import lru_cache
sys.path.insert(0,'/tmp/claude-0/s/406107989777/scratchpad/src')
import tax
PAR=tax.parents()
T=taxoniq.Taxon
@lru_cache(None)
def name(t):
    try: return T(int(t)).scientific_name
    except Exception: return None
@lru_cache(None)
def tid(nm):
    try: return T(scientific_name=nm).tax_id
    except Exception: return None
@lru_cache(None)
def lin(t):
    o=[]
    while t in PAR and PAR[t]!=t: o.append(t); t=PAR[t]
    return tuple(o)
def wiki(t):
    try: return T(int(t)).en_wiki_title
    except Exception: return None
def desc(t):
    try: return T(int(t)).description
    except Exception: return None
KIDS={}
for c,p in PAR.items():
    if c!=p: KIDS.setdefault(p,[]).append(c)
def sub(t):
    out=[t]; st=[t]
    while st:
        for k in KIDS.get(st.pop(),()): out.append(k); st.append(k)
    return out
