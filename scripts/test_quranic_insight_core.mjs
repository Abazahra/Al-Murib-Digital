import assert from "node:assert/strict";
import { validateSurahMetadata, validateAyahEditionResponse, buildAyahContext } from "../quranic-insight/core.mjs";

const surahs = Array.from({length:114}, (_,i)=>({number:i+1,ayahCount:i===0?7:3,arabicName:"سورة "+(i+1)}));
assert.equal(validateSurahMetadata({schemaVersion:1,surahs}).length,114);
assert.throws(()=>validateSurahMetadata({schemaVersion:1,surahs:surahs.slice(1)}),/114/);
assert.throws(()=>validateSurahMetadata({schemaVersion:1,surahs:surahs.map((s,i)=>i===1?{...s,number:1}:s)}),/duplikat/);

const response = {code:200,data:[
 {surah:{number:1},ayahs:[{number:1,numberInSurah:1,text:"بِسْمِ اللَّهِ"},{number:2,numberInSurah:2,text:"الْحَمْدُ"}]},
 {surah:{number:1},ayahs:[{number:1,numberInSurah:1,text:"Dengan nama Allah"},{number:2,numberInSurah:2,text:"Segala puji"}]}
]};
const ayahs=validateAyahEditionResponse(response,1);
assert.equal(ayahs.length,2);
assert.equal(ayahs[0].translation,"Dengan nama Allah");
assert.throws(()=>validateAyahEditionResponse({...response,code:500},1),/format/);
assert.throws(()=>validateAyahEditionResponse(response,2),/tidak cocok/);
const context=buildAyahContext(ayahs,1,3);
assert.equal(context.length,2);
assert.equal(context[0].isFocus,true);
assert.equal(context[1].isFocus,false);
assert.throws(()=>buildAyahContext(ayahs,9,1),/tidak ditemukan/);
console.log("Qur'anic Insight core tests passed.");

import { validateTafsirVerseIndex, findTafsirAyahInIndex, extractTafsirPassage, validateQurtubiVerseIndex, findQurtubiAyahInIndex, extractQurtubiPassage } from "../quranic-insight/core.mjs";
const source = "# > الآيات (الفاتحة 1) <\nتفسير البسملة\nPageV01P002\n# > الآيات (الفاتحة 2) <\nتفسير الحمد";
const entry1 = {sourceId:"0774IbnKathir.TafsirQuran.JK000161-ara2",part:"part-01.mARkdown",line:1,offsetCodeUnits:0,pageMarker:"PageV01P001",surahLabel:"الفاتحة",ayahStart:1,ayahEnd:1,anchorType:"explicit-ayat-heading",verification:"explicit-source-heading"};
const entry2 = {...entry1,line:4,offsetCodeUnits:source.indexOf("# > الآيات (الفاتحة 2) <"),ayahStart:2,ayahEnd:2};
const mockIndex = {schemaVersion:1,source:{id:"0774IbnKathir.TafsirQuran.JK000161-ara2"},parts:Array.from({length:18},(_,i)=>({name:`part-${String(i+1).padStart(2,"0")}.mARkdown`})),coverage:{parts:18,unresolvedAnchorCandidates:0},entries:[entry1,entry2]};
assert.equal(validateTafsirVerseIndex(mockIndex),mockIndex);
assert.equal(findTafsirAyahInIndex(mockIndex,{surahArabicName:"الفَاتِحَة",ayahNumber:1}).matches.length,1);
assert.equal(findTafsirAyahInIndex(mockIndex,{surahArabicName:"الفاتحة",ayahNumber:3}).status,"not-indexed");
const passage=extractTafsirPassage(mockIndex,entry1,source);
assert.match(passage.excerpt,/تفسير البسملة/);
assert.equal(passage.ayahRange.start,1);
assert.throws(()=>extractTafsirPassage(mockIndex,entry1,"teks lain"),/Offset lokasi/);
console.log("Qur'anic Insight Tafsir bridge tests passed.");


import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, "..");
const realIndex = JSON.parse(readFileSync(resolve(repoRoot, "library/index/tafsir/ibn-kathir/verse-index.json"), "utf8"));
const realMetadata = JSON.parse(readFileSync(resolve(repoRoot, "library/analysis/data/tanzil-surah-metadata-v1.json"), "utf8"));
validateTafsirVerseIndex(realIndex);
assert.equal(realIndex.entries.length, realIndex.coverage.indexedAnchors);

