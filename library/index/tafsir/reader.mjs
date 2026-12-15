const DEFAULT_CATALOG_URL = new URL("./catalog.json", import.meta.url);
const partCache = new Map();

export function normalizeArabic(value) {
  return String(value ?? "").normalize("NFC").replace(/[أإآٱ]/g, "ا").replace(/ى/g, "ي")
    .replace(/[\p{M}ـ]/gu, "").toLowerCase()
    .replace(/[^\p{L}\p{N}_\u0600-\u06ff]+/gu, " ").trim().replace(/\s+/g, " ");
}
export function tokenizeArabic(value) {
  return [...new Set(normalizeArabic(value).match(/[\p{L}\p{N}_\u0600-\u06ff]+/gu) ?? [])].filter(token => token.length >= 2);
}
async function fetchGzipJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Gagal memuat indeks Tafsir: " + response.status);
  if (typeof DecompressionStream === "undefined") throw new Error("Browser belum mendukung gzip.");
  return await new Response(response.body.pipeThrough(new DecompressionStream("gzip"))).json();
}
async function fetchPartBytes(url) {
  const key = String(url);
  if (!partCache.has(key)) partCache.set(key, (async () => {
    const response = await fetch(url);
    if (!response.ok) throw new Error("Gagal memuat sumber Tafsir: " + response.status);
    return await response.arrayBuffer();
  })());
  return await partCache.get(key);
}
async function digestHex(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(v => v.toString(16).padStart(2, "0")).join("");
}
export async function loadTafsirCatalog(url = DEFAULT_CATALOG_URL) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Gagal memuat katalog Tafsir: " + response.status);
  return { catalog: await response.json(), url: new URL(url, import.meta.url) };
}
export async function loadTafsirBook(bookId, state) {
  const current = state ?? await loadTafsirCatalog();
  const metadata = current.catalog.books.find(book => book.book_id === bookId);
  if (!metadata || metadata.verification_status !== "verified_open" || metadata.search_ready !== true || metadata.reader_ready !== true) {
    throw new Error("Kitab Tafsir tidak lolos pemeriksaan katalog.");
  }
  const [chunkPackage, searchPackage] = await Promise.all([
    fetchGzipJson(new URL(metadata.chunks_url, current.url)),
    fetchGzipJson(new URL(metadata.search_index_url, current.url))
  ]);
  if (chunkPackage.book_id !== bookId || searchPackage.book_id !== bookId ||
      chunkPackage.source_checksum_sha256 !== metadata.source_checksum_sha256 ||
      searchPackage.source_checksum_sha256 !== metadata.source_checksum_sha256) {
    throw new Error("Identitas atau checksum paket indeks Tafsir tidak cocok.");
  }
  return { metadata, chunks: chunkPackage.chunks, terms: searchPackage.terms, catalogUrl: current.url };
}
export async function readTafsirChunk(book, chunk) {
  const part = book.metadata.reader_source_parts.find(item => item.part === chunk.part);
  if (!part || part.path !== chunk.source_file) throw new Error("Lokasi sumber potongan tidak cocok.");
  const sourceUrl = new URL(part.path, new URL("../../../", book.catalogUrl));
  const bytes = await fetchPartBytes(sourceUrl);
  if (bytes.byteLength !== part.bytes || await digestHex(bytes) !== part.sha256) throw new Error("Checksum bagian sumber tidak cocok.");
  if (chunk.start_byte < 0 || chunk.end_byte > bytes.byteLength || chunk.start_byte >= chunk.end_byte) throw new Error("Rentang kutipan tidak valid.");
  const excerpt = bytes.slice(chunk.start_byte, chunk.end_byte);
  if (await digestHex(excerpt) !== chunk.text_sha256) throw new Error("Checksum kutipan tidak cocok.");
  return new TextDecoder("utf-8", { fatal: true }).decode(excerpt);
}
