"""Hadith source structure diagnostics; no text publication."""
import re, hashlib, json, sys
from pathlib import Path
HEADER=b'#META#Header#End#'
def inspect(raw):
    raw.decode('utf-8')
    if HEADER not in raw: raise ValueError('missing OpenITI header')
    start=raw.index(HEADER)+len(HEADER)
    headings=[]
    pos=start
    for line in raw[start:].splitlines(keepends=True):
        m=re.match(rb'^\s*###\s*([|$]+)',line)
        if m:
            headings.append(dict(start_byte=pos,end_byte=pos+len(line),level=len(m.group(1)),sha256=hashlib.sha256(line).hexdigest()))
        pos+=len(line)
    return dict(bytes=len(raw),sha256=hashlib.sha256(raw).hexdigest(),heading_count=len(headings),page_marker_count=len(re.findall(rb'PageV\d+P\d+',raw[start:])),structure='heading_markers' if headings else 'unstructured_review_required',publication_approved=False)
def selftest():
    raw=HEADER+b'\n### | '+ 'كتاب'.encode()+b'\n# '+ 'حديث'.encode()+b'\nPageV01P002'
    x=inspect(raw)
    assert x['heading_count']==1 and x['page_marker_count']==1
    assert inspect(HEADER+b'\n# text')['structure']=='unstructured_review_required'
    try: inspect(b'invalid')
    except ValueError: pass
    else: raise AssertionError('missing header accepted')
    print('Self-test passed')
if __name__=='__main__':
    if sys.argv[1:]==['--self-test']: selftest()
    else: print(json.dumps(inspect(Path(sys.argv[1]).read_bytes()),indent=2))
