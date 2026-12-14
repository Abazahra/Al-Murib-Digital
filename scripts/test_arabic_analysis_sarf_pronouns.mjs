import assert from "node:assert/strict";
import fs from "node:fs";

const fixture = JSON.parse(fs.readFileSync(
  new URL("../library/analysis/fixtures/sarf-pronoun-paradigm-kataba.json", import.meta.url),
  "utf8"
));
assert.equal(fixture.schemaVersion, 1);
assert.equal(fixture.convention.count, 14);
assert.deepEqual(fixture.root, ["ك","ت","ب"]);
assert.equal(fixture.forms.length, 14);
const byId = Object.fromEntries(fixture.forms.map(x => [x.id,x]));
assert.equal(Object.keys(byId).length, 14);

const expected = {
 "3ms":["كَتَبَ","يَكْتُبُ"],
 "3md":["كَتَبَا","يَكْتُبَانِ"],
 "3mp":["كَتَبُوا","يَكْتُبُونَ"],
 "3fs":["كَتَبَتْ","تَكْتُبُ"],
 "3fd":["كَتَبَتَا","تَكْتُبَانِ"],
 "3fp":["كَتَبْنَ","يَكْتُبْنَ"],
 "2ms":["كَتَبْتَ","تَكْتُبُ"],
 "2md":["كَتَبْتُمَا","تَكْتُبَانِ"],
 "2mp":["كَتَبْتُمْ","تَكْتُبُونَ"],
 "2fs":["كَتَبْتِ","تَكْتُبِينَ"],
 "2fd":["كَتَبْتُمَا","تَكْتُبَانِ"],
 "2fp":["كَتَبْتُنَّ","تَكْتُبْنَ"],
 "1s":["كَتَبْتُ","أَكْتُبُ"],
 "1p":["كَتَبْنَا","نَكْتُبُ"]
};
for (const [id, pair] of Object.entries(expected)) {
 assert.ok(byId[id], `missing pronoun slot ${id}`);
 assert.equal(byId[id].past,pair[0],`past mismatch: ${id}`);
 assert.equal(byId[id].present,pair[1],`present mismatch: ${id}`);
}
assert.equal(byId["2md"].past,byId["2fd"].past);
assert.equal(byId["2md"].present,byId["2fd"].present);
assert.equal(byId["1s"].gender,"common");
assert.equal(byId["1p"].gender,"common");
assert.equal(fixture.convention.mood,"المضارع المرفوع (indicative)");
assert.ok(fixture.limitations.some(x=>x.includes("13 MSA inflections")));
assert.ok(fixture.limitations.some(x=>x.includes("Weak, hamzated, doubled")));
assert.ok(fixture.source.sourceUrl.startsWith("https://"));
console.log("Fourteen-slot كتب pronoun paradigm tests passed.");
