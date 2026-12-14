import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-naaqis-saa-yasaa-moods.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(fixture.root, ["س", "ع", "ي"]);
assert.equal(fixture.rootClass, "defective-yaa-aa-aa");
assert.equal(fixture.form, "I");
assert.equal(fixture.lexicalForms.perfectCitation, "سَعَى");
assert.equal(fixture.lexicalForms.imperfectCitation, "يَسْعَى");
assert.equal(fixture.lexicalForms.verbalNoun, "مَسْعًى");

assert.equal(fixture.cases.length, 1);
const singular = fixture.cases[0];
assert.equal(singular.id, "3ms");
assert.equal(singular.perfect, "سَعَى");
assert.equal(singular.indicative, "يَسْعَى");
assert.equal(singular.subjunctive, "لَنْ يَسْعَى");
assert.equal(singular.jussive, "لَمْ يَسْعَ");
assert.ok(singular.indicativeI3rab.includes("ضمة مقدرة"));
assert.ok(singular.subjunctiveI3rab.includes("فتحة مقدرة"));
assert.ok(singular.jussiveI3rab.includes("حذف حرف العلة"));
assert.ok(singular.caution.includes("تطبيق للقاعدة العامة"));

assert.deepEqual(fixture.imperativeForms, [{ pronoun: "أَنْتَ", form: "اِسْعَ" }]);
assert.equal(fixture.perfectSuffixCases.length, 0);
assert.ok(fixture.limitations.some(item => item.includes("tabel paradigma khusus")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated defective-yaa sa'aa limited mood test passed.");
