import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { normalizeArabic, tokenizeArabic } from "../library/index/fiqh/reader.mjs";
import { retrieveFiqhReferences, formatFiqhReferencesForPrompt } from "../library/rag/fiqh-retrieval.mjs";

const html = readFileSync("index.html", "utf8");
assert.match(html, /retrieveFiqhReferences\(rawText, 3\)/);
assert.match(html, /retrievedSourcesPanel/);
assert.match(html, /analysisData\.retrievedSources = fiqhRetrieval\.references/);
assert.match(html, /\$\{fiqhPromptContext\}/);

assert.equal(normalizeArabic("إجارة"), normalizeArabic("اجارة"));
assert.ok(tokenizeArabic("بيع المرابحة").includes("بيع"));
assert.equal(typeof retrieveFiqhReferences, "function");
assert.equal(typeof formatFiqhReferencesForPrompt, "function");

console.log("PASS: RAG module imports; Arabic normalization and analysis/source UI hooks are present.");
