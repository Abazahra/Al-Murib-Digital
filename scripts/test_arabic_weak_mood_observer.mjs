import assert from "node:assert/strict";
import { observeWeakVerbMood } from "../library/analysis/arabic-weak-mood-observer.mjs";

const cases = [
  {root:["ق","و","ل"],indicative:"يَقُولُ",subjunctive:"أَنْ يَقُولَ",jussive:"لَمْ يَقُلْ",id:"qaala-3ms",stem:"shortening-of-hollow-stem-in-singular-jussive"},
  {root:["ق","و","ل"],indicative:"يَقُولُونَ",subjunctive:"أَنْ يَقُولُوا",jussive:"لَمْ يَقُولُوا",id:"qaala-3mp",ending:"deletion-of-afal-khamsah-nun"},
  {root:["ق","و","ل"],indicative:"يَقُلْنَ",subjunctive:"أَنْ يَقُلْنَ",jussive:"لَمْ يَقُلْنَ",id:"qaala-3fp",ending:"nun-al-niswa-retained"},
  {root:["ر","م","ي"],indicative:"يَرْمِي",subjunctive:"لَنْ يَرْمِيَ",jussive:"لَمْ يَرْمِ",id:"rama-3ms",stem:"final-yaa-retained-in-indicative-and-subjunctive"},
  {root:["ر","م","ي"],indicative:"يَرْمِيَانِ",subjunctive:"لَنْ يَرْمِيَا",jussive:"لَمْ يَرْمِيَا",id:"rama-3md",ending:"deletion-of-afal-khamsah-nun"},
  {root:["ر","م","ي"],indicative:"يَرْمُونَ",subjunctive:"لَنْ يَرْمُوا",jussive:"لَمْ يَرْمُوا",id:"rama-3mp",ending:"deletion-of-afal-khamsah-nun"},
  {root:["ر","م","ي"],indicative:"يَرْمِينَ",subjunctive:"لَنْ يَرْمِينَ",jussive:"لَمْ يَرْمِينَ",id:"rama-3fp",ending:"nun-al-niswa-retained"}
];

for (const item of cases) {
  const result = observeWeakVerbMood(item);
  assert.equal(result.status, "recognized-paradigm-cell");
  assert.equal(result.id, item.id);
  if (item.stem) assert.equal(result.stemChange, item.stem);
  if (item.ending) assert.equal(result.endingChange, item.ending);
  assert.ok(result.limitation.includes("Tidak menghasilkan tasrif baru"));
}

assert.equal(observeWeakVerbMood({
  root:["و","ع","د"],indicative:"يَعِدُ",subjunctive:"لَنْ يَعِدَ",jussive:"لَمْ يَعِدْ"
}).status, "unrecognized-paradigm-cell");

assert.equal(observeWeakVerbMood({
  root:["ق","و","ل"],indicative:"يَقُولُ",subjunctive:"لَنْ يَقُولَ",jussive:"لَمْ يَقُلْ"
}).status, "unrecognized-paradigm-cell");

console.log("Curated weak-verb mood observer tests passed.");
