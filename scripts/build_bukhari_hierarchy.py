"""Diagnostic hierarchy; source headings are not canonical hadith numbers."""
import hashlib, re, json, sys
from pathlib import Path

def build(raw, expected_sha):
    if hashlib.sha256(raw).hexdigest() != expected_sha:
        raise ValueError("Source checksum mismatch")
    raw.decode("utf-8")
    marker=b'#META#Header#End#'
    start=raw.index(marker)+len(marker)
    matches=list(re.finditer(rb'^### +([|]+) *([^\r\n]*)',raw[start:],re.M))
    nodes=[]
    stack=[]
    for i,m in enumerate(matches):
        level=len(m[1])
        a=start+m.start()
        b=start+matches[i+1].start() if i+1<len(matches) else len(raw)
        while stack and stack[-1]['level']>=level:
            stack.pop()
        node=dict(id=i+1,level=level,parent_id=stack[-1]['id'] if stack else None,start_byte=a,end_byte=b,text_sha256=hashlib.sha256(raw[a:b]).hexdigest())
        nodes.append(node)
        stack.append(node)
    assert all(n['parent_id'] is None or n['parent_id']<n['id'] for n in nodes)
    return dict(publication_approved=False,kind='diagnostic_navigation',source_sha256=expected_sha,preamble_bytes=[start,nodes[0]['start_byte'] if nodes else len(raw)],nodes=nodes)

def test():
    raw='#META#Header#End#\n### | كتاب\n### || باب\n### ||| نص\n### | كتاب آخر\n### || باب'.encode()
    report=build(raw,hashlib.sha256(raw).hexdigest())
    assert [n['parent_id'] for n in report['nodes']]==[None,1,2,None,4]
    assert report['publication_approved'] is False
    for n in report['nodes']:
        assert hashlib.sha256(raw[n['start_byte']:n['end_byte']]).hexdigest()==n['text_sha256']
    print('Hierarchy self-test passed')

if __name__=='__main__':
    if sys.argv[1:]==['--self-test']: test()
    else:
        report=build(Path(sys.argv[1]).read_bytes(),sys.argv[2])
        Path(sys.argv[3]).write_text(json.dumps(report,indent=2))
        print(json.dumps(dict(nodes=len(report['nodes']),roots=sum(n['parent_id'] is None for n in report['nodes']),publication_approved=False)))
