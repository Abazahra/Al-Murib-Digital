#!/usr/bin/env python3
"""Integrity checks for the isolated Al-Kashshaf derived index."""
import gzip, hashlib, json
from pathlib import Path

root = Path(__file__).resolve().parents[1]
src = root / "library/tafsir/al-kashshaf/source.mARkdown"
out = root / "library/index/tafsir/al-kashshaf"
catalog_path = root / "library/index/tafsir/catalog.json"
book_id = "tafsir-al-kashshaf-openiti-jk001496-ara1"

raw = src.read_bytes()
source_hash = hashlib.sha256(raw).hexdigest()
chunks_obj = json.loads(gzip.decompress((out/"chunks.json.gz").read_bytes()))
search_obj = json.loads(gzip.decompress((out/"search-index.json.gz").read_bytes()))
manifest = json.loads((out/"build-manifest.json").read_text(encoding="utf-8"))
catalog = json.loads(catalog_path.read_text(encoding="utf-8"))
book = next(x for x in catalog["books"] if x["book_id"] == book_id)

assert chunks_obj["book_id"] == search_obj["book_id"] == manifest["book_id"] == book["book_id"] == book_id
assert chunks_obj["source_checksum_sha256"] == search_obj["source_checksum_sha256"] == manifest["source_checksum_sha256"] == book["source_checksum_sha256"] == source_hash
assert manifest["source_bytes"] == len(raw) == book["source_bytes"]
chunks = chunks_obj["chunks"]
assert chunks_obj["chunk_count"] == manifest["chunk_count"] == book["chunk_count"] == len(chunks)
assert chunks and search_obj["terms"]
cache = {}
for n, item in enumerate(chunks):
    assert item["chunk_no"] == n
    assert 0 <= item["start_byte"] < item["end_byte"] <= len(raw)
    excerpt = raw[item["start_byte"]:item["end_byte"]]
    assert hashlib.sha256(excerpt).hexdigest() == item["text_sha256"]
    excerpt.decode("utf-8", errors="strict")
    if n:
        previous = chunks[n-1]
        assert previous["end_byte"] == item["start_byte"], "Gap/overlap between sequential chunks"
for token, ids in search_obj["terms"].items():
    assert token and ids == sorted(set(ids))
    assert all(0 <= idx < len(chunks) for idx in ids)
print(f"VALID {book_id}: {len(chunks)} chunks; {len(search_obj['terms'])} terms; {len(raw)} source bytes; SHA-256 {source_hash}")
