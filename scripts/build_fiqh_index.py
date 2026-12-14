#!/usr/bin/env python3
"""Build reproducible, rights-aware search and reader indexes from verified OpenITI fiqh sources."""
from __future__ import annotations
import gzip, hashlib, json, re, unicodedata
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
LIB = ROOT / "library"
REGISTRY = LIB / "sources.json"
OUT = LIB / "index" / "fiqh"
# Four-madhhab corpus: Hanafi (Al-Mabsut), Shafi'i (Al-Umm), Hanbali (Al-Mughni), and Maliki (Al-Mudawwanah).
# Preserve madhhab labels from each verified source manifest in the generated catalog.
TARGETS = {
    "fiqh-hanafi-al-mabsut": "al-mabsut",
    "fiqh-shafii-al-umm": "al-umm",
    "fiqh-hanbali-al-mughni": "al-mughni",
    "fiqh-maliki-al-mudawwana": "al-mudawwana",
}
CHUNK_TARGET_BYTES = 6000
PAGE_RE = re.compile(r"PageV\d+P\d+")
TOKEN_RE = re.compile(r"[\w\u0600-\u06FF]+", re.UNICODE)
CONTROL_RE = re.compile(r"@(?:QB|QE)@")
DIACRITICS = {chr(cp) for cp in range(0x0600, 0x0700) if unicodedata.category(chr(cp)) in {"Mn", "Me"}}
ALEF_MAP = str.maketrans({"أ":"ا", "إ":"ا", "آ":"ا", "ٱ":"ا", "ى":"ي"})

def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()

def normalize_arabic(value: str) -> str:
    value = unicodedata.normalize("NFC", value).translate(ALEF_MAP)
    value = "".join(ch for ch in value if ch not in DIACRITICS and ch != "ـ").lower()
    value = "".join(ch if (ch.isalnum() or "\u0600" <= ch <= "\u06ff") else " " for ch in value)
    return " ".join(value.split())

def dump_gzip(path: Path, payload: object) -> int:
    raw = (json.dumps(payload, ensure_ascii=False, separators=(",", ":")) + "\n").encode("utf-8")
    packed = gzip.compress(raw, compresslevel=9, mtime=0)
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_bytes(packed)
    return len(packed)

def load_book(book_id: str, entry: dict) -> tuple[dict, list[tuple[dict, bytes]]]:
    if entry.get("verification_status") not in {"verified_open", "public_domain_reviewed"}:
        raise ValueError(f"{book_id}: source rights status is not approved")
    if entry.get("redistribution_allowed") is not True or entry.get("commercial_use_allowed") is not False:
        raise ValueError(f"{book_id}: redistribution/non-commercial rights checks failed")
    if entry.get("text_imported") is not True:
        raise ValueError(f"{book_id}: text_imported is not true")
    folder = LIB / "fiqh" / TARGETS[book_id]
    manifest = json.loads((folder / "manifest.json").read_text(encoding="utf-8"))
    if manifest.get("book_id") != book_id or manifest.get("reconstruction_verified") is not True:
        raise ValueError(f"{book_id}: manifest identity or reconstruction flag failed")
    parts, combined = [], bytearray()
    for part in manifest["parts"]:
        raw = (ROOT / part["path"]).read_bytes()
        if len(raw) != part["bytes"] or sha256(raw) != part["sha256"]:
            raise ValueError(f"{book_id}: part integrity failed: {part['path']}")
        parts.append((part, raw))
        combined.extend(raw)
    source = bytes(combined)
    if len(source) != manifest["source_bytes"] or sha256(source) != manifest["text_checksum_sha256"]:
        raise ValueError(f"{book_id}: reconstructed source checksum failed")
    return manifest, parts

