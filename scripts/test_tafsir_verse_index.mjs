import assert from "node:assert/strict";
import { parseTafsirAnchors } from "../library/analysis/tafsir-verse-index.mjs";

const sample = [
  "PageV01P003",
  "# > الآيات (البقره 97 : 98 ) <",
  "نص التفسير",
  "# | البقرة : ( 97 - 98 ) قل من كان",
  "# > الآيات (الفاتحة 1)",
  "# | الفاتحة : ( 2 ) الحمد لله",
  "# > الآيات (نص غير lengkap)",
  ""
].join("\n");
const parsed = parseTafsirAnchors(sample, "part-01.mARkdown");
assert.equal(parsed.entries.length, 4);
assert.equal(parsed.entries[0].surahLabel, "البقره");
assert.equal(parsed.entries[0].ayahStart, 97);
assert.equal(parsed.entries[0].ayahEnd, 98);
assert.equal(parsed.entries[0].pageMarker, "PageV01P003");
assert.equal(parsed.entries[0].line, 2);
assert.equal(parsed.entries[1].anchorType, "explicit-surah-range-heading");
assert.equal(parsed.entries[2].surahLabel, "الفاتحة");
assert.equal(parsed.entries[2].ayahStart, 1);
assert.equal(parsed.entries[2].ayahEnd, 1);
assert.equal(parsed.entries[3].ayahStart, 2);
assert.equal(parsed.entries[3].ayahEnd, 2);
assert.equal(parsed.unresolved.length, 1);
assert.equal(parsed.unresolved[0].reason, "unrecognized-anchor-format");
assert.equal(parsed.entries[0].verification, "explicit-source-heading");
console.log("Tafsir explicit-heading index parser tests passed.");
