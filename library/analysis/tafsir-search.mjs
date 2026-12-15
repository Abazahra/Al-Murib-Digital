import fs from "node:fs";
import path from "node:path";

function normalizeSurahLabel(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ؤ/gu, "و")
    .replace(/ئ/gu, "ي")
    // The source's first heading inflects this surah name as المنافقين;
    // its paired Quran-text marker supplies the canonical label المنافقون.
    .replace(/المنافقين/gu, "المنافقون")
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
  const rawMatches = index.entries.filter(entry =>
    normalizeSurahLabel(entry.surahLabel) === wanted &&
    ayah >= entry.ayahStart && ayah <= entry.ayahEnd
  );
  // OpenITI can record one locus twice: an الآيات heading and its # | verse marker.
  const byLocus = new Map();
  for (const entry of rawMatches) {
    const key = [entry.part, normalizeSurahLabel(entry.surahLabel), entry.ayahStart, entry.ayahEnd].join("|");
    const current = byLocus.get(key);
    const rank = item => item.anchorType === "explicit-ayat-heading" ? 0 : 1;
    if (!current || rank(entry) < rank(current)) byLocus.set(key, entry);
  }
  const matches = [...byLocus.values()].sort((a, b) =>
    a.part.localeCompare(b.part) || a.offsetCodeUnits - b.offsetCodeUnits
  );
  return {
    status: matches.length === 0 ? "not-indexed" : matches.length === 1 ? "found" : "multiple-matches",
    query: { surah, ayah },
    matches,
    duplicateSourceMarkersCollapsed: rawMatches.length - matches.length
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
  const sameLocus = item =>
    normalizeSurahLabel(item.surahLabel) === normalizeSurahLabel(match.surahLabel) &&
    item.ayahStart === match.ayahStart && item.ayahEnd === match.ayahEnd;
  const next = index.entries
    .filter(item => item.part === match.part && item.offsetCodeUnits > match.offsetCodeUnits && !sameLocus(item))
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


function normalizeArabicPhrase(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ة/gu, "ه")
    .replace(/\s+/gu, " ")
    .trim();
}

function normalizeWithSourceOffsets(source) {
  let normalized = "";
  const sourceOffsets = [];
  let offset = 0;
  for (const character of source) {
    let piece = /\s/u.test(character) ? " " : normalizeArabicPhrase(character);
    if (piece === " " && normalized.endsWith(" ")) {
      offset += character.length;
      continue;
    }
    for (let i = 0; i < piece.length; i++) {
      normalized += piece[i];
      sourceOffsets.push(offset);
    }
    offset += character.length;
  }
  const leadingTrim = normalized.length - normalized.trimStart().length;
  const trimmed = normalized.trim();
  return {
    normalized: trimmed,
    sourceOffsets: sourceOffsets.slice(leadingTrim, leadingTrim + trimmed.length)
  };
}

/**
 * Searches exact Arabic phrases across the 18 source parts after conservative
 * harakat/tatweel/alif/ta-marbuta normalization. Returned offsets always point
 * into the original UTF-16 source text, not the normalized comparison string.
 */
export function searchTafsirPhrase(sourceFolder, query, {
  maxResults = 20,
  contextCharacters = 180
} = {}) {
  const normalizedQuery = normalizeArabicPhrase(query);
  if (normalizedQuery.length < 2) throw new TypeError("Frasa pencarian minimal dua karakter.");
  if (!Number.isInteger(maxResults) || maxResults < 1 || maxResults > 100) {
    throw new TypeError("maxResults harus berupa bilangan 1 sampai 100.");
  }
  if (!Number.isInteger(contextCharacters) || contextCharacters < 20 || contextCharacters > 2000) {
    throw new TypeError("contextCharacters harus 20 sampai 2000.");
  }

  const results = [];
  for (let partNumber = 1; partNumber <= 18 && results.length < maxResults; partNumber++) {
    const part = `part-${String(partNumber).padStart(2, "0")}.mARkdown`;
    const file = path.join(sourceFolder, part);
    if (!fs.existsSync(file)) continue;
    const source = fs.readFileSync(file, "utf8");
    const { normalized, sourceOffsets } = normalizeWithSourceOffsets(source);
    let cursor = 0;
    while (results.length < maxResults) {
      const foundAt = normalized.indexOf(normalizedQuery, cursor);
      if (foundAt < 0) break;
      const sourceOffset = sourceOffsets[foundAt];
      const line = source.slice(0, sourceOffset).split("\n").length;
      const pageMatches = [...source.slice(0, sourceOffset).matchAll(/PageV\d+P\d+/gu)];
      const pageMarker = pageMatches.length ? pageMatches.at(-1)[0] : null;
      const start = Math.max(0, sourceOffset - contextCharacters);
      const end = Math.min(source.length, sourceOffset + contextCharacters);
      results.push({
        sourceId: "0774IbnKathir.TafsirQuran.JK000161-ara2",
        sourcePart: part,
        sourceLocator: { line, offsetCodeUnits: sourceOffset, pageMarker },
        matchType: "normalized-phrase-match",
        excerpt: source.slice(start, end),
        matchedText: source.slice(sourceOffset, sourceOffsets[Math.min(foundAt + normalizedQuery.length - 1, sourceOffsets.length - 1)] + 1)
      });
      cursor = foundAt + Math.max(1, normalizedQuery.length);
    }
  }
  return {
    query,
    normalizedQuery,
    resultCount: results.length,
    truncated: results.length === maxResults,
    results,
    verification: "text-search-hit; context-and-scholarly-quotation-check-required"
  };
}
