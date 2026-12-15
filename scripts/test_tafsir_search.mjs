import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findTafsirAyah, readTafsirPassage, searchTafsirPhrase } from "../library/analysis/tafsir-search.mjs";

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "tafsir-search-"));
try {
  const source = [
    "  ",
    "PageV01P003",
    "# > الآيات (البقره 97 : 98 ) <",
    "# > < <",
    "# | البقرة : ( 97 - 98 ) نص الآيات",
    "هذا نَصُّ التَّفْسِيرِ الأول.",
    "# | البقرة : ( 99 - 100 ) تتمة",
    "هذا نص التفسير الثاني."
  ].join("\n");
  fs.writeFileSync(path.join(folder, "part-01.mARkdown"), source);
  fs.writeFileSync(path.join(folder, "part-02.mARkdown"), "PageV02P010\nنَصُّ التَّفْسِيرِ الأول.");
  const entries = [
    { sourceId: "source", part: "part-01.mARkdown", line: 3, offsetCodeUnits: source.indexOf("# >"), pageMarker: "PageV01P003", surahLabel: "البقره", ayahStart: 97, ayahEnd: 98, anchorType: "explicit-ayat-heading" },
    { sourceId: "source", part: "part-01.mARkdown", line: 5, offsetCodeUnits: source.indexOf("# |"), pageMarker: "PageV01P003", surahLabel: "البقرة", ayahStart: 97, ayahEnd: 98, anchorType: "explicit-surah-range-heading" },
    { sourceId: "source", part: "part-01.mARkdown", line: 7, offsetCodeUnits: source.lastIndexOf("# |"), pageMarker: "PageV01P003", surahLabel: "البقرة", ayahStart: 99, ayahEnd: 100 },
    { sourceId: "source", part: "part-02.mARkdown", line: 2, offsetCodeUnits: 12, pageMarker: "PageV02P010", surahLabel: "المنافقين", ayahStart: 5, ayahEnd: 8 }
  ];
  const index = { schemaVersion: 1, entries };
  const found = findTafsirAyah(index, { surah: "البقرة", ayah: 98 });
  assert.equal(found.status, "found");
  assert.equal(found.matches.length, 1);
  assert.equal(found.duplicateSourceMarkersCollapsed, 1);
  assert.equal(found.matches[0].anchorType, "explicit-ayat-heading");
  const passage = readTafsirPassage(index, found.matches[0], folder);
  assert.match(passage.excerpt, /هذا نَصُّ التَّفْسِيرِ الأول/);
  assert.ok(passage.excerpt.includes("# | البقرة : ( 97 - 98 )"));
  assert.doesNotMatch(passage.excerpt, /هذا نص التفسير الثاني/);
  assert.equal(passage.sourceLocator.pageMarker, "PageV01P003");
  const phraseHits = searchTafsirPhrase(folder, "نص التفسير الأول");
  assert.equal(phraseHits.resultCount, 2);
  assert.equal(phraseHits.results[0].sourcePart, "part-01.mARkdown");
  assert.equal(phraseHits.results[0].sourceLocator.offsetCodeUnits, source.indexOf("نَصُّ"));
  assert.equal(phraseHits.results[0].sourceLocator.pageMarker, "PageV01P003");
  assert.match(phraseHits.results[0].matchedText, /نَصُّ التَّفْسِيرِ/);
  const limitedHits = searchTafsirPhrase(folder, "نص التفسير الأول", { maxResults: 1 });
  assert.equal(limitedHits.resultCount, 1);
  assert.equal(limitedHits.truncated, true);
  assert.throws(() => searchTafsirPhrase(folder, "ا"), /minimal dua karakter/);
  assert.equal(findTafsirAyah(index, { surah: "الفاتحة", ayah: 1 }).status, "not-indexed");
  assert.equal(findTafsirAyah(index, { surah: "المنافقون", ayah: 6 }).status, "found");
  assert.throws(() => findTafsirAyah(index, { surah: "", ayah: 1 }), /wajib diisi/);
  console.log("Tafsir ayah lookup and source passage tests passed.");
} finally {
  fs.rmSync(folder, { recursive: true, force: true });
}
