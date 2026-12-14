import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { findTafsirAyah, readTafsirPassage } from "../library/analysis/tafsir-search.mjs";

const folder = fs.mkdtempSync(path.join(os.tmpdir(), "tafsir-search-"));
try {
  const source = [
    "PageV01P003",
    "# > الآيات (البقره 97 : 98 ) <",
    "هذا نص التفسير الأول.",
    "# | البقرة : ( 99 - 100 ) تتمة",
    "هذا نص التفسير الثاني."
  ].join("\n");
  fs.writeFileSync(path.join(folder, "part-01.mARkdown"), source);
  const entries = [
    { sourceId: "source", part: "part-01.mARkdown", line: 2, offsetCodeUnits: source.indexOf("# >"), pageMarker: "PageV01P003", surahLabel: "البقره", ayahStart: 97, ayahEnd: 98 },
    { sourceId: "source", part: "part-01.mARkdown", line: 4, offsetCodeUnits: source.indexOf("# |"), pageMarker: "PageV01P003", surahLabel: "البقرة", ayahStart: 99, ayahEnd: 100 }
  ];
  const index = { schemaVersion: 1, entries };
  const found = findTafsirAyah(index, { surah: "البقرة", ayah: 98 });
  assert.equal(found.status, "found");
  assert.equal(found.matches.length, 1);
  const passage = readTafsirPassage(index, found.matches[0], folder);
  assert.match(passage.excerpt, /هذا نص التفسير الأول/);
  assert.doesNotMatch(passage.excerpt, /هذا نص التفسير الثاني/);
  assert.equal(passage.sourceLocator.pageMarker, "PageV01P003");
  assert.equal(findTafsirAyah(index, { surah: "الفاتحة", ayah: 1 }).status, "not-indexed");
  assert.throws(() => findTafsirAyah(index, { surah: "", ayah: 1 }), /wajib diisi/);
  console.log("Tafsir ayah lookup and source passage tests passed.");
} finally {
  fs.rmSync(folder, { recursive: true, force: true });
}