const realSources = new Map();
for (const part of realIndex.parts) {
  const sourceText = readFileSync(resolve(repoRoot, "library/tafsir/ibn-kathir", part.name), "utf8");
  assert.equal(sourceText.length, part.characters, `Source length mismatch: ${part.name}`);
  realSources.set(part.name, sourceText);
}
for (const entry of realIndex.entries) {
  const sourceText = realSources.get(entry.part);
  assert.ok(sourceText, `Missing source part: ${entry.part}`);
  assert.ok(sourceText.slice(entry.offsetCodeUnits).startsWith("#"), `Invalid source offset: ${entry.part} line ${entry.line}`);
  assert.equal(sourceText.slice(0, entry.offsetCodeUnits).split("\n").length, entry.line,
    `Source line mismatch: ${entry.part} line ${entry.line}`);
}
for (const [surahNumber, ayahNumber] of [[1,1],[1,7],[2,1],[2,255],[112,1],[114,1],[114,6]]) {
  const surah = realMetadata.surahs.find(item => item.number === surahNumber);
  const found = findTafsirAyahInIndex(realIndex, { surahArabicName: surah.arabicName, ayahNumber });
  assert.ok(found.matches.length > 0, `Expected indexed source for ${surahNumber}:${ayahNumber}`);
  const match = found.matches[0];
  const passage = extractTafsirPassage(realIndex, match, realSources.get(match.part));
  assert.ok(passage.excerpt.startsWith("#"), `Extracted passage must begin at source heading: ${surahNumber}:${ayahNumber}`);
}
console.log(`Real Ibn Kathir source integration passed: ${realIndex.entries.length} anchors across ${realIndex.parts.length} parts.`);


const qurtubiIndex = JSON.parse(readFileSync(resolve(repoRoot, "library/index/tafsir/al-qurtubi/verse-index.json"), "utf8"));
validateQurtubiVerseIndex(qurtubiIndex);
assert.equal(qurtubiIndex.entries.length, qurtubiIndex.coverage.indexedAnchors);
assert.equal(qurtubiIndex.coverage.unresolvedAnchorCandidates, 0);
assert.equal(qurtubiIndex.coverage.pageMarkers, 0);
assert.equal(qurtubiIndex.parts.length, 28);
const qurtubiSources = new Map();
for (const part of qurtubiIndex.parts) {
  const sourceText = readFileSync(resolve(repoRoot, "library/tafsir/al-qurtubi", part.name), "utf8");
  assert.equal(sourceText.length, part.characters, `Qurtubi source length mismatch: ${part.name}`);
  qurtubiSources.set(part.name, sourceText);
}
for (const entry of qurtubiIndex.entries) {
  const sourceText = qurtubiSources.get(entry.part);
  assert.ok(sourceText, `Missing Qurtubi source part: ${entry.part}`);
  assert.ok(sourceText.slice(entry.offsetCodeUnits).startsWith("### || ["), `Invalid Qurtubi offset: ${entry.part} line ${entry.line}`);
  assert.equal(sourceText.slice(0, entry.offsetCodeUnits).split("\n").length, entry.line,
    `Qurtubi source line mismatch: ${entry.part} line ${entry.line}`);
}
for (const [surahNumber, ayahNumber] of [[1,1],[2,1],[2,255],[3,18],[18,1],[36,1],[67,1],[112,1],[114,6]]) {
  const found = findQurtubiAyahInIndex(qurtubiIndex, { surahNumber, ayahNumber });
  assert.ok(found.matches.length > 0, `Expected Qurtubi source for ${surahNumber}:${ayahNumber}`);
  const match = found.matches[0];
  const passage = extractQurtubiPassage(qurtubiIndex, match, qurtubiSources.get(match.part));
  assert.ok(passage.excerpt.startsWith("### || ["), `Qurtubi excerpt must begin at explicit heading: ${surahNumber}:${ayahNumber}`);
  assert.equal(passage.sourceLocator.pageMarker, null);
}
console.log(`Real Qurtubi source integration passed: ${qurtubiIndex.entries.length} anchors across ${qurtubiIndex.parts.length} parts.`);

