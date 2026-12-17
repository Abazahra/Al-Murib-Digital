"""Build traceable navigation chunks only for explicitly approved sources."""
import hashlib, re, json, sys
from pathlib import Path
def build(raw, approval):
    if approval.get('status') not in ('verified_open','public_domain_reviewed') or approval.get('redistribution_allowed') is not True:
        raise PermissionError('Source not approved for redistribution')
    if hashlib.sha256(raw).hexdigest()!=approval.get('sha256'):
        raise ValueError('Source checksum mismatch')
    raw.decode('utf-8')
    marker=b'#META#Header#End#'
    if marker not in raw: raise ValueError('Missing header')
    start=raw.index(marker)+len(marker)
    offsets=[start]+[start+m.start() for m in re.finditer(rb'^###\s+[|$]+',raw[start:],re.M)]+[len(raw)]
    offsets=sorted(set(offsets))
    chunks=[]
    for a,b in zip(offsets,offsets[1:]):
        if not raw[a:b].strip(): continue
        chunks.append(dict(chunk_no=len(chunks)+1,start_byte=a,end_byte=b,text_sha256=hashlib.sha256(raw[a:b]).hexdigest(),kind='navigation_chunk'))
    return chunks
def test():
    raw='#META#Header#End#\n### | كتاب\n# حديث\n### || باب\n# نص'.encode()
    approval=dict(status='verified_open',redistribution_allowed=True,sha256=hashlib.sha256(raw).hexdigest())
    chunks=build(raw,approval)
    assert len(chunks)==2
    for c in chunks:
        assert hashlib.sha256(raw[c['start_byte']:c['end_byte']]).hexdigest()==c['text_sha256']
    for bad in [{},dict(approval,redistribution_allowed=False),dict(approval,sha256='wrong')]:
        try: build(raw,bad)
        except (PermissionError,ValueError): pass
        else: raise AssertionError('Invalid source accepted')
    print('Navigation and rights gate tests passed')
if __name__=='__main__':
    if sys.argv[1:]==['--self-test']: test()
    else: print(json.dumps(build(Path(sys.argv[1]).read_bytes(),json.loads(Path(sys.argv[2]).read_text())),indent=2))
