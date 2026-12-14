import assert from "node:assert/strict";
import { validateTafsirAnalysis } from "../library/analysis/tafsir-validator.mjs";
const base = {
 schemaVersion:1, surah:"Al-Fatihah", ayahRange:"1-3", ayahStart:1, ayahEnd:3,
 sourceId:"ibn-kathir-openiti-0774", sourcePart:"part-01.mARkdown",
 sourceExcerpt:"الحمد لله رب العالمين", sourceLocator:"PageV01P003",
 sourceChecksum:"a".repeat(64), sourceVerification:"verified",
 mufassirStatement:"Pernyataan yang diambil dari kutipan sumber.",
 riwayatStatus:"quoted-ungraded", linguisticNotes:"Belum dianalisis.",
 contextNotes:"Tidak ada klaim sebab turun.",
 systemInference:"", inferenceBasis:"",
 alternativeInterpretations:[], hadithGrade:"not-assessed"
};
assert.equal(validateTafsirAnalysis(base).valid,true);
assert.equal(validateTafsirAnalysis({...base, sourceChecksum:""}).valid,false);
assert.equal(validateTafsirAnalysis({...base, riwayatStatus:"quoted-ungraded",hadithGrade:"sahih"}).valid,false);
assert.equal(validateTafsirAnalysis({...base, ayahEnd:0}).valid,false);
assert.ok(validateTafsirAnalysis({...base,contextNotes:"asbab belum jelas",contextSource:""}).warnings.length);
assert.equal(validateTafsirAnalysis(null).valid,false);
console.log("Tafsir evidence validator tests passed.");
