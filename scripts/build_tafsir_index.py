#!/usr/bin/env python3
"""Build a rights-aware, source-traceable search index for the verified Ibn Kathir text."""
from __future__ import annotations
import gzip, hashlib, json, re, unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "library"
REGISTRY = LIB / "sources.json"
SOURCE_DIR = LIB / "tafsir" / "ibn-kathir"
OUT = LIB / "index" / "tafsir" / "ibn-kathir"
BOOK_ID = "tafsir-ibn-kathir-archive-org-candidate"
SLUG = "ibn-kathir"
CHUNK_TARGET_BYTES = 6000
PAGE_RE = re.compile(r"PageV\\d+P\\d+")
TOKEN_RE = re.compile(r"[\\w\\u0600-\\u06FF]+", re.UNICODE)
CONTROL_RE = re.compile(r"@(?:QB|QE)@")
DIACRITICS = {chr(cp) for cp in range(0x0600, 0x0700) if unicodedata.category(chr(cp)) in {"Mn", "Me"}}
ALEF_MAP = str.maketrans({"أ":"ا", "إ":"ا", "آ":"ا", "ٱ":"ا", "ى":"ي"})

def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def normalize_arabic(value: str) -> str:
    value = unicodedata.normalize("NFC", value).translate(ALEF_MAP)
    value = "".join(ch for ch in value if ch not in DIACRITICS and ch != "ـ").lower()
    value = "".join(ch if (ch.isalnum() or "\\u0600" <= ch <= "\\u06ff") else " " for ch in value)
    return " ".join(value.split())

