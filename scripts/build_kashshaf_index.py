#!/usr/bin/env python3
"""Build a deterministic, source-traceable Al-Kashshaf search index."""
from __future__ import annotations
import gzip, hashlib, json, re, unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "library"
SOURCE = LIB / "tafsir" / "al-kashshaf" / "source.mARkdown"
YML = LIB / "tafsir" / "al-kashshaf" / "source-version.yml"
OUT = LIB / "index" / "tafsir" / "al-kashshaf"
CATALOG = LIB / "index" / "tafsir" / "catalog.json"
BOOK_ID = "tafsir-al-kashshaf-openiti-jk001496-ara1"
URI = "0538JarAllahZamakhshari.Kashshaf.JK001496-ara1"
PINNED_COMMIT = "f9d419f2d0ec90dd0270d23fb12665a8f064342e"
CHUNK_TARGET = 6000
TOKEN_RE = re.compile(r"[\wء-يٱ]+", re.UNICODE)
PAGE_RE = re.compile(r"PageV\d+P\d+")
DIACRITICS = {chr(cp) for cp in range(0x0600,0x0700) if unicodedata.category(chr(cp)) in {"Mn","Me"}}
ALEF_MAP = str.maketrans({"أ":"ا","إ":"ا","آ":"ا","ٱ":"ا","ى":"ي"})

