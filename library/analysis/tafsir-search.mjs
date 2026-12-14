import fs from "node:fs";
import path from "node:path";

function normalizeSurahLabel(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    // OpenITI headings may spell tāʾ marbūṭa as hāʾ in surah labels.
    .replace(/ة/gu, "ه")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Finds only indexed, explicit surah/ayah ranges.
 * Surah labels are compared conservatively after diacritic/alif normalization;
 * no transliteration or fuzzy name matching is attempted.
 */
export function findTafsirAyah(index, { surah, ayah }) {
  if (!index || index.schemaVersion !== 1 || !Array.isArray(index.entries)) {
    throw new TypeError("Indeks tafsir tidak valid atau tidak didukung.");
  }
  if (!String(surah ?? "").trim() || !Number.isInteger(ayah) || ayah < 1) {
    throw new TypeError("Nama surah dan nomor ayat yang valid wajib diisi.");
  }
  const wanted = normalizeSurahLabel(surah);
  const matches = index.entries.filter(entry =>
    normalizeSurahLabel(entry.surahLabel) === wanted &&
    ayah >= entry.ayahStart && ayah <= entry.ayahEnd
  );
  return {
    status: matches.length === 0 ? "not-indexed" : matches.length === 1 ? "found" : "multiple-matches",
    query: { surah, ayah },
    matches
  };
}

/**
 * Reads the indexed source passage from one heading up to the next indexed
 * heading in the same part. Offsets are UTF-16 code units, matching JS slice().
 */
export function readTafsirPassage(index, match, sourceFolder, { maxCharacters = 12000 } = {}) {
  if (!index?.entries?.includes(match)) throw new Error("Entri tidak berasal dari indeks ini.");
  if (!Number.isInteger(maxCharacters) || maxCharacters < 1) throw new TypeError("Batas karakter tidak valid.");
  const file = path.join(sourceFolder, match.part);
  const source = fs.readFileSync(file, "utf8");
  const next = index.entries
    .filter(item => item.part === match.part && item.offsetCodeUnits > match.offsetCodeUnits)
    .sort((a, b) => a.offsetCodeUnits - b.offsetCodeUnits)[0];
  const end = next ? next.offsetCodeUnits : source.length;
  const excerpt = source.slice(match.offsetCodeUnits, Math.min(end, match.offsetCodeUnits + maxCharacters));
  return {
    sourceId: match.sourceId,
    sourcePart: match.part,
    sourceLocator: { line: match.line, offsetCodeUnits: match.offsetCodeUnits, pageMarker: match.pageMarker },
    surahLabel: match.surahLabel,
    ayahRange: { start: match.ayahStart, end: match.ayahEnd },
    excerpt,
    truncated: match.offsetCodeUnits + maxCharacters < end,
    verification: "transcribed-source-location; scholarly-quotation-check-pending"
  };
}
