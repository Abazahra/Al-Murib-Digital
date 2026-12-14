import assert from "node:assert/strict";
import { detectKnownI3lalPair } from "../library/analysis/arabic-i3lal-observer.mjs";

const examples = [
  {
    root: ["و","ص","ل"], perfect: "وَصَلَ", imperfect: "يَصِلُ",
    expectedClass: "assimilated", expectedOperation: "initial-weak-radical-not-surfaced-in-imperfect"
  },
  {
    root: ["ق","و","ل"], perfect: "قَالَ", imperfect: "يَقُولُ",
    expectedClass: "hollow", expectedOperation: "medial-weak-radical-realized-as-long-vowel-in-perfect"
  },
  {
    root: ["ر","م","ي"], perfect: "رَمَى", imperfect: "يَرْمِي",
    expectedClass: "defective", expectedOperation: "final-weak-radical-alternation"
  }
];

for (const item of examples) {
  const result = detectKnownI3lalPair(item);
  assert.equal(result.status, "recognized-example");
  assert.equal(result.class, item.expectedClass);
  assert.equal(result.operation, item.expectedOperation);
  assert.ok(result.limitation.includes("tidak membuktikan"));
}

// Harakat variation is normalized but root and letters remain exact.
assert.equal(
  detectKnownI3lalPair({root:["ق","و","ل"],perfect:"قال",imperfect:"يقول"}).status,
  "recognized-example"
);

// Do not overgeneralize to an unseen lexeme or a mismatched root.
assert.equal(
  detectKnownI3lalPair({root:["و","ع","د"],perfect:"وَعَدَ",imperfect:"يَعِدُ"}).status,
  "unrecognized-pair"
);
assert.equal(
  detectKnownI3lalPair({root:["ر","م","ي"],perfect:"رَمَى",imperfect:"يَقُولُ"}).status,
  "unrecognized-pair"
);
assert.equal(detectKnownI3lalPair({root:["ق","و"],perfect:"قال",imperfect:"يقول"}).status,"invalid-input");

console.log("Conservative known-pair i'lal observer tests passed.");
