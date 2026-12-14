import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateArabicAnalysis } from "../library/analysis/arabic-analysis-validator.mjs";

const sample = JSON.parse(readFileSync(
  new URL("../library/analysis/fixtures/simple-verbal-sentence.json", import.meta.url),
  "utf8"
));
const result = validateArabicAnalysis(sample);
assert.equal(result.valid, true, JSON.stringify(result.errors, null, 2));
assert.equal(sample.words.length, 3);
assert.equal(sample.words[0].syntax.caseOrState, "مَبْنِيٌّ عَلَى الْفَتْحِ");
assert.equal(sample.words[1].syntax.role, "فَاعِلٌ");
assert.equal(sample.words[1].syntax.caseOrState, "مَرْفُوعٌ");
assert.equal(sample.words[2].syntax.role, "مَفْعُولٌ بِهِ");
assert.equal(sample.words[2].syntax.caseOrState, "مَنْصُوبٌ");
assert.ok(sample.references.every(ref => ref.verificationStatus === "verified" && ref.locator && ref.quotation));
assert.match(sample.text.contextNote, /bukan kutipan/i);
console.log("Curated verbal-sentence analysis fixture passed structural validation.");
