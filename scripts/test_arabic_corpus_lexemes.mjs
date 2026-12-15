import assert from "node:assert/strict";
import { ARABIC_CORPUS_LEXEMES } from "../library/analysis/arabic-corpus-lexemes.mjs";
import { buildLexiconIndex, lookupArabicToken } from "../library/analysis/arabic-lexicon.mjs";

assert.ok(ARABIC_CORPUS_LEXEMES.length >= 25);
assert.equal(new Set(ARABIC_CORPUS_LEXEMES.map(x => x.id)).size, ARABIC_CORPUS_LEXEMES.length);
assert.ok(ARABIC_CORPUS_LEXEMES.every(x => x.root.length === 0 && x.rootClass === "surface-only"));
assert.ok(ARABIC_CORPUS_LEXEMES.every(x => x.evidence === "corpus-observed-surface" && x.note.length > 0));
const index = buildLexiconIndex(ARABIC_CORPUS_LEXEMES);
for (const token of ["الله", "عليه", "هذا", "الذي", "وقال", "منه"]) {
  assert.equal(lookupArabicToken(token, index).status, "matched", token);
}
assert.equal(lookupArabicToken("كِتَاب", index).status, "unknown");
console.log("Corpus-observed Arabic surface lexeme tests passed.");
