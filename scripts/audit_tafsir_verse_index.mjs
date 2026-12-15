import fs from "node:fs";
import path from "node:path";

function normalizeSurah(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/ms\d+/gu, "")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ؤ/gu, "و")
    .replace(/ئ/gu, "ي")
    .replace(/المنافقين/gu, "المنافقون")
    .replace(/ة/gu, "ه")
    .replace(/\s+/gu, " ")
    .trim();
}

const file = path.join(process.cwd(), "library/index/tafsir/ibn-kathir/verse-index.json");
const index = JSON.parse(fs.readFileSync(file, "utf8"));
if (index.schemaVersion !== 1 || !Array.isArray(index.entries) || !Array.isArray(index.parts)) {
  throw new Error("Struktur indeks tafsir tidak valid.");
}
if (index.parts.length !== 18) throw new Error("Indeks tidak mencakup 18 bagian sumber.");
if (index.unresolved?.length) throw new Error("Masih ada kandidat heading yang belum dikenali.");

const groups = new Map();
const labels = new Set();
let missingPageMarkers = 0;
for (const entry of index.entries) {
  if (!entry.part || !Number.isInteger(entry.line) || !Number.isInteger(entry.offsetCodeUnits)) {
    throw new Error("Locator sumber tidak lengkap.");
  }
  if (!entry.surahLabel || /ms\d+/u.test(entry.surahLabel)) {
    throw new Error("Label surah kosong atau masih tercampur locator manuskrip: " + entry.surahLabel);
  }
  if (!Number.isInteger(entry.ayahStart) || !Number.isInteger(entry.ayahEnd) ||
      entry.ayahStart < 1 || entry.ayahEnd < entry.ayahStart) {
    throw new Error("Rentang ayat tidak valid pada " + entry.part + ":" + entry.line);
  }
  if (!entry.pageMarker) missingPageMarkers++;
  const label = normalizeSurah(entry.surahLabel);
  labels.add(label);
  const key = [entry.part, label, entry.ayahStart, entry.ayahEnd].join("|");
  const list = groups.get(key) ?? [];
  list.push(entry);
  groups.set(key, list);
}
let pairedMarkers = 0;
let repeatedSameType = 0;
let standaloneAnchors = 0;
for (const [key, entries] of groups) {
  if (entries.length === 1) {
    standaloneAnchors++;
    continue;
  }
  if (entries.length !== 2) throw new Error("Lebih dari dua penanda untuk satu rentang: " + key);
  if (Math.abs(entries[0].line - entries[1].line) > 3) {
    throw new Error("Penanda ganda berjauhan, perlu audit manual: " + key);
  }
  pairedMarkers++;
  if (entries[0].anchorType === entries[1].anchorType) repeatedSameType++;
}
if (labels.size !== 114) throw new Error("Label surah ternormalisasi bukan 114: " + labels.size);

const report = {
  sourceId: index.source?.id,
  sourceParts: index.parts.length,
  rawExplicitAnchors: index.entries.length,
  distinctNormalizedSurahLabels: labels.size,
  uniqueSourceLoci: groups.size,
  pairedSourceMarkers: pairedMarkers,
  repeatedSameTypePairs: repeatedSameType,
  standaloneAnchors,
  missingPageMarkers,
  unresolvedAnchors: index.unresolved?.length ?? 0,
  semanticCoverageStatus: "not-established; heading structure is not proof of complete or correct ayah mapping"
};
console.log("TAFSIR INDEX STRUCTURAL AUDIT (not semantic verse verification)");
console.log(JSON.stringify(report, null, 2));
