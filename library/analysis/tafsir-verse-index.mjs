import fs from "node:fs";
import path from "node:path";

const PARTS = Array.from({ length: 18 }, (_, i) => `part-${String(i + 1).padStart(2, "0")}.mARkdown`);
const SOURCE_ID = "0774IbnKathir.TafsirQuran.JK000161-ara2";

// These are explicit OpenITI heading forms observed in the imported source.
// No Quran-fragment matching or inferred ayah numbering is performed.
const ANCHOR_PATTERNS = [
  /^\s*#\s*>\s*الآيات(?:\s+ms\d+)?\s*\(\s*(?<surah>[^()]+?)\s+(?<start>\d+)(?:\s*:\s*(?<end>\d+))?(?:\s+ms\d+)?\s*\)\s*<?\s*$/,
  /^\s*#\s*\|\s*(?<surah>[^()|]+?)\s*:\s*\(\s*(?<start>\d+)(?:\s+ms\d+)?(?:\s*-\s*(?<end>\d+))?(?:\s+ms\d+)?\s*\).*$/
]

export function parseTafsirAnchors(text, part) {
  const entries = [];
  const unresolved = [];
  let offset = 0;
  let lineNumber = 0;
  let currentPage = null;
  for (const line of text.split("\n")) {
    lineNumber++;
    const page = line.match(/PageV(\d+)P(\d+)/);
    if (page) currentPage = `PageV${page[1]}P${page[2]}`;
    const looksLikeAnchor = /#\s*>\s*الآيات|#\s*\|/.test(line);
    let match = null;
    for (const pattern of ANCHOR_PATTERNS) {
      match = line.match(pattern);
      if (match) break;
    }
    if (match) {
      const start = Number(match.groups.start);
      const end = Number(match.groups.end ?? match.groups.start);
      const surah = match.groups.surah.replace(/\bms\d+\b/gu, " ").trim().replace(/\s+/g, " ");
      if (start > 0 && end >= start && surah) {
        entries.push({
          sourceId: SOURCE_ID, part, line: lineNumber, offsetCodeUnits: offset,
          pageMarker: currentPage, surahLabel: surah,
          ayahStart: start, ayahEnd: end,
          anchorType: /^\\s*#\\s*>\\s*الآيات/u.test(line) ? "explicit-ayat-heading" : "explicit-surah-range-heading",
          verification: "explicit-source-heading"
        });
      } else {
        unresolved.push({ part, line: lineNumber, offsetCodeUnits: offset, text: line, reason: "invalid-range-or-surah" });
      }
    } else if (looksLikeAnchor) {
      unresolved.push({ part, line: lineNumber, offsetCodeUnits: offset, text: line, reason: "unrecognized-anchor-format" });
    }
    offset += line.length + 1;
  }
  return { entries, unresolved };
}

export function buildTafsirIndex(folder) {
  const entries = [];
  const unresolved = [];
  const parts = [];
  for (const name of PARTS) {
    const file = path.join(folder, name);
    if (!fs.existsSync(file)) throw new Error("Bagian tafsir hilang: " + name);
    const content = fs.readFileSync(file, "utf8");
    const parsed = parseTafsirAnchors(content, name);
    entries.push(...parsed.entries);
    unresolved.push(...parsed.unresolved);
    parts.push({ name, characters: content.length, anchors: parsed.entries.length, unresolved: parsed.unresolved.length });
  }
  return {
    schemaVersion: 1,
    source: { id: SOURCE_ID, work: "تفسير القرآن العظيم", author: "ابن كثير", locatorPolicy: "Only explicit source headings; no verse inference from quoted fragments." },
    generatedAt: new Date().toISOString(),
    locatorUnit: "UTF-16 code-unit offset from beginning of each part",
    coverage: { parts: parts.length, indexedAnchors: entries.length, unresolvedAnchorCandidates: unresolved.length },
    parts, entries, unresolved
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const root = process.cwd();
  const index = buildTafsirIndex(path.join(root, "library/tafsir/ibn-kathir"));
  const output = path.join(root, "library/index/tafsir/ibn-kathir/verse-index.json");
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(index));
  console.log(JSON.stringify({ ...index.coverage, output, unresolvedExamples: index.unresolved.slice(0, 10) }, null, 2));
}
