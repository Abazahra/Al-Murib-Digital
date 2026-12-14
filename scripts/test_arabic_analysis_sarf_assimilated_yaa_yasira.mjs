import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-assimilated-yaa-yasira-yaysiru.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(fixture.root, ["ي", "س", "ر"]);
assert.equal(fixture.rootClass, "assimilated-yaa");
assert.equal(fixture.form, "I");
assert.equal(fixture.lexicalForms.perfectCitation, "يَسِرَ");
assert.equal(fixture.lexicalForms.imperfectCitation, "يَيْسِرُ");
assert.equal(fixture.cases.length, 1);
assert.equal(fixture.cases[0].perfect, "يَسِرَ");
assert.equal(fixture.cases[0].imperfect, "يَيْسِرُ");
assert.equal(fixture.cases[0].evidenceLevel, "directly-transcribed");
assert.ok(fixture.morphophonemicNotes.some(item => item.toLowerCase().includes("radikal pertama yāʾ")));
assert.ok(fixture.limitations.some(item => item.includes("Tidak menyediakan paradigma 14 dhamir")));
assert.ok(fixture.limitations.some(item => item.includes("Bukan generator konjugasi otomatis")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated assimilated-yaa yasira/yaysiru lexical test passed.");