const qurtubiCoveredLoci = new Set();
for (const entry of qurtubiIndex.entries) {
  for (let ayah = entry.ayahStart; ayah <= entry.ayahEnd; ayah++) {
    qurtubiCoveredLoci.add(`${entry.surahNumber}:${ayah}`);
  }
}
const qurtubiMissingLoci = [];
for (const surah of realMetadata.surahs) {
  for (let ayah = 1; ayah <= surah.ayahCount; ayah++) {
    if (!qurtubiCoveredLoci.has(`${surah.number}:${ayah}`)) qurtubiMissingLoci.push(`${surah.number}:${ayah}`);
  }
}
assert.equal(qurtubiCoveredLoci.size, 6235);
assert.deepEqual(qurtubiMissingLoci, ["33:56"]);
console.log(`Qurtubi explicit heading ranges cover ${qurtubiCoveredLoci.size}/6236 Quran ayah loci; unindexed: ${qurtubiMissingLoci.join(", ")}.`);


import {
  validateJalalaynVerseIndex, findJalalaynAyahInIndex, extractJalalaynPassage,
  validateBaghawiChapterIndex, findBaghawiSurahChapter, extractBaghawiChapter
} from "../quranic-insight/core.mjs";

const jalalaynIndex=JSON.parse(readFileSync(resolve(repoRoot,"library/index/tafsir/al-jalalayn/verse-index.json"),"utf8"));
validateJalalaynVerseIndex(jalalaynIndex);
assert.equal(jalalaynIndex.entries.length,6214);
assert.equal(new Set(jalalaynIndex.entries.map(e=>e.surahNumber)).size,114);
const jalalaynSources=new Map();
for(const part of jalalaynIndex.parts){
  const sourceText=readFileSync(resolve(repoRoot,"library/tafsir/al-jalalayn",part.name),"utf8");
  assert.equal(sourceText.length,part.characters);
  jalalaynSources.set(part.name,sourceText);
}
for(const entry of jalalaynIndex.entries){
  const sourceText=jalalaynSources.get(entry.part);
  assert.ok(sourceText.slice(entry.offsetCodeUnits).startsWith("### || ["));
  assert.equal(sourceText.slice(0,entry.offsetCodeUnits).split("\n").length,entry.line);
}
for(const [surahNumber,ayahNumber] of [[1,1],[2,255],[18,1],[36,1],[112,1],[114,6]]){
  const found=findJalalaynAyahInIndex(jalalaynIndex,{surahNumber,ayahNumber});
  assert.ok(found.matches.length>0,"Expected Jalalayn source for "+surahNumber+":"+ayahNumber);
  const match=found.matches[0];
  const passage=extractJalalaynPassage(jalalaynIndex,match,jalalaynSources.get(match.part));
  assert.ok(passage.excerpt.startsWith("### || ["));
}
console.log("Real al-Jalalayn integration passed: "+jalalaynIndex.entries.length+" explicit headings across "+jalalaynIndex.parts.length+" parts.");

const baghawiIndex=JSON.parse(readFileSync(resolve(repoRoot,"library/index/tafsir/al-baghawi/chapter-index.json"),"utf8"));
validateBaghawiChapterIndex(baghawiIndex);
assert.equal(baghawiIndex.entries.length,111);
assert.deepEqual(baghawiIndex.missingSurahs,[5,33,64]);
assert.equal(baghawiIndex.unresolvedHeadings.length,0);
const baghawiSources=new Map();
for(const part of baghawiIndex.parts){
  const sourceText=readFileSync(resolve(repoRoot,"library/tafsir/al-baghawi",part.name),"utf8");
  assert.equal(sourceText.length,part.characters);
  baghawiSources.set(part.name,sourceText);
}
for(const entry of baghawiIndex.entries){
  const sourceText=baghawiSources.get(entry.part);
  assert.ok(sourceText.slice(entry.offsetCodeUnits).startsWith("### | سورة"));
  assert.equal(sourceText.slice(0,entry.offsetCodeUnits).split("\n").length,entry.line);
}
for(const surahNumber of [1,2,6,15,36,67,112,114]){
  const match=findBaghawiSurahChapter(baghawiIndex,surahNumber);
  assert.ok(match,"Expected Baghawi chapter for surah "+surahNumber);
  const passage=extractBaghawiChapter(baghawiIndex,match,baghawiSources.get(match.part));
  assert.ok(passage.excerpt.startsWith("### | سورة"));
  assert.equal(passage.chapterOrdinal,match.chapterOrdinal);
}
for(const missing of [5,33,64])assert.equal(findBaghawiSurahChapter(baghawiIndex,missing),null);
console.log("Real al-Baghawi integration passed: "+baghawiIndex.entries.length+" explicit surah chapters; missing surahs "+baghawiIndex.missingSurahs.join(", ")+".");
