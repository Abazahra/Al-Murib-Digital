import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-assimilated-waw-wasala-yasilu.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.deepEqual(fixture.root, ["و", "ص", "ل"]);
assert.equal(fixture.rootClass, "assimilated-waw");
assert.equal(fixture.form, "I");
assert.equal(fixture.lexicalForms.perfectCitation, "وَصَلَ");
assert.equal(fixture.lexicalForms.imperfectCitation, "يَصِلُ");
assert.equal(fixture.cases.length, 5);

const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));
assert.equal(byId["3ms"].perfect, "وَصَلَ");
assert.equal(byId["3ms"].indicative, "يَصِلُ");
assert.equal(byId["3ms"].subjunctive, "أَنْ يَصِلَ");
assert.equal(byId["3ms"].jussive, "لَمْ يَصِلْ");
assert.equal(byId["3fs"].perfect, "وَصَلَتْ");
assert.equal(byId["3fs"].indicative, "تَصِلُ");
assert.equal(byId["2ms"].perfect, "وَصَلْتَ");
assert.equal(byId["2ms"].imperative, "صِلْ");
assert.equal(byId["2fs"].indicative, "تَصِلِينَ");
assert.equal(byId["2fs"].subjunctive, "أَنْ تَصِلِي");
assert.equal(byId["2fs"].jussive, "لَمْ تَصِلِي");
assert.equal(byId["2fs"].imperative, "صِلِي");
assert.ok(byId["2fs"].indicativeI3rab.includes("ثبوت النون"));
assert.ok(byId["2fs"].subjunctiveI3rab.includes("حذف النون"));
assert.equal(byId["1s"].perfect, "وَصَلْتُ");
assert.equal(byId["1s"].indicative, "أَصِلُ");
assert.ok(fixture.sources.some(source => source.locator.includes("Table 24")));
assert.ok(fixture.limitations.some(item => item.includes("14 dhamir")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated assimilated-waw wasala mood test passed.");
