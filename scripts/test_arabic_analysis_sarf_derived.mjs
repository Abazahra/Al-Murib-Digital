import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-derived-and-weak-roots.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.equal(fixture.cases.length, 6);
const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));

const imperfect = byId["kataba-imperfect"];
const imperative = byId["kataba-imperative"];
const active = byId["katib-active-participle"];
const passive = byId["maktuub-passive-participle"];
const hollow = byId["qaala-hollow-root"];
const hamzated = byId["qaraa-hamzated-root"];

for (const item of [imperfect, imperative, active, passive]) {
  assert.deepEqual(item.root, ["ك", "ت", "ب"]);
  assert.equal(item.form, "I");
  assert.ok(item.sourceLocator.length > 0);
  assert.ok(item.sourceQuotation.length > 0);
}
assert.equal(imperfect.surface, "يَكْتُبُ");
assert.equal(imperfect.category, "فعل مضارع");
assert.equal(imperative.surface, "اُكْتُبْ");
assert.equal(imperative.category, "فعل أمر");
assert.equal(active.surface, "كَاتِبٌ");
assert.equal(active.pattern, "فَاعِل");
assert.equal(passive.surface, "مَكْتُوبٌ");
assert.equal(passive.pattern, "مَفْعُول");

assert.deepEqual(hollow.root, ["ق", "و", "ل"]);
assert.equal(hollow.rootClass, "hollow-waw");
assert.ok(hollow.surface.includes("قَالَ"));
assert.ok(hollow.surface.includes("يَقُولُ"));
assert.ok(hollow.sourceQuotation.includes("قُلْتُ"));

assert.deepEqual(hamzated.root, ["ق", "ر", "ء"]);
assert.equal(hamzated.rootClass, "hamzated-final");
assert.equal(hamzated.surface, "قَرَأَ");

// Ensure the fixture openly preserves scope limits instead of pretending
// that one example establishes all masdar or conjugation patterns.
assert.ok(fixture.limitations.some(x => x.includes("masdar")));
assert.ok(fixture.limitations.some(x => x.includes("surface alif")));
assert.ok(fixture.references[0].sourceUrl.startsWith("https://"));

console.log("Curated sarf derived-form and root-class tests passed.");
