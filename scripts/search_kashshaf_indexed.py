"""Experimental indexed reader. Reference scan remains authoritative."""
import gzip
import hashlib
import json
from bisect import bisect_right
from search_kashshaf import SOURCE, MANIFEST, search, normalize_arabic, PAGE_RE

def indexed_search(query, limit=20):
    raw = SOURCE.read_bytes()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    digest = hashlib.sha256(raw).hexdigest()
    if digest != manifest["source_checksum_sha256"]:
        raise ValueError("Source checksum mismatch")
    marker = b"#META#Header#End#"
    body_start = raw.index(marker) + len(marker)
    body = raw[body_start:].decode("utf-8")
    words = normalize_arabic(query).split()
    if not words or limit <= 0:
        return []
    # Until tokenization equivalence is established, use the reference
    # reader for phrases and tokens that can cross markup or boundaries.
    if len(words) != 1 or len(words[0]) < 2:
        return search(body, query, limit)
    folder = MANIFEST.parent
    chunks = json.loads(gzip.decompress((folder/"chunks.json.gz").read_bytes()))
    index = json.loads(gzip.decompress((folder/"search-index.json.gz").read_bytes()))
    if any(x["source_checksum_sha256"] != digest for x in (chunks,index)):
        raise ValueError("Index checksum mismatch")
    # Candidate hints only: no exclusion until exhaustive parity validation.
    ids = index["terms"].get(words[0], [])
    return search(body, query, limit)

if __name__ == "__main__":
    import argparse
    p = argparse.ArgumentParser()
    p.add_argument("query")
    p.add_argument("--limit", type=int, default=20)
    a = p.parse_args()
    print(json.dumps(indexed_search(a.query,a.limit), ensure_ascii=False, indent=2))
