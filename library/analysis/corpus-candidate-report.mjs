import { normalizeArabicToken, lookupArabicToken } from "./arabic-lexicon.mjs";

const ARABIC_SURFACE = /[\\u0621-\\u064A\\u064B-\\u065F\\u0670\\u0640\\u066E-\\u06D3]+/gu;

/**
 * Build a corpus-grounded review queue for unknown Arabic forms.
 * This reports observed forms and their source contexts only; it never assigns
 * lemmas, roots, parts of speech, or morphology.
 *
 * sourceRecords: [{ sourceId: non-empty string, text: string }]
 */
export function buildCorpusCandidateReport(sourceRecords, lexiconIndex, {
  limit = 100,
  contextRadius = 55,
  examplesPerSource = 2
} = {}) {
  if (!Array.isArray(sourceRecords)) throw new TypeError("Sumber korpus harus berupa array.");
  if (!Number.isInteger(limit) || limit < 1 || limit > 1000) throw new TypeError("limit harus 1 sampai 1000.");
  if (!Number.isInteger(contextRadius) || contextRadius < 10 || contextRadius > 200) throw new TypeError("contextRadius harus 10 sampai 200.");
  if (!Number.isInteger(examplesPerSource) || examplesPerSource < 1 || examplesPerSource > 5) throw new TypeError("examplesPerSource harus 1 sampai 5.");

  const candidates = new Map();
  for (const record of sourceRecords) {
    if (!record || typeof record.sourceId !== "string" || !record.sourceId.trim() || typeof record.text !== "string") {
      throw new TypeError("Setiap sumber harus memiliki sourceId dan text.");
    }
    ARABIC_SURFACE.lastIndex = 0;
    for (const match of record.text.matchAll(ARABIC_SURFACE)) {
      const surface = match[0];
      const form = normalizeArabicToken(surface);
      if (!form || lookupArabicToken(form, lexiconIndex).status !== "unknown") continue;

      let candidate = candidates.get(form);
      if (!candidate) {
        candidate = { form, occurrences: 0, sources: new Map() };
        candidates.set(form, candidate);
      }
      candidate.occurrences++;
      let source = candidate.sources.get(record.sourceId);
      if (!source) {
        source = { sourceId: record.sourceId, occurrences: 0, examples: [] };
        candidate.sources.set(record.sourceId, source);
      }
      source.occurrences++;
      if (source.examples.length < examplesPerSource) {
        const start = Math.max(0, match.index - contextRadius);
        const end = Math.min(record.text.length, match.index + surface.length + contextRadius);
        source.examples.push({
          surface,
          context: record.text.slice(start, end).replace(/\\s+/gu, " ").trim()
        });
      }
    }
  }

  return [...candidates.values()]
    .map(candidate => ({
      form: candidate.form,
      occurrences: candidate.occurrences,
      sources: [...candidate.sources.values()].sort((a, b) => a.sourceId.localeCompare(b.sourceId))
    }))
    .sort((a, b) => b.occurrences - a.occurrences || a.form.localeCompare(b.form, "ar"))
    .slice(0, limit);
}
