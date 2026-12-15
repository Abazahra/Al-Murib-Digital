import assert from "node:assert/strict";
import path from "node:path";
import { buildTafsirIndex } from "../library/analysis/tafsir-verse-index.mjs";
import { findTafsirAyah, readTafsirPassage } from "../library/analysis/tafsir-search.mjs";

const root = process.cwd();
const sourceFolder = path.join(root, "library/tafsir/ibn-kathir");
const index = buildTafsirIndex(sourceFolder);
assert.equal(index.unresolved.length, 0);

const wantedLabels = ["الفاتحة", "البقرة", "الأنعام", "القصص", "الحشر", "المدثر"];
const normalize = value => String(value).replace(/[\\u064B-\\u065F\\u0670\\u0640]/gu, "")
  .replace(/[أإآٱ]/gu, "ا").replace(/ة/gu, "ه").replace(/\\s+/gu, " ").trim();
const samples = [];
for (const wanted of wantedLabels) {
  const candidate = index.entries.find(entry => normalize(entry.surahLabel) === normalize(wanted));
  if (!candidate) continue;
  const lookup = findTafsirAyah(index, { surah: wanted, ayah: candidate.ayahStart });
  assert.ok(lookup.status === "found" || lookup.status === "multiple-matches",
    "Lookup gagal untuk " + wanted + " ayat " + candidate.ayahStart);
  assert.ok(lookup.matches.length >= 1);
  const passage = readTafsirPassage(index, lookup.matches[0], sourceFolder, { maxCharacters: 2500 });
  assert.ok(passage.excerpt.startsWith("#"), "Kutipan tidak dimulai dari heading sumber");
  assert.ok(passage.excerpt.includes("الآيات") || passage.excerpt.includes("|"),
    "Heading ayat tidak ditemukan dalam kutipan");
  assert.ok(passage.excerpt.length > 100, "Kutipan terlalu pendek");
  assert.equal(passage.sourcePart, candidate.part);
  assert.equal(passage.ayahRange.start, candidate.ayahStart);
  samples.push({ surah: wanted, ayah: candidate.ayahStart, part: candidate.part,
    line: candidate.line, excerptCharacters: passage.excerpt.length });
}
assert.ok(samples.length >= 4, "Sampel lintas surah kurang dari empat: " + samples.length);
console.log("TAFSIR REAL-SOURCE LOOKUP SAMPLES");
console.log(JSON.stringify({ sampledSurahs: samples.length, samples,
  note: "Uji retrieval dan batas kutipan sumber; bukan verifikasi semantik ayat atau ketepatan tafsir." }, null, 2));
