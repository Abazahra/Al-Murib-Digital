import assert from "node:assert/strict";
import { ARABIC_FUNCTION_WORDS } from "../library/analysis/arabic-function-words.mjs";
import { buildLexiconIndex, lookupArabicToken } from "../library/analysis/arabic-lexicon.mjs";

assert.ok(ARABIC_FUNCTION_WORDS.length >= 35);
assert.equal(new Set(ARABIC_FUNCTION_WORDS.map(x => x.id)).size, ARABIC_FUNCTION_WORDS.length);
assert.ok(ARABIC_FUNCTION_WORDS.every(x => x.root.length === 0), "function-word inventory must not fabricate triliteral roots");
assert.ok(ARABIC_FUNCTION_WORDS.every(x => x.evidence === "curated-function-word" && typeof x.note === "string"));
const index = buildLexiconIndex(ARABIC_FUNCTION_WORDS);
for (const token of ["فِي", "مِنْ", "إِلَى", "عَلَى", "لَنْ", "لَمْ", "إِلَّا"]) {
  assert.equal(lookupArabicToken(token, index).status, "matched", token);
}
const inna = lookupArabicToken("إِنَّ", index);
assert.equal(inna.status, "ambiguous", "إِنَّ and إِنْ must remain distinguishable as contextual candidates");
assert.ok(inna.candidates.length >= 2, "normalization must preserve all competing candidates");
assert.equal(lookupArabicToken("كِتَاب", index).status, "unknown");
assert.equal(lookupArabicToken("في", index).candidates[0].root.length, 0);
console.log("Curated Arabic function-word inventory tests passed.");
