"""Diagnostic Arabic search over traceable navigation chunks."""
import re, unicodedata, hashlib
from collections import defaultdict
def tokens(text):
    text=unicodedata.normalize('NFC',text)
    text=''.join(c for c in text if unicodedata.category(c)!='Mn' and c!='ـ')
    text=text.translate(str.maketrans('أإآٱى','ااااي'))
    return re.findall(r'[\u0621-\u063a\u0641-\u064a]+',text)
def index(raw,chunks):
    postings=defaultdict(set)
    for c in chunks:
        b=raw[c['start_byte']:c['end_byte']]
        if hashlib.sha256(b).hexdigest()!=c['text_sha256']: raise ValueError('Chunk checksum mismatch')
        for token in set(tokens(b.decode('utf8'))): postings[token].add(c['chunk_no'])
    return postings
def search(postings,query):
    terms=tokens(query)
    return sorted(set.intersection(*(set(postings.get(t,())) for t in terms))) if terms else []
def test():
    from build_hadith_navigation import build
    raw='#META#Header#End#\n### | كتاب\n# إِنَّمَا الأعمال بالنيات\n### || باب\n# الصلاة'.encode()
    chunks=build(raw,dict(status='verified_open',redistribution_allowed=True,sha256=hashlib.sha256(raw).hexdigest()))
    p=index(raw,chunks)
    assert search(p,'انما الاعمال')==[1]
    assert search(p,'الصلاة')==[2]
    assert search(p,'الصلاة الاعمال')==[]
    assert search(p,'')==[]
    print('Arabic normalization and AND search passed')
if __name__=='__main__': test()
