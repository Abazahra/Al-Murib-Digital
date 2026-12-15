import fs from "node:fs";
import path from "node:path";

function normalizeSurah(value) {
  let label = String(value ?? "")
    .normalize("NFC")
    .replace(/ms\d+/gu, "")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ؤ/gu, "و")
    .replace(/ئ/gu, "ي")
    .replace(/ة/gu, "ه")
    .replace(/\s+/gu, " ")
    .trim();
  if (label === "المنافقين") label = "المنافقون";
  return label;
}

const root = process.cwd();
const indexFile = path.join(root, "library/index/tafsir/ibn-kathir/verse-index.json");
const metadataFile = path.join(root, "library/analysis/data/tanzil-surah-metadata-v1.json");
const index = JSON.parse(fs.readFileSync(indexFile, "utf8"));
const metadata = JSON.parse(fs.readFileSync(metadataFile, "utf8"));
if (index.schemaVersion !== 1 || !Array.isArray(index.entries) || !Array.isArray(index.parts)) {
  throw new Error("Struktur indeks tafsir tidak valid.");
}
if (metadata.schemaVersion !== 1 || metadata.surahs?.length !== 114 ||
    metadata.totals?.ayahs !== 6236) {
  throw new Error("Metadata pembanding Tanzil tidak valid.");
}
if (index.parts.length !== 18) throw new Error("Indeks tidak mencakup 18 bagian sumber.");
if (index.unresolved?.length) throw new Error("Masih ada kandidat heading yang belum dikenali.");

const surahByLabel = new Map(metadata.surahs.map(s => [normalizeSurah(s.arabicName), s]));
if (surahByLabel.size !== 114) throw new Error("Nama surah metadata tidak unik setelah normalisasi.");
const groups = new Map();
const sourceCache = new Map();
const labels = new Set();
const locatorMismatches = [];
const unknownLabels = new Map();
const invalidRanges = [];
let missingPageMarkers = 0;
const missingPageExamples = [];
const standaloneExamples = [];
for (const entry of index.entries) {
  if (!entry.part || !Number.isInteger(entry.line) || !Number.isInteger(entry.offsetCodeUnits)) {
    throw new Error("Locator sumber tidak lengkap.");
  }
  if (!sourceCache.has(entry.part)) {
    sourceCache.set(entry.part, fs.readFileSync(path.join(root, "library/tafsir/ibn-kathir", entry.part), "utf8"));
  }
  const sourceText = sourceCache.get(entry.part);
  const actualLine = sourceText.split("\\n")[entry.line - 1];
  const actualOffset = sourceText.split("\\n").slice(0, entry.line - 1).reduce((sum, line) => sum + line.length + 1, 0);
  if (actualOffset !== entry.offsetCodeUnits || !actualLine || !actualLine.startsWith("#")) {
    locatorMismatches.push({ part: entry.part, line: entry.line, indexedOffset: entry.offsetCodeUnits, actualOffset, actualLine });
  }
  if (!entry.surahLabel || /ms\d+/u.test(entry.surahLabel)) {
    throw new Error("Label surah kosong atau masih tercampur locator manuskrip: " + entry.surahLabel);
  }
  if (!Number.isInteger(entry.ayahStart) || !Number.isInteger(entry.ayahEnd) ||
      entry.ayahStart < 1 || entry.ayahEnd < entry.ayahStart) {
    throw new Error("Rentang ayat tidak valid secara numerik pada " + entry.part + ":" + entry.line);
  }
  if (!entry.pageMarker) {
    missingPageMarkers++;
    missingPageExamples.push({ part: entry.part, line: entry.line, surahLabel: entry.surahLabel, ayahStart: entry.ayahStart, ayahEnd: entry.ayahEnd });
  }
  const label = normalizeSurah(entry.surahLabel);
  labels.add(label);
  const surah = surahByLabel.get(label);
  if (!surah) {
    unknownLabels.set(entry.surahLabel, (unknownLabels.get(entry.surahLabel) ?? 0) + 1);
  } else if (entry.ayahEnd > surah.ayahCount) {
    invalidRanges.push({
      part: entry.part, line: entry.line, surahLabel: entry.surahLabel,
      surahNumber: surah.number, ayahStart: entry.ayahStart,
      ayahEnd: entry.ayahEnd, maxAyah: surah.ayahCount
    });
  }
  const key = [entry.part, label, entry.ayahStart, entry.ayahEnd].join("|");
  const list = groups.get(key) ?? [];
  list.push(entry);
  groups.set(key, list);
}
let pairedMarkers = 0;
let repeatedSameType = 0;
const repeatedSameTypeExamples = [];
let standaloneAnchors = 0;
const duplicateGroups = [];
for (const [key, entries] of groups) {
  if (entries.length === 1) {
    standaloneAnchors++;
    standaloneExamples.push({ key, line: entries[0].line, anchorType: entries[0].anchorType });
    continue;
  }
  if (entries.length !== 2) {
    duplicateGroups.push({ key, count: entries.length, lines: entries.map(x => x.line) });
    continue;
  }
  if (Math.abs(entries[0].line - entries[1].line) > 3) {
    duplicateGroups.push({ key, count: entries.length, lines: entries.map(x => x.line), reason: "markers-too-far-apart" });
    continue;
  }
  pairedMarkers++;
  if (entries[0].anchorType === entries[1].anchorType) {
    repeatedSameType++;
    repeatedSameTypeExamples.push({ key, lines: entries.map(x => x.line), anchorType: entries[0].anchorType });
  }
}
const report = {
  sourceId: index.source?.id,
  reference: metadata.source,
  sourceParts: index.parts.length,
  rawExplicitAnchors: index.entries.length,
  distinctNormalizedSurahLabels: labels.size,
  matchedSurahLabels: labels.size - unknownLabels.size,
  unknownSurahLabels: Object.fromEntries(unknownLabels),
  uniqueSourceLoci: groups.size,
  pairedSourceMarkers: pairedMarkers,
  repeatedSameTypePairs: repeatedSameType,
  standaloneAnchors,
  duplicateGroupsNeedingReview: duplicateGroups,
  invalidAyahRanges: invalidRanges,
  locatorMismatches,
  missingPageMarkers,
  missingPageExamples,
  standaloneExamples,
  repeatedSameTypeExamples,
  unresolvedAnchors: index.unresolved?.length ?? 0,
  semanticCoverageStatus: "not-established; bounds checking does not prove every locator points to the correct Quranic passage"
};
console.log("TAFSIR INDEX RANGE AUDIT AGAINST TANZIL SURAH METADATA");
console.log(JSON.stringify(report, null, 2));
if (unknownLabels.size || invalidRanges.length || duplicateGroups.length || locatorMismatches.length) {
  throw new Error("Terdapat label surah, rentang ayat, atau kelompok penanda yang perlu diperiksa.");
}
