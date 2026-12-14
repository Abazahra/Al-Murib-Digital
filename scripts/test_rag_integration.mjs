import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { normalizeArabic, tokenizeArabic } from "../library/index/fiqh/reader.mjs";
import { retrieveFiqhReferences, formatFiqhReferencesForPrompt } from "../library/rag/fiqh-retrieval.mjs";

const html = readFileSync("index.html", "utf8");
assert.match(html, /retrieveFiqhReferences\(rawText, 3\)/);
assert.match(html, /retrievedSourcesPanel/);
assert.match(html, /retrievalNote/);
assert.match(html, /KUTIPAN ASLI \(ARAB GUNDUL\)/);
assert.match(html, /Penanda halaman sumber/);
assert.match(html, /Detail verifikasi sumber/);
assert.doesNotMatch(html, /Buka sumber digital|Buka sumber OpenITI/, "Direct links to raw GitHub/OpenITI files must stay hidden in the reader UI.");
assert.match(html, /Sumber teks: /);
assert.match(html, /Detail verifikasi sumber/);
assert.match(html, /ID sumber: /);
assert.match(html, /retrievalSearched/);
assert.ok(html.includes("Pencarian telah dilakukan, tetapi tidak ditemukan kutipan yang memenuhi kecocokan sumber."), "No-match state must be explicit and must not fabricate quotations.");
assert.match(html, /nilai relevansi setiap kutipan terhadap pertanyaan secara substantif/);
assert.match(html, /jangan menyatukan pendapat atau menyimpulkan adanya perbedaan mazhab tanpa bukti/);
assert.match(html, /analysisData\.retrievedSources = fiqhRetrieval\.references/);
assert.match(html, /\$\{fiqhPromptContext\}/);

assert.equal(normalizeArabic("إجارة"), normalizeArabic("اجارة"));
assert.ok(tokenizeArabic("بيع المرابحة").includes("بيع"));
assert.equal(typeof retrieveFiqhReferences, "function");
assert.equal(typeof formatFiqhReferencesForPrompt, "function");

console.log("PASS: RAG module imports; Arabic normalization and analysis/source UI hooks are present.");
