import assert from "node:assert/strict";
import { classifyTriliteralRoot } from "../library/analysis/arabic-root-classifier.mjs";

const cases = [
  { root: ["ك","ت","ب"], expected: "sound" },
  { root: ["ء","ك","ل"], expected: "hamzated" },
  { root: ["م","ر","ر"], expected: "geminate" },
  { root: ["و","ص","ل"], expected: "assimilated" },
  { root: ["ق","و","ل"], expected: "hollow" },
  { root: ["ر","م","ي"], expected: "defective" },
  { root: ["و","ل","ي"], expected: "lafif-mafruq" },
  { root: ["ط","و","ي"], expected: "lafif-maqrun" },
  { root: ["ر","ء","ي"], expected: "mixed-weak-hamzated" }
];

for (const item of cases) {
  const result = classifyTriliteralRoot(item.root);
  assert.equal(result.valid, true);
  assert.equal(result.class, item.expected, item.root.join("-"));
  assert.ok(result.reason.length > 0);
}

for (const invalid of [[], ["ك","ت"], ["ك","ت","ب","ر"], "كتب", ["ك","ت",null]]) {
  assert.equal(classifyTriliteralRoot(invalid).valid, false);
}

assert.deepEqual(classifyTriliteralRoot(["و","ل","ي"]).weakPositions, [0,2]);
assert.deepEqual(classifyTriliteralRoot(["ط","و","ي"]).weakPositions, [1,2]);

console.log("Conservative triliteral root classifier tests passed.");
