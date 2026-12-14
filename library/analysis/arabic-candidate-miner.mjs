import { normalizeArabicToken, lookupArabicToken } from "./arabic-lexicon.mjs";

const ARABIC_SURFACE = /[\u0621-\u064A\u064B-\u065F\u0670\u0640\u066E-\u06D3]+/gu;

/**
 * Counts corpus surface forms that are not yet in the curated lexicon.
 * Counts are discovery signals only; no lemma, root, or morphology is inferred.
 */
export function collectUnknownArabicForms(texts, lexiconIndex, { limit = 100 } = {}) {
  if (!Array.isArray(texts)) throw new TypeError("Sumber teks harus berupa array.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) throw new TypeError("limit harus 1 sampai 1000.");
  const counts = new Map();
  for (const text of texts) {
    if (typeof text !== "string") throw new TypeError("Setiap sumber teks harus berupa string.");
    for (const surface of text.match(ARABIC_SURFACE) ?? []) {
      const normalized = normalizeArabicToken(surface);
      if (!normalized || lookupArabicToken(normalized, lexiconIndex).status !== "unknown") continue;
      const current = counts.get(normalized) ?? { form: normalized, occurrences: 0, vocalizedExamples: new Set() };
      current.occurrences++;
      if (current.vocalizedExamples.size < 3) current.vocalizedExamples.add(surface);
      counts.set(normalized, current);
    }
  }
  return [...counts.values()]
    .map(item => ({ form: item.form, occurrences: item.occurrences, examples: [...item.vocalizedExamples] }))
    .sort((a, b) => b.occurrences - a.occurrences || a.form.localeCompare(b.form, "ar"))
    .slice(0, limit);
}
