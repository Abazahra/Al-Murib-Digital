import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-naaqis-ramaa-yarmii-moods.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(fixture.root, ["ر", "م", "ي"]);
assert.equal(fixture.rootClass, "defective-yaa");
assert.equal(fixture.form, "I");
assert.equal(fixture.lexicalForms.perfectCitation, "رَمَى");
assert.equal(fixture.lexicalForms.imperfectCitation, "يَرْمِي");

const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));
assert.equal(fixture.cases.length, 4);

const singular = byId["3ms"];
assert.equal(singular.perfect, "رَمَى");
assert.equal(singular.indicative, "يَرْمِي");
assert.equal(singular.subjunctive, "لَنْ يَرْمِيَ");
assert.equal(singular.jussive, "لَمْ يَرْمِ");
assert.equal(singular.imperative, "اِرْمِ");
assert.ok(singular.jussiveI3rab.includes("حذف حرف العلة"));
assert.ok(singular.jussiveI3rab.includes("الكسرة"));

const dual = byId["3md"];
assert.equal(dual.indicative, "يَرْمِيَانِ");
assert.equal(dual.subjunctive, "لَنْ يَرْمِيَا");
assert.equal(dual.jussive, "لَمْ يَرْمِيَا");
assert.equal(dual.imperative, "اِرْمِيَا");
assert.ok(dual.indicativeI3rab.includes("ثبوت النون"));
assert.ok(dual.subjunctiveI3rab.includes("حذف النون"));
assert.ok(dual.jussiveI3rab.includes("حذف النون"));

const masculinePlural = byId["3mp"];
assert.equal(masculinePlural.indicative, "يَرْمُونَ");
assert.equal(masculinePlural.subjunctive, "لَنْ يَرْمُوا");
assert.equal(masculinePlural.jussive, "لَمْ يَرْمُوا");
assert.equal(masculinePlural.imperative, "اِرْمُوا");

const femininePlural = byId["3fp"];
assert.equal(femininePlural.indicative, "يَرْمِينَ");
assert.equal(femininePlural.subjunctive, "لَنْ يَرْمِينَ");
assert.equal(femininePlural.jussive, "لَمْ يَرْمِينَ");
assert.equal(femininePlural.imperative, "اِرْمِينَ");
assert.ok(femininePlural.caution.includes("نون النسوة"));
assert.ok(femininePlural.subjunctiveI3rab.includes("في محل نصب"));
assert.ok(femininePlural.jussiveI3rab.includes("في محل جزم"));

assert.deepEqual(
  fixture.perfectSuffixCases.map(item => item.form),
  ["رَمَيْتُ", "رَمَيْتَ", "رَمَيْنَا"]
);
assert.ok(fixture.limitations.some(item => item.includes("14")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated defective-yaa ramaa mood and suffix tests passed.");