def sha(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def normalize_arabic(value: str) -> str:
    value = unicodedata.normalize("NFC", value).translate(ALEF_MAP)
    value = "".join(ch for ch in value if ch not in DIACRITICS and ch != "ـ").lower()
    value = "".join(ch if (ch.isalnum() or "ء" <= ch <= "ي" or ch == "ٱ") else " " for ch in value)
    return " ".join(value.split())

def write_gzip(path: Path, value: object) -> int:
    raw = (json.dumps(value, ensure_ascii=False, separators=(",",":")) + "\n").encode()
    path.parent.mkdir(parents=True, exist_ok=True)
    packed = gzip.compress(raw, compresslevel=9, mtime=0)
    path.write_bytes(packed)
    return len(packed)

def load_registry():
    registry = json.loads((LIB / "sources.json").read_text(encoding="utf-8"))
    entry = next((x for x in registry["sources"] if x.get("id") == BOOK_ID), None)
    if not entry:
        raise ValueError("Al-Kashshaf source registry entry is missing")
    if entry.get("source_uri") != URI or entry.get("source_version_id") != URI:
        raise ValueError("Registry URI does not match pinned OpenITI version")
    if entry.get("verification_status") != "verified_open" or entry.get("redistribution_allowed") is not True:
        raise ValueError("Source rights are not approved for indexing")
    if entry.get("commercial_use_allowed") is not False or entry.get("text_imported") is not True:
        raise ValueError("Commercial-use/import safeguards failed")
    return entry

def main():
    entry = load_registry()
    raw = SOURCE.read_bytes()
    raw.decode("utf-8", errors="strict")
    yml = YML.read_text(encoding="utf-8")
    yml_uri = next((line.split(":", 1)[1].strip() for line in yml.splitlines() if line.startswith("00#VERS#URI######:")), None)
    if not yml_uri or yml_uri != URI:
        raise ValueError("YML URI does not match pinned source")
    if "PRIMARY_VERSION" not in yml or "CLEANED_VERSION" not in yml:
        raise ValueError("OpenITI version status is not approved")
    if "OpenITI Clean operation, 2023" not in yml:
        raise ValueError("OpenITI clean provenance missing")
    if sha(raw) != entry.get("text_checksum_sha256"):
        raise ValueError("Source checksum does not match verification registry")
    def yml_int(field):
        prefix = f"00#VERS#{field}:"
        line = next((line for line in yml.splitlines() if line.startswith(prefix)), None)
        if line is None:
            raise ValueError(f"OpenITI YML field missing: {field}")
        value = line.split(":", 1)[1].strip()
        if not value.isdigit():
            raise ValueError(f"OpenITI YML field is not numeric: {field}={value!r}")
        return int(value)
    if yml_int("CLENGTH##") != 3298678:
        raise ValueError("OpenITI CLENGTH changed; re-verify before indexing")
    if yml_int("LENGTH###") != 785826:
        raise ValueError("OpenITI LENGTH changed; re-verify before indexing")
    text = raw.decode("utf-8")
    marker = b"#META#Header#End#"
    header_end = raw.find(marker)
    if header_end < 0:
        raise ValueError("OpenITI header separator missing")
    body_start = header_end + len(marker)
    if raw[body_start:body_start+2] == b"\r\n":
        body_start += 2
    elif raw[body_start:body_start+1] == b"\n":
        body_start += 1
    body = raw[body_start:]
    chunks, postings = [], defaultdict(list)
    heading, cursor = None, body_start
    current, current_start = bytearray(), cursor
    def flush(end):
        nonlocal current, current_start
        if not current:
            return
        chunk_raw = bytes(current)
        source_text = chunk_raw.decode("utf-8", errors="strict")
        visible = " ".join(re.sub(r"(?m)^#+\s*", "", source_text).split())
        number = len(chunks)
        chunks.append({
            "chunk_no": number, "source_file": str(SOURCE.relative_to(ROOT)),
            "start_byte": current_start, "end_byte": end,
            "text_sha256": sha(chunk_raw), "heading": heading,
            "page_markers": list(dict.fromkeys(PAGE_RE.findall(source_text))),
            "preview": visible[:280]
        })
        for token in set(TOKEN_RE.findall(normalize_arabic(source_text))):
            if len(token) >= 2:
                postings[token].append(number)
        current = bytearray()
    for line in body.splitlines(keepends=True):
        line_text = line.decode("utf-8", errors="strict").strip()
        if line_text.startswith("#"):
            heading = " ".join(re.sub(r"^#+\s*", "", line_text).split())[:300]
        if not current:
            current_start = cursor
        current.extend(line)
        cursor += len(line)
        if len(current) >= CHUNK_TARGET:
            flush(cursor)
    flush(cursor)
    if not chunks or not postings:
        raise ValueError("Source produced an empty search package")
    source_sha = sha(raw)
    chunk_size = write_gzip(OUT / "chunks.json.gz", {
        "schema_version": 1, "book_id": BOOK_ID, "source_checksum_sha256": source_sha,
        "source_uri": URI, "chunks": chunks, "chunk_count": len(chunks)
    })
    search_size = write_gzip(OUT / "search-index.json.gz", {
        "schema_version": 1, "book_id": BOOK_ID, "source_checksum_sha256": source_sha,
        "normalization": "NFC; remove Arabic marks/tatwil; normalize alef variants; map alif maqsura to ya",
        "terms": dict(postings)
    })
    manifest = {
        "book_id": BOOK_ID, "source_uri": URI, "source_repository_commit": PINNED_COMMIT,
        "license": entry["license"], "source_checksum_sha256": source_sha,
        "source_bytes": len(raw), "source_file": str(SOURCE.relative_to(ROOT)),
        "openiti_clength": 3298678, "openiti_length_words": 785826,
        "chunk_count": len(chunks), "term_count": len(postings),
        "page_marker_count": sum(len(c["page_markers"]) for c in chunks),
        "compressed_bytes": {"chunks": chunk_size, "search": search_size},
        "note": "Offsets point to exact UTF-8 source bytes. Search normalization never changes quoted text."
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "build-manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    catalog = json.loads(CATALOG.read_text(encoding="utf-8")) if CATALOG.exists() else {"schema_version":1,"project":"Al-Mu'rib Digital","index_type":"derived-offline-search-and-reader-index","books":[]}
    books = [b for b in catalog.get("books",[]) if b.get("book_id") != BOOK_ID]
    books.append({
        "book_id": BOOK_ID, "slug": "al-kashshaf",
        "title_ar": entry["title_ar"], "title_id": entry["title_id"], "author": entry["author"],
        "author_death_hijri": entry.get("author_death_hijri"),
        "source_name": entry["source_name"], "source_uri": URI,
        "source_url": entry["raw_text_url"], "license": entry["license"],
        "license_url": entry["license_url"], "source_checksum_sha256": source_sha,
        "source_bytes": len(raw), "chunk_count": len(chunks),
        "chunks_url": "al-kashshaf/chunks.json.gz",
        "search_index_url": "al-kashshaf/search-index.json.gz",
        "source_file": str(SOURCE.relative_to(ROOT)),
        "verification_status": "verified_open", "search_ready": True, "reader_ready": True,
        "commercial_use_allowed": False,
        "attribution": "OpenITI, version URI "+URI+"; CC BY-NC-SA 4.0. Non-commercial use; attribution and share-alike required."
    })
    catalog["books"] = books
    CATALOG.parent.mkdir(parents=True, exist_ok=True)
    CATALOG.write_text(json.dumps(catalog, ensure_ascii=False, indent=2)+"\n", encoding="utf-8")
    print(f"BUILT {BOOK_ID}: {len(chunks)} chunks, {len(postings)} terms; source {len(raw)} bytes")

if __name__ == "__main__":
    main()
