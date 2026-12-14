import assert from "node:assert/strict";
import { buildLexiconIndex } from "../library/analysis/arabic-lexicon.mjs";
import { collectUnknownArabicForms } from "../library/analysis/arabic-candidate-miner.mjs";

const lexicon = buildLexiconIndex([
  { id:"kataba", lemma:"كَتَبَ", root:["ك","ت","ب"], rootClass:"sound", surfaceForms:["يَكْتُبُ"], evidence:"curated" }
]);
const results = collectUnknownArabicForms([
  "### PageV01P003 كَتَبَ كِتَابٌ كِتَابٌ",
  "كِتَابٌ وَقَلَمٌ",
  "يَكْتُبُ قَلَمٌ"
], lexicon, { limit: 10 });
assert.equal(results.find(x => x.form === "كتاب").occurrences, 3);
assert.equal(results.some(x => x.form === "#"), false);
assert.deepEqual(results.find(x => x.form === "قلم").examples, ["قَلَمٌ"]);
assert.equal(results.some(x => x.form === "كتب" || x.form === "يكتب"), false);
assert.throws(() => collectUnknownArabicForms("not-array", lexicon), TypeError);
assert.throws(() => collectUnknownArabicForms([], lexicon, { limit: 0 }), TypeError);
console.log("Arabic unknown-form candidate miner tests passed.");
