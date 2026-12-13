import assert from "node:assert/strict";
import { normalizeArabic, tokenizeArabic, searchChunks } from "../library/index/fiqh/reader.mjs";

assert.equal(normalizeArabic("الطَّهَارَة"), normalizeArabic("الطهارة"));
assert.equal(normalizeArabic("إِيمَان"), normalizeArabic("ايمان"));
assert.equal(normalizeArabic("على"), normalizeArabic("علي"));
assert.deepEqual(tokenizeArabic("الطَّهَارَة والماء"), ["الطهارة", "والماء"]);

const chunks = [
  { chunk_no: 0, preview: "bab taharah" },
  { chunk_no: 1, preview: "bab salah" },
  { chunk_no: 2, preview: "bab taharah wa ma" },
];
const terms = { "الطهارة": [0, 2], "الماء": [2], "الصلاة": [1] };
assert.deepEqual(searchChunks(chunks, terms, "الطَّهَارَة الماء").map(x => x.chunk_no), [2]);
assert.deepEqual(searchChunks(chunks, terms, "الصلاة").map(x => x.chunk_no), [1]);
assert.deepEqual(searchChunks(chunks, terms, "مصطلح غير موجود"), []);
console.log("Reader module normalization and inverted-index tests passed.");
