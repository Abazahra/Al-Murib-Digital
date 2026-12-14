/**
 * Conservative Arabic token and lexical lookup layer.
 * It never guesses a root from a surface string: only curated entries can match.
 */
const DIACRITICS = /[\u064B-\u065F\u0670\u0640]/gu;
const EDGE_PUNCTUATION = /^[،؛؟.!,:;()[\]{}«»"'“”‘’]+|[،؛؟.!,:;()[\]{}«»"'“”‘’]+$/gu;

export function normalizeArabicToken(value) {
  if (typeof value !== "string") return "";
  return value.normalize("NFC").replace(DIACRITICS, "").replace(EDGE_PUNCTUATION, "").trim();
}

export function tokenizeArabic(text) {
  if (typeof text !== "string") return [];
  return text.trim().split(/\s+/u).filter(Boolean).map((surface, index) => ({
    index,
    surface,
    normalized: normalizeArabicToken(surface)
  })).filter(token => token.normalized.length > 0);
}

export function buildLexiconIndex(entries) {
  if (!Array.isArray(entries)) throw new TypeError("Entri leksikon harus berupa array.");
  const index = new Map();
  for (const entry of entries) {
    if (!entry || typeof entry.id !== "string" || !Array.isArray(entry.root) ||
        typeof entry.lemma !== "string" || !Array.isArray(entry.surfaceForms)) {
      throw new TypeError("Entri leksikon tidak memenuhi skema minimum.");
    }
    const forms = new Set([entry.lemma, ...entry.surfaceForms].map(normalizeArabicToken).filter(Boolean));
    for (const form of forms) {
      const candidates = index.get(form) ?? [];
      if (!candidates.some(candidate => candidate.id === entry.id)) candidates.push(entry);
      index.set(form, candidates);
    }
  }
  return index;
}

export function lookupArabicToken(token, index) {
  const normalized = normalizeArabicToken(token);
  if (!normalized) return { status: "empty", normalized, candidates: [] };
  const candidates = index instanceof Map ? (index.get(normalized) ?? []) : [];
  if (candidates.length === 0) return { status: "unknown", normalized, candidates: [] };
  if (candidates.length > 1) return { status: "ambiguous", normalized, candidates };
  return {
    status: "matched",
    normalized,
    candidates: [{
      id: candidates[0].id,
      lemma: candidates[0].lemma,
      root: candidates[0].root,
      rootClass: candidates[0].rootClass,
      evidence: candidates[0].evidence
    }]
  };
}
