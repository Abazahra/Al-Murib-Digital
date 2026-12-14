import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { validateArabicAnalysis } from "../library/analysis/arabic-analysis-validator.mjs";

const sample = JSON.parse(readFileSync(
  new URL("../library/analysis/fixtures/object-before-subject.json", import.meta.url),
  "utf8"
));
const result = validateArabicAnalysis(sample);
assert.equal(result.valid, true, JSON.stringify(result.errors, null, 2));
assert.equal(sample.text.vocalized, "ضَرَبَ عَمْرًا زَيْدٌ");
assert.deepEqual(sample.words.map(word => word.vocalized), ["ضَرَبَ", "عَمْرًا", "زَيْدٌ"]);
assert.equal(sample.words[1].syntax.role, "مَفْعُولٌ بِهِ");
assert.equal(sample.words[1].syntax.caseOrState, "مَنْصُوبٌ");
assert.equal(sample.words[2].syntax.role, "فَاعِلٌ");
assert.equal(sample.words[2].syntax.caseOrState, "مَرْفُوعٌ");
assert.ok(sample.references.some(ref =>
  ref.title.includes("شرح ألفية ابن مالك") &&
  ref.verificationStatus === "verified" &&
  ref.quotation.includes("بتقديم المفعول على الفاعل")
));
assert.match(sample.text.contextNote, /bukan kutipan/i);
console.log("Object-before-subject example passed structural and order-specific assertions.");
