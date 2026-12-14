import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-naaqis-nasiya-yansaa-moods.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(fixture.root, ["ن", "س", "ي"]);
assert.equal(fixture.rootClass, "defective-yaa");
assert.equal(fixture.form, "I");
assert.equal(fixture.lexicalForms.perfectCitation, "نَسِيَ");
assert.equal(fixture.lexicalForms.imperfectCitation, "يَنْسَى");
assert.equal(fixture.lexicalForms.verbalNoun, "نِسْيَانٌ");

const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));
assert.equal(fixture.cases.length, 4);

const singular = byId["3ms"];
assert.equal(singular.perfect, "نَسِيَ");
assert.equal(singular.indicative, "يَنْسَى");
assert.equal(singular.subjunctive, "لَنْ يَنْسَى");
assert.equal(singular.jussive, "لَمْ يَنْسَ");
assert.ok(singular.indicativeI3rab.includes("ضمة مقدرة"));
assert.ok(singular.subjunctiveI3rab.includes("فتحة مقدرة"));
assert.ok(singular.jussiveI3rab.includes("حذف حرف العلة"));

const dual = byId["3md"];
assert.equal(dual.perfect, "نَسِيَا");
assert.equal(dual.indicative, "يَنْسَيَانِ");
assert.equal(dual.subjunctive, "لَنْ يَنْسَيَا");
assert.equal(dual.jussive, "لَمْ يَنْسَيَا");
assert.ok(dual.indicativeI3rab.includes("ثبوت النون"));
assert.ok(dual.subjunctiveI3rab.includes("حذف النون"));
assert.ok(dual.jussiveI3rab.includes("حذف النون"));

const masculinePlural = byId["3mp"];
assert.equal(masculinePlural.perfect, "نَسَوْا");
assert.equal(masculinePlural.indicative, "يَنْسَوْنَ");
assert.equal(masculinePlural.subjunctive, "لَنْ يَنْسَوْا");
assert.equal(masculinePlural.jussive, "لَمْ يَنْسَوْا");

const femininePlural = byId["3fp"];
assert.equal(femininePlural.perfect, "نَسِينَ");
assert.equal(femininePlural.indicative, "يَنْسِينَ");
assert.equal(femininePlural.subjunctive, "لَنْ يَنْسِينَ");
assert.equal(femininePlural.jussive, "لَمْ يَنْسِينَ");
assert.ok(femininePlural.caution.includes("نون النسوة"));
assert.ok(femininePlural.subjunctiveI3rab.includes("في محل نصب"));
assert.ok(femininePlural.jussiveI3rab.includes("في محل جزم"));

assert.deepEqual(
  fixture.imperativeForms.map(item => item.form),
  ["اِنْسَ", "اِنْسِي", "اِنْسَيَا", "اِنْسَوْا", "اِنْسَيْنَ"]
);
assert.deepEqual(
  fixture.perfectSuffixCases.map(item => item.form),
  ["نَسِيتُ", "نَسِيتَ", "نَسِينَا", "نَسَوْا"]
);
assert.ok(fixture.limitations.some(item => item.includes("marfu' dan manshub")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated defective-yaa nasiya mood and suffix tests passed.");
