#!/usr/bin/env python3
"""Reference phrase reader; no UI or source modifications."""
import argparse
import hashlib
import json
import re
from bisect import bisect_right
from pathlib import Path
from build_kashshaf_index import normalize_arabic, PAGE_RE

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT / "library/tafsir/al-kashshaf/source.mARkdown"
MANIFEST = ROOT / "library/index/tafsir/al-kashshaf/build-manifest.json"
MARKUP = re.compile(r"PageV\d+P\d+|(?m:^[ \t]*(?:#+[ \t]*|~~[ \t]*))")
WORDS = re.compile(r"\S+")

def tokens(text):
    cleaned = MARKUP.sub(lambda m: " " * len(m.group()), text)
    for m in WORDS.finditer(cleaned):
        for token in normalize_arabic(m.group()).split():
            yield token, m.start(), m.end()

def search(text, query, limit=20):
    wanted = normalize_arabic(query).split()
    if not wanted or limit <= 0:
        return []
    pages = list(PAGE_RE.finditer(text))
    ends = [p.end() for p in pages]
    from collections import deque
    window = deque(maxlen=len(wanted))
    results = []
    for item in tokens(text):
        window.append(item)
        if len(window) != len(wanted) or [x[0] for x in window] != wanted:
            continue
        start, end = window[0][1], window[-1][2]
        p = bisect_right(ends, start)
        results.append({
            "quote_raw": text[start:end],
            "context_raw": text[max(0,start-180):end+180],
            "start_char": start, "end_char": end,
            "previous_source_page_marker": pages[p-1].group() if p else None,
            "next_source_page_marker": pages[p].group() if p < len(pages) else None,
            "page_status": "source markers only; printed edition not verified"
        })
        if len(results) >= limit:
            break
    return results

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("query")
    parser.add_argument("--limit", type=int, default=20)
    args = parser.parse_args()
    raw = SOURCE.read_bytes()
    manifest = json.loads(MANIFEST.read_text(encoding="utf-8"))
    digest = hashlib.sha256(raw).hexdigest()
    if digest != manifest["source_checksum_sha256"]:
        raise ValueError("Source checksum mismatch")
    text = raw.decode("utf-8")
    marker = "#META#Header#End#"
    start = text.index(marker) + len(marker)
    results = search(text[start:], args.query, args.limit)
    for result in results:
        for key in ("start_char", "end_char"):
            result[key] += start
        result["start_byte"] = len(text[:result["start_char"]].encode("utf-8"))
        result["end_byte"] = len(text[:result["end_char"]].encode("utf-8"))
    print(json.dumps({"source_uri": manifest["source_uri"], "sha256": digest,
                      "results": results}, ensure_ascii=False, indent=2))

if __name__ == "__main__":
    main()
