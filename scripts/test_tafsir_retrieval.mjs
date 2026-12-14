import test from "node:test";
import assert from "node:assert/strict";
import { normalizeArabic, tokenizeArabic } from "../library/index/tafsir/reader.mjs";

test("normalisasi menghapus harakat dan menyatukan bentuk alif", () => {
  assert.equal(normalizeArabic("إِنَّ اللَّهَ"), "ان الله");
});
test("tokenisasi membuang duplikasi dan token satu huruf", () => {
  assert.deepEqual(tokenizeArabic("الله الله رب"), ["الله", "رب"]);
});