def build_chunks(book_id: str, parts: list[tuple[dict, bytes]]) -> tuple[list[dict], dict[str, list[int]]]:
    chunks, postings = [], defaultdict(list)
    heading = None
    header_seen = False
    for part_meta, part_bytes in parts:
        rel_path = part_meta["path"]
        marker = b"#META#Header#End#"
        header_end = part_bytes.find(marker)
        if header_end >= 0:
            body_start = header_end + len(marker)
            newline_pos = part_bytes.find(b"\n", body_start)
            if newline_pos >= 0:
                body_start = newline_pos + 1
            header_seen = True
        elif header_seen:
            # Later source parts are byte-continuations and intentionally have no repeated header.
            body_start = 0
        else:
            raise ValueError(f"{book_id}: first part is missing OpenITI metadata header terminator in {rel_path}")
        lines = part_bytes[body_start:].splitlines(keepends=True)
        current, current_start, cursor = bytearray(), body_start, body_start

        def flush(end_offset: int) -> None:
            nonlocal current, current_start
            if not current:
                return
            raw_text = bytes(current)
            text = raw_text.decode("utf-8")
            visible = CONTROL_RE.sub("", text).replace("~~", " ")
            visible = re.sub(r"(?m)^#+\s*", "", visible)
            visible = " ".join(visible.split())
            chunk_no = len(chunks)
            chunks.append({
                "chunk_no": chunk_no,
                "part": part_meta["part"],
                "source_file": rel_path,
                "start_byte": current_start,
                "end_byte": end_offset,
                "text_sha256": sha256(raw_text),
                "heading": heading,
                "page_markers": list(dict.fromkeys(PAGE_RE.findall(text))),
                "preview": visible[:280],
            })
            normalized = normalize_arabic(text)
            for token in set(TOKEN_RE.findall(normalized)):
                if len(token) >= 2:
                    postings[token].append(chunk_no)
            current = bytearray()

        for line in lines:
            line_text = line.decode("utf-8", errors="strict").strip()
            if line_text.startswith("# |") or line_text.startswith("# +") or line_text.startswith("# -"):
                heading = " ".join(re.sub(r"^#\s*", "", line_text).split())[:300]
            if not current:
                current_start = cursor
            current.extend(line)
            cursor += len(line)
            if len(current) >= CHUNK_TARGET_BYTES:
                flush(cursor)
        flush(cursor)
    return chunks, dict(postings)

def main() -> None:
    registry = json.loads(REGISTRY.read_text(encoding="utf-8"))
    entries = {item["id"]: item for item in registry["sources"]}
    catalog_books = []
    for book_id, slug in TARGETS.items():
        if book_id not in entries:
            raise ValueError(f"Missing registry entry: {book_id}")
        manifest, parts = load_book(book_id, entries[book_id])
        chunks, postings = build_chunks(book_id, parts)
        folder = OUT / slug
        chunk_bytes = dump_gzip(folder / "chunks.json.gz", {
            "schema_version": 1, "book_id": book_id,
            "source_checksum_sha256": manifest["text_checksum_sha256"],
            "chunk_count": len(chunks), "chunks": chunks,
        })
        search_bytes = dump_gzip(folder / "search-index.json.gz", {
            "schema_version": 1, "book_id": book_id,
            "source_checksum_sha256": manifest["text_checksum_sha256"],
            "normalization": "NFC; Arabic combining marks and tatwil removed; alef variants unified; alif maqsura mapped to ya",
            "terms": postings,
        })
        catalog_books.append({
            "book_id": book_id, "slug": slug,
            "title_ar": manifest["title_ar"], "title_id": manifest["title_id"],
            "author": manifest["author"], "madhhab": manifest.get("madhhab"),
            "source_name": manifest["source_name"], "source_uri": manifest["source_uri"],
            "source_url": manifest["source_url"], "license": manifest["license"],
            "source_checksum_sha256": manifest["text_checksum_sha256"],
            "source_bytes": manifest["source_bytes"],
            "official_character_count": manifest["official_openiti_char_count"],
            "official_word_count": manifest["official_openiti_token_count"],
            "part_count": len(manifest["parts"]), "chunk_count": len(chunks),
            "chunks_url": f"{slug}/chunks.json.gz",
            "search_index_url": f"{slug}/search-index.json.gz",
            "reader_source_parts": [
                {"part": p["part"], "path": p["path"], "bytes": p["bytes"], "sha256": p["sha256"]}
                for p in manifest["parts"]
            ],
            "compressed_bytes": {"chunks": chunk_bytes, "search": search_bytes},
            "search_ready": True, "reader_ready": True,
        })
        print(f"BUILT {book_id}: {len(chunks)} chunks, {len(postings)} terms; chunks={chunk_bytes}B search={search_bytes}B")
    catalog = {
        "schema_version": 1, "project": "Al-Mu'rib Digital",
        "index_type": "derived-offline-search-and-reader-index",
        "generated_from": "verified immutable OpenITI source parts",
        "normalization": "Arabic normalization is for matching only; displayed quotations must come from original source bytes.",
        "books": catalog_books,
        "notice": "Search results are navigational references, not fatwa or scholarly grading. Verify quotations against the cited edition.",
    }
    OUT.mkdir(parents=True, exist_ok=True)
    (OUT / "catalog.json").write_text(json.dumps(catalog, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"CATALOG {OUT / 'catalog.json'}")

if __name__ == "__main__":
    main()
