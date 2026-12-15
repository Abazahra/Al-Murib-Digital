import fs from "node:fs";
import path from "node:path";

// Index only explicit verse-range headings; source page references are unavailable.
// Keep this source parser independent from other tafsir collections.
const SOURCE_ID = "0671AbuCabdAllahQurtubi.JamicLiAhkamQuran.Tafsir01005-ara1";
const PART_PATTERN = /^part-(\d{2})\.mARkdown$/u;
const HEADING_PATTERN = /^### \|\| \[(?<surah>\d+)\.(?<start>\d+)(?:-(?<end>\d+))?\](?:\s+ms\d+)?$/u;

export function parseQurtubiPart(text, part) {
  const entries = [];
  const unresolved = [];
  let offset = 0;
  let line = 0;
  for (const row of text.split("\n")) {
    line++;
    if (row.startsWith("### ||")) {
      const match = row.match(HEADING_PATTERN);
      if (!match) {
        unresolved.push({ part, line, offsetCodeUnits: offset, text: row, reason: "unrecognized-verse-heading" });
      } else {
        const surahNumber = Number(match.groups.surah);
        const ayahStart = Number(match.groups.start);
        const ayahEnd = Number(match.groups.end ?? match.groups.start);
        if (surahNumber < 1 || surahNumber > 114 || ayahStart < 1 || ayahEnd < ayahStart) {
          unresolved.push({ part, line, offsetCodeUnits: offset, text: row, reason: "invalid-verse-range" });
        } else {
          entries.push({
            sourceId: SOURCE_ID, part, line, offsetCodeUnits: offset,
            surahNumber, ayahStart, ayahEnd,
            anchorType: "explicit-openiti-verse-range-heading",
            verification: "explicit-source-heading-no-page-marker"
          });
        }
      }
    }
    offset += row.length + 1;
  }
  return { entries, unresolved };
}

export function buildQurtubiIndex(folder) {
  const names = fs.readdirSync(folder).filter(name => PART_PATTERN.test(name)).sort();
  if (!names.length) throw new Error("No Qurtubi source parts found.");
  const entries = [], unresolved = [], parts = [];
  for (const name of names) {
    const content = fs.readFileSync(path.join(folder, name), "utf8");
    const parsed = parseQurtubiPart(content, name);
    entries.push(...parsed.entries);
    unresolved.push(...parsed.unresolved);
    parts.push({ name, characters: content.length, bytes: Buffer.byteLength(content), anchors: parsed.entries.length, unresolved: parsed.unresolved.length });
  }
  const seen = new Set();
  for (const entry of entries) {
    const key = [entry.surahNumber, entry.ayahStart, entry.ayahEnd].join(":");
    if (seen.has(key)) entry.duplicateLocus = true;
    seen.add(key);
  }
  return {
    schemaVersion: 1,
    source: {
      id: SOURCE_ID,
      work: "الجامع لأحكام القرآن",
      author: "أبو عبد الله القرطبي",
      provider: "OpenITI",
      providerRepository: "OpenITI/0675AH",
      providerBlobSha: "2fc40b6ff316ff5fb02d8884e3275b2e5920e29a",
      edition: "Not identified by the source metadata",
      locatorPolicy: "Only explicit OpenITI verse-range headings; no inferred page numbers."
    },
    generatedAt: new Date().toISOString(),
    locatorUnit: "UTF-16 code-unit offset from beginning of each part",
    coverage: {
      parts: parts.length, indexedAnchors: entries.length,
      unresolvedAnchorCandidates: unresolved.length,
      pageMarkers: 0,
      sourceStatus: "INCOMPLETE_VERSION; source metadata states commentary-only scrape; edition and pagination unspecified."
    },
    parts, entries, unresolved
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === path.resolve(new URL(import.meta.url).pathname)) {
  const root = process.cwd();
  const folder = path.join(root, "library/tafsir/al-qurtubi");
  const index = buildQurtubiIndex(folder);
  const output = path.join(root, "library/index/tafsir/al-qurtubi/verse-index.json");
  fs.mkdirSync(path.dirname(output), { recursive: true });
  fs.writeFileSync(output, JSON.stringify(index));
  console.log(JSON.stringify({
    ...index.coverage,
    output,
    unresolvedExamples: index.unresolved.slice(0, 20),
    firstEntries: index.entries.slice(0, 10),
    lastEntries: index.entries.slice(-10)
  }, null, 2));
}
