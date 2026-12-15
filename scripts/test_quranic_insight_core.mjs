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