def dump_gzip(path: Path, payload: object) -> int:
    raw = (json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\\n").encode("utf-8")
    packed = gzip.compress(raw, compresslevel=9, mtime=0)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(packed)
    return len(packed)

def main() -> None:
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    entry = next((x for x in registry["sources"] if x.get("id") == BOOK_ID), None)
    if not entry:
        raise ValueError("Missing Ibn Kathir source registry entry")
    if entry.get("verification_status") != "verified_open" or entry.get("redistribution_allowed") is not True:
        raise ValueError("Ibn Kathir source rights are not approved for indexing")
    if entry.get("commercial_use_allowed") is not False or entry.get("text_imported") is not True:
        raise ValueError("Ibn Kathir import/rights safeguards failed")
    paths = sorted(SOURCE_DIR.glob("part-*.mARkdown"))
    if len(paths) != 18:
        raise ValueError(f"Expected 18 numbered source parts, found {len(paths)}")
    parts, catalog_parts, combined_hash = [], [], hashlib.sha256()
    for number, path in enumerate(paths, 1):
        expected = f"part-{number:02d}.mARkdown"
        if path.name != expected:
            raise ValueError(f"Non-sequential source part: expected {expected}, got {path.name}")
        raw = path.read_bytes()
        raw.decode("utf-8", errors="strict")
        digest = sha256(raw)
        parts.append((number, path, raw, digest))
        catalog_parts.append({"part": number, "path": str(path.relative_to(ROOT)), "bytes": len(raw), "sha256": digest})
        combined_hash.update(raw)
    source_sha = combined_hash.hexdigest()
    chunks, postings = [], defaultdict(list)
    heading = None
    header_seen = False
    for number, path, raw, _digest in parts:
        marker = b"#META#Header#End#"
        header_end = raw.find(marker)
        if header_end >= 0:
            body_start = header_end + len(marker)
            newline = raw.find(b"\\n", body_start)
            if newline >= 0:
                body_start = newline + 1
            header_seen = True
        elif header_seen:
            body_start = 0
        else:
            raise ValueError(f"First part lacks OpenITI header terminator: {path.name}")
        cursor = body_start
        current = bytearray()
        current_start = cursor
        def flush(end_offset: int) -> None:
            nonlocal current, current_start
            if not current:
                return
            text = bytes(current).decode("utf-8", errors="strict")
            visible = CONTROL_RE.sub("", text).replace("~~", " ")
            visible = re.sub(r"(?m)^#+\\s*", "", visible)
            visible = " ".join(visible.split())
            chunk_no = len(chunks)
            chunks.append({
                "chunk_no": chunk_no, "part": number,
                "source_file": str(path.relative_to(ROOT)),
                "start_byte": current_start, "end_byte": end_offset,
                "text_sha256": sha256(bytes(current)), "heading": heading,
                "page_markers": list(dict.fromkeys(PAGE_RE.findall(text))),
                "preview": visible[:280],
            })
            normalized = normalize_arabic(text)
            for token in set(TOKEN_RE.findall(normalized)):
                if len(token) >= 2:
                    postings[token].append(chunk_no)
            current = bytearray()
        for line in raw[body_start:].splitlines(keepends=True):
            line_text = line.decode("utf-8", errors="strict").strip()
            if line_text.startswith("# |") or line_text.startswith("# +") or line_text.startswith("# -"):
                heading = " ".join(re.sub(r"^#\\s*", "", line_text).split())[:300]
            if not current:
                current_start = cursor
            current.extend(line)
            cursor += len(line)
            if len(current) >= CHUNK_TARGET_BYTES:
                flush(cursor)
        flush(cursor)
    OUT.mkdir(parents=True, exist_ok=True)
    chunk_bytes = dump_gzip(OUT / "chunks.json.gz", {
        "schema_version": 1, "book_id": BOOK_ID,
        "source_checksum_sha256": source_sha, "chunk_count": len(chunks), "chunks": chunks,
    })
    search_bytes = dump_gzip(OUT / "search-index.json.gz", {
        "schema_version": 1, "book_id": BOOK_ID, "source_checksum_sha256": source_sha,
        "normalization": "NFC; Arabic combining marks and tatwil removed; alef variants unified; alif maqsura mapped to ya",
        "terms": dict(postings),
    })
    catalog = {
        "schema_version": 1, "project": "Al-Mu'rib Digital",
        "index_type": "derived-offline-search-and-reader-index",
        "generated_from": "verified immutable OpenITI source parts",
        "books": [{
            "book_id": BOOK_ID, "slug": SLUG,
            "title_ar": entry["title_ar"], "title_id": entry["title_id"],
            "author": entry["author"], "madhhab": None,
            "source_name": entry["source_name"], "source_uri": entry["source_uri"],
            "source_url": entry["raw_text_url"], "license": entry["license"],
            "license_url": entry["license_url"],
            "source_checksum_sha256": source_sha, "source_bytes": sum(p["bytes"] for p in catalog_parts),
            "part_count": len(catalog_parts), "chunk_count": len(chunks),
            "chunks_url": f"{SLUG}/chunks.json.gz", "search_index_url": f"{SLUG}/search-index.json.gz",
            "reader_source_parts": catalog_parts,
            "compressed_bytes": {"chunks": chunk_bytes, "search": search_bytes},
            "verification_status": "verified_open", "search_ready": True, "reader_ready": True,
            "attribution": "OpenITI, version URI 0774IbnKathir.TafsirQuran.JK000161-ara2; CC BY-NC-SA 4.0. Non-commercial use; adaptations under the same license.",
        }],
        "notice": "Search results are navigational references, not tafsir authority. Preserve exact source quotations and verify them against the cited edition.",
    }
    (OUT.parent / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    manifest = {
        "book_id": BOOK_ID, "source_uri": entry["source_uri"], "license": entry["license"],
        "source_checksum_sha256": source_sha, "source_bytes": sum(p["bytes"] for p in catalog_parts),
        "part_count": len(catalog_parts), "parts": catalog_parts,
        "chunk_count": len(chunks), "term_count": len(postings),
        "note": "Checksums computed from the exact committed source files; source files remain unchanged.",
    }
    (OUT / "build-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\\n", encoding="utf-8")
    print(f"BUILT {BOOK_ID}: {len(chunks)} chunks, {len(postings)} terms, {len(catalog_parts)} parts")
if __name__ == "__main__":
    main()
