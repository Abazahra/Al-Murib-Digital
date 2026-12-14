import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-naaqis-daa-yad3uu-moods.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(fixture.root, ["د", "ع", "و"]);
assert.equal(fixture.rootClass, "defective-waw");
assert.equal(fixture.form, "I");
assert.equal(fixture.lexicalForms.perfectCitation, "دَعَا");
assert.equal(fixture.lexicalForms.imperfectCitation, "يَدْعُو");

const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));
assert.equal(fixture.cases.length, 4);

const singular = byId["3ms"];
assert.equal(singular.perfect, "دَعَا");
assert.equal(singular.indicative, "يَدْعُو");
assert.equal(singular.subjunctive, "لَنْ يَدْعُوَ");
assert.equal(singular.jussive, "لَمْ يَدْعُ");
assert.equal(singular.imperative, "اُدْعُ");
assert.ok(singular.jussiveI3rab.includes("حذف حرف العلة"));

const dual = byId["3md"];
assert.equal(dual.indicative, "يَدْعُوَانِ");
assert.equal(dual.subjunctive, "لَنْ يَدْعُوَا");
assert.equal(dual.jussive, "لَمْ يَدْعُوَا");
assert.ok(dual.indicativeI3rab.includes("ثبوت النون"));
assert.ok(dual.subjunctiveI3rab.includes("حذف النون"));
assert.ok(dual.jussiveI3rab.includes("حذف النون"));

const masculinePlural = byId["3mp"];
assert.equal(masculinePlural.indicative, "يَدْعُونَ");
assert.equal(masculinePlural.subjunctive, "لَنْ يَدْعُوا");
assert.equal(masculinePlural.jussive, "لَمْ يَدْعُوا");
assert.equal(masculinePlural.imperative, "اُدْعُوا");

const femininePlural = byId["3fp"];
assert.equal(femininePlural.indicative, "يَدْعُونَ");
assert.equal(femininePlural.subjunctive, "لَنْ يَدْعُونَ");
assert.equal(femininePlural.jussive, "لَمْ يَدْعُونَ");
assert.ok(femininePlural.caution.includes("homographic"));
assert.ok(femininePlural.indicativeI3rab.includes("نون النسوة"));
assert.ok(femininePlural.subjunctiveI3rab.includes("في محل نصب"));
assert.ok(femininePlural.jussiveI3rab.includes("في محل جزم"));

assert.deepEqual(
  fixture.perfectSuffixCases.map(item => item.form),
  ["دَعَوْتُ", "دَعَوْتَ", "دَعَوْنَا"]
);
assert.ok(fixture.limitations.some(item => item.includes("14-slot")));
assert.ok(fixture.limitations.some(item => item.includes("identical in unvocalized spelling")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated defective-waw da'aa mood and suffix tests passed.");
