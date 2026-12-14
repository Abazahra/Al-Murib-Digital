import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-core-forms.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.equal(fixture.cases.length, 2);

const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));
const formI = byId["alima-form-I"];
const formII = byId["allama-form-II"];

assert.deepEqual(formI.root, ["ع", "ل", "م"]);
assert.equal(formI.surface, "عَلِمَ");
assert.equal(formI.pattern, "فَعِلَ");
assert.equal(formI.form, "I (ثلاثي مجرد)");
assert.equal(formI.imperfect, "يَعْلَمُ");

assert.deepEqual(formII.root, ["ع", "ل", "م"]);
assert.equal(formII.surface, "عَلَّمَ");
assert.equal(formII.pattern, "فَعَّلَ");
assert.equal(formII.form, "II (باب التفعيل)");
assert.equal(formII.imperfect, "يُعَلِّمُ");

// The same root must remain distinguishable by its vocalization and pattern.
assert.deepEqual(formI.root, formII.root);
assert.notEqual(formI.pattern, formII.pattern);
assert.notEqual(formI.surface, formII.surface);

// Semantic statements must carry explicit limits; the pattern alone is not
// treated as a universal, context-free translation rule.
for (const item of fixture.cases) {
  assert.ok(item.semanticInference.claim.length > 0);
  assert.ok(item.semanticInference.limitation.length > 0);
  assert.ok(["high", "medium", "low", "undetermined"].includes(item.semanticInference.confidence));
  assert.ok(item.sourceLocator.length > 0);
}

assert.ok(fixture.references[0].quotations.length >= 2);
assert.ok(fixture.references[0].sourceUrl.startsWith("https://"));

console.log("Curated sarf core-form tests passed.");
