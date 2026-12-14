import assert from "node:assert/strict";
import { validateArabicAnalysis } from "../library/analysis/arabic-analysis-validator.mjs";

const validExample = {
  schemaVersion: 1,
  text: {
    original: "ضرب زيد عمرا",
    vocalized: "ضَرَبَ زَيْدٌ عَمْرًا",
    translation: "Zaid memukul Amr.",
    sentenceType: "Jumlah fi'liyyah",
    confidence: "high",
    contextNote: "Contoh tata bahasa; bukan kutipan kitab."
  },
  words: [
    {
      index: 0, original: "ضرب", vocalized: "ضَرَبَ", lemma: "ضَرَبَ", root: "ض ر ب",
      category: "fi'il madhi",
      morphology: { summary: "Fi'il madhi tsulatsi mujarrad, pola فَعَلَ." },
      syntax: {
        role: "fi'il", caseOrState: "mabni", sign: "fathah",
        governingFactor: "tidak berlaku untuk fi'il ini",
        rationale: "Fi'il madhi mabni pada fathah.",
        confidence: "high", alternatives: []
      },
      contextualMeaning: "telah memukul"
    },
    {
      index: 1, original: "زيد", vocalized: "زَيْدٌ", lemma: "زَيْد", root: null,
      rootReason: "Nama diri; akar derivatif tidak dipastikan.",
      category: "isim alam",
      morphology: { summary: "Isim alam; tidak diturunkan dalam analisis ini." },
      syntax: {
        role: "fa'il", caseOrState: "marfu'", sign: "dhammah",
        governingFactor: "fi'il ضرب",
        rationale: "Menjadi pelaku dari fi'il ضرب.",
        confidence: "high", alternatives: []
      },
      contextualMeaning: "Zaid"
    },
    {
      index: 2, original: "عمرا", vocalized: "عَمْرًا", lemma: "عَمْر", root: null,
      rootReason: "Nama diri; akar derivatif tidak dipastikan.",
      category: "isim alam",
      morphology: { summary: "Isim alam; tidak diturunkan dalam analisis ini." },
      syntax: {
        role: "maf'ul bih", caseOrState: "manshub", sign: "fathah",
        governingFactor: "fi'il ضرب",
        rationale: "Menjadi objek dari fi'il ضرب.",
        confidence: "high", alternatives: []
      },
      contextualMeaning: "Amr"
    }
  ],
  structure: {
    description: "Jumlah fi'liyyah: fi'il, fa'il, dan maf'ul bih.",
    rationale: "Kalimat dimulai dengan fi'il dan diikuti pelaku serta objek.",
    alternatives: []
  },
  rhetoric: [],
  semantics: [],
  legalReasoning: {
    status: "not_applicable",
    explanation: "Contoh gramatikal ini tidak memuat pembahasan hukum.",
    steps: [],
    conclusionLimits: "Tidak ada kesimpulan hukum fikih yang ditarik."
  },
  references: []
};

const good = validateArabicAnalysis(validExample);
assert.equal(good.valid, true, JSON.stringify(good.errors));
assert.ok(good.warnings.some(item => item.path === "references"));

const missingRationale = structuredClone(validExample);
delete missingRationale.words[1].syntax.rationale;
const badRationale = validateArabicAnalysis(missingRationale);
assert.equal(badRationale.valid, false);
assert.ok(badRationale.errors.some(item => item.path === "words[1].syntax.rationale"));

const fakeVerifiedReference = structuredClone(validExample);
fakeVerifiedReference.references = [{
  type: "grammar_reference", title: "Contoh kitab", author: "Penulis",
  verificationStatus: "verified", verificationNote: "Terverifikasi",
  locator: "", quotation: "", sourceUrl: ""
}];
const badReference = validateArabicAnalysis(fakeVerifiedReference);
assert.equal(badReference.valid, false);
assert.ok(badReference.errors.some(item => item.path === "references[0].locator"));
assert.ok(badReference.errors.some(item => item.path === "references[0].quotation"));

const invalidConfidence = structuredClone(validExample);
invalidConfidence.text.confidence = "pasti benar";
assert.equal(validateArabicAnalysis(invalidConfidence).valid, false);


const wrongTokenOrder = structuredClone(validExample);
wrongTokenOrder.words[1].original = "عمرا";
wrongTokenOrder.words[1].vocalized = "عَمْرًا";
assert.ok(validateArabicAnalysis(wrongTokenOrder).errors.some(item => item.path === "words"));

const wrongTokenCount = structuredClone(validExample);
wrongTokenCount.text.original = "ضرب زيد";
assert.ok(validateArabicAnalysis(wrongTokenCount).errors.some(item => item.path === "words"));

const vocalizationMismatch = structuredClone(validExample);
vocalizationMismatch.text.vocalized = "ضَرَبَ زَيْدٌ";
assert.ok(validateArabicAnalysis(vocalizationMismatch).errors.some(item => item.path === "text.vocalized"));

const uncertainWithoutAlternatives = structuredClone(validExample);
uncertainWithoutAlternatives.text.confidence = "undetermined";
uncertainWithoutAlternatives.structure.alternatives = [];
assert.ok(validateArabicAnalysis(uncertainWithoutAlternatives).errors.some(item => item.path === "structure.alternatives"));

const uncertainWordWithoutAlternatives = structuredClone(validExample);
uncertainWordWithoutAlternatives.words[1].syntax.confidence = "undetermined";
uncertainWordWithoutAlternatives.words[1].syntax.alternatives = [];
assert.ok(validateArabicAnalysis(uncertainWordWithoutAlternatives).errors.some(item => item.path === "words[1].syntax.alternatives"));

const malformed = validateArabicAnalysis(null);
assert.equal(malformed.valid, false);
assert.equal(malformed.errors[0].path, "$");

console.log("Arabic analysis validator tests passed.");
