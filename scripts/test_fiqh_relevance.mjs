import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { webcrypto } from "node:crypto";
import { pathToFileURL, fileURLToPath } from "node:url";
import { normalizeArabic, tokenizeArabic } from "../library/index/fiqh/reader.mjs";
import { retrieveFiqhReferences } from "../library/rag/fiqh-retrieval.mjs";

globalThis.crypto ??= webcrypto;
const originalFetch = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const url = input instanceof Request ? input.url : String(input);
  if (url.startsWith("file:")) {
    try {
      const bytes = await readFile(fileURLToPath(url));
      return new Response(bytes, { status: 200 });
    } catch {
      return new Response("Not found", { status: 404 });
    }
  }
  return originalFetch(input, init);
};

const cases = [
  { query: "Jelaskan hukum jual beli dan syarat sahnya", term: "بيع" },
  { query: "Bagaimana pembahasan riba dalam utang atau pinjaman?", term: "ربا" },
  { query: "Apa pembahasan fikih tentang sewa menyewa (ijarah)?", term: "اجارة" },
];

try {
  for (const testCase of cases) {
    const result = await retrieveFiqhReferences(testCase.query, 3);
    assert.equal(result.searched, true, "Indonesian question should activate fiqh search");
    assert.ok(result.references.length > 0, "Expected at least one source-backed citation");
    for (const ref of result.references) {
      const normalizedQuote = normalizeArabic(ref.quote);
      const termsInQuote = tokenizeArabic(normalizedQuote);
      assert.ok(
        termsInQuote.includes(normalizeArabic(testCase.term)) ||
        (testCase.term === "اجارة" && termsInQuote.includes("اجاره")),
        `Retrieved quote from ${ref.book} does not contain expected Arabic topic term ${testCase.term}`
      );
      assert.ok(ref.checksum && ref.sourceFile && ref.startByte < ref.endByte);
      const expectedTerm = normalizeArabic(testCase.term);
      const articleVariant = expectedTerm.startsWith("ال") ? expectedTerm.slice(2) : "ال" + expectedTerm;
      assert.ok(Array.isArray(ref.matchedTerms) &&
        (ref.matchedTerms.includes(expectedTerm) || ref.matchedTerms.includes(articleVariant)),
        "Retrieved result must report the canonical topic token matched in its verified index");
      assert.ok(ref.relevanceScore > 0, "Retrieved result must expose a positive weighted retrieval score");
      console.log(`PASS ${testCase.query} -> ${ref.book} / ${ref.heading}`);
    }
  }
  console.log("PASS: Indonesian questions retrieved source-verified Arabic excerpts for all sample topics.");
} finally {
  globalThis.fetch = originalFetch;
}
