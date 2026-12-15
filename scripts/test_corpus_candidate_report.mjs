import assert from "node:assert/strict";
import { buildLexiconIndex } from "../library/analysis/arabic-lexicon.mjs";
import { buildCorpusCandidateReport } from "../library/analysis/corpus-candidate-report.mjs";

const index = buildLexiconIndex([
  { id: "kataba", lemma: "كَتَبَ", root: ["ك", "ت", "ب"], rootClass: "sound", surfaceForms: ["يَكْتُبُ"], evidence: "curated-paradigm" }
]);
const records = [
  { sourceId: "al-mabsut/part-001", text: "قال الفقيه في هذا الباب: وَيَكْتُبُ الطالبُ الدرسَ." },
  { sourceId: "al-umm/part-002", text: "في هذا الباب قال الإمام: يَكْتُبُ الناسُ ذلك." }
];
const report = buildCorpusCandidateReport(records, index, { limit: 10, contextRadius: 30, examplesPerSource: 1 });
const fi = report.find(item => item.form === "في");
assert.equal(fi.occurrences, 2);
assert.equal(fi.sources.length, 2);
assert.equal(fi.sources[0].sourceId, "al-mabsut/part-001");
assert.equal(fi.sources[0].examples.length, 1);
assert.match(fi.sources[0].examples[0].context, /في/);
assert.equal(report.some(item => item.form === "يكتب"), false, "known curated surface form must be excluded");
assert.equal(report.every(item => !("root" in item) && !("lemma" in item)), true, "candidate mining must not infer morphology");
assert.throws(() => buildCorpusCandidateReport([{ sourceId: "", text: "في" }], index), /sourceId/);
console.log("Corpus candidate report tests passed.");
