import assert from "node:assert/strict";
import { normalizeArabicToken, tokenizeArabic, buildLexiconIndex, lookupArabicToken } from "../library/analysis/arabic-lexicon.mjs";

const entries = [
  { id:"kataba", lemma:"كَتَبَ", root:["ك","ت","ب"], rootClass:"sound", surfaceForms:["يَكْتُبُ"], evidence:"curated-paradigm" },
  { id:"wasala", lemma:"وَصَلَ", root:["و","ص","ل"], rootClass:"assimilated", surfaceForms:["يَصِلُ"], evidence:"curated-paradigm" },
  { id:"qaala", lemma:"قَالَ", root:["ق","و","ل"], rootClass:"hollow", surfaceForms:["يَقُولُ"], evidence:"curated-paradigm" },
  { id:"ramā", lemma:"رَمَى", root:["ر","م","ي"], rootClass:"defective", surfaceForms:["يَرْمِي"], evidence:"curated-paradigm" },
  { id:"nasiya", lemma:"نَسِيَ", root:["ن","س","ي"], rootClass:"defective", surfaceForms:["يَنْسَى"], evidence:"curated-paradigm" },
  { id:"saa", lemma:"سَعَى", root:["س","ع","ي"], rootClass:"defective", surfaceForms:["يَسْعَى"], evidence:"curated-paradigm" },
  { id:"yasira", lemma:"يَسِرَ", root:["ي","س","ر"], rootClass:"assimilated", surfaceForms:["يَيْسِرُ"], evidence:"lexical-pair" }
];

assert.equal(normalizeArabicToken("«يَكْتُبُ،»"), "يكتب");
assert.equal(normalizeArabicToken("كـتـب"), "كتب");
assert.deepEqual(tokenizeArabic("قَالَ زَيْدٌ، وَيَكْتُبُ").map(x => x.normalized), ["قال","زيد","ويكتب"]);

const index = buildLexiconIndex(entries);
assert.equal(lookupArabicToken("يَكْتُبُ", index).status, "matched");
assert.equal(lookupArabicToken("يكتب", index).candidates[0].id, "kataba");
assert.equal(lookupArabicToken("كِتَابٌ", index).status, "unknown", "Jangan menebak akar dari kemiripan huruf.");
assert.equal(lookupArabicToken("!!!", index).status, "empty");

const collisionIndex = buildLexiconIndex([
  { ...entries[0], id:"a" },
  { ...entries[0], id:"b", lemma:"كَتَبَ" }
]);
assert.equal(lookupArabicToken("كتب", collisionIndex).status, "ambiguous");
assert.equal(lookupArabicToken("كتب", collisionIndex).candidates.length, 2);

assert.throws(() => buildLexiconIndex(null), TypeError);
console.log("Arabic lexical normalization and conservative lookup tests passed.");
