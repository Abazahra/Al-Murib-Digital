import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateArabicAnalysis } from "../library/analysis/arabic-analysis-validator.mjs";

const sample = JSON.parse(readFileSync(
  new URL("../library/analysis/fixtures/unvocalized-ambiguous-transitive-sentence.json", import.meta.url),
  "utf8"
));
const result = validateArabicAnalysis(sample);
assert.equal(result.valid, true, JSON.stringify(result.errors, null, 2));
assert.equal(sample.text.original, "ضرب زيد عمرو");
assert.equal(sample.text.confidence, "undetermined");
assert.equal(sample.words[1].syntax.confidence, "undetermined");
assert.equal(sample.words[2].syntax.confidence, "undetermined");
assert.equal(sample.words[1].syntax.alternatives.length, 2);
assert.equal(sample.words[2].syntax.alternatives.length, 2);
assert.equal(sample.structure.alternatives.length, 2);
assert.match(sample.text.translation, /Belum dapat dipastikan/);
assert.match(sample.text.contextNote, /bukan kutipan kitab/i);
console.log("Unvocalized ambiguity fixture passed; competing parses remain explicit.");
