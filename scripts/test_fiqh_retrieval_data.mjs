import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import assert from "node:assert/strict";
import { normalizeArabic, tokenizeArabic } from "../library/index/fiqh/reader.mjs";

const root = new URL("../", import.meta.url);
const readJson = (path) => JSON.parse(readFileSync(new URL(path, root), "utf8"));
const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const catalog = readJson("library/index/fiqh/catalog.json");
const testTerms = ["بيع", "ربا", "صلاة", "طلاق", "زكاة"];
let verified = 0;

for (const metadata of catalog.books.filter((book) => book.search_ready && book.reader_ready)) {
  const slug = metadata.slug;
  const chunkPackage = JSON.parse(gunzipSync(readFileSync(new URL(`library/index/fiqh/${slug}/chunks.json.gz`, root))));
  const searchPackage = JSON.parse(gunzipSync(readFileSync(new URL(`library/index/fiqh/${slug}/search-index.json.gz`, root))));
  assert.equal(chunkPackage.book_id, metadata.book_id);
  assert.equal(searchPackage.book_id, metadata.book_id);
  assert.equal(chunkPackage.source_checksum_sha256, metadata.source_checksum_sha256);
  assert.equal(searchPackage.source_checksum_sha256, metadata.source_checksum_sha256);
  assert.equal(chunkPackage.chunks.length, metadata.chunk_count);

  const terms = searchPackage.terms;
  let bookHits = 0;
  for (const term of testTerms) {
    const ids = terms[normalizeArabic(term)] || [];
    if (!ids.length) continue;
    const chunk = chunkPackage.chunks[ids[0]];
    assert.ok(chunk, `${slug}: index points to missing chunk for ${term}`);
    const part = metadata.reader_source_parts.find((item) => item.part === chunk.part);
    assert.ok(part, `${slug}: missing source part metadata`);
    const source = readFileSync(new URL(part.path, root));
    assert.equal(source.byteLength, part.bytes, `${slug}: source part byte length mismatch`);
    assert.equal(digest(source), part.sha256, `${slug}: source part checksum mismatch`);
    const excerpt = source.subarray(chunk.start_byte, chunk.end_byte);
    assert.equal(digest(excerpt), chunk.text_sha256, `${slug}: excerpt checksum mismatch for ${term}`);
    const excerptText = new TextDecoder("utf-8", { fatal: true }).decode(excerpt);
    assert.ok(excerptText.length > 0);
    assert.ok(
      tokenizeArabic(excerptText).includes(normalizeArabic(term)),
      `${slug}: retrieved excerpt does not contain indexed query term ${term}`
    );
    bookHits++;
    verified++;
  }
  assert.ok(bookHits > 0, `${slug}: no sample fiqh term found in the actual search index`);
  console.log(`PASS ${slug}: catalog, compressed indexes, ${bookHits} query-term excerpts, source parts and excerpt checksums verified.`);
}
const expectedChecks = catalog.books.filter((book) => book.search_ready && book.reader_ready).length * testTerms.length;
assert.equal(verified, expectedChecks);
console.log(`PASS: ${verified} original excerpts verified across indexed fiqh books.`);
