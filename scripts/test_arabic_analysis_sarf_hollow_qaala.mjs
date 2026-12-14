import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-hollow-qaala-moods.json", import.meta.url),
  "utf8"
));

assert.equal(fixture.schemaVersion, 1);
assert.equal(fixture.cases.length, 3);
assert.deepEqual(fixture.root, ["ق", "و", "ل"]);
assert.equal(fixture.rootClass, "hollow-waw");
assert.equal(fixture.form, "I");

const byId = Object.fromEntries(fixture.cases.map(item => [item.id, item]));
const singular = byId["3ms"];
assert.equal(singular.perfect, "قَالَ");
assert.equal(singular.imperfectIndicative, "يَقُولُ");
assert.equal(singular.imperfectSubjunctive, "أَنْ يَقُولَ");
assert.equal(singular.imperfectJussive, "لَمْ يَقُلْ");
assert.equal(singular.imperative, "قُلْ");

const masculinePlural = byId["3mp"];
assert.equal(masculinePlural.imperfectIndicative, "يَقُولُونَ");
assert.equal(masculinePlural.imperfectSubjunctive, "أَنْ يَقُولُوا");
assert.equal(masculinePlural.imperfectJussive, "لَمْ يَقُولُوا");
assert.equal(masculinePlural.imperative, "قُولُوا");

const femininePlural = byId["3fp"];
assert.equal(femininePlural.imperfectIndicative, "يَقُلْنَ");
assert.equal(femininePlural.imperfectSubjunctive, "أَنْ يَقُلْنَ");
assert.equal(femininePlural.imperfectJussive, "لَمْ يَقُلْنَ");
assert.equal(femininePlural.imperative, "قُلْنَ");

assert.deepEqual(
  fixture.perfectSuffixCases.map(item => item.form),
  ["قُلْتُ", "قُلْتَ", "قُلْنَا"]
);
assert.ok(fixture.limitations.some(item => item.includes("14-pronoun")));
assert.ok(fixture.limitations.some(item => item.includes("ambiguous")));
assert.ok(fixture.references.every(item => item.sourceUrl.startsWith("https://")));

console.log("Curated hollow-waw qaala mood and stem-alternation tests passed.");
