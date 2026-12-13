const DEFAULT_CATALOG_URL = new URL("./catalog.json", import.meta.url);
const partCache = new Map();

export function normalizeArabic(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/[\p{M}ـ]/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}_\u0600-\u06ff]+/gu, " ")
    .trim()
    .replace(/\s+/g, " ");
}

export function tokenizeArabic(value) {
  return [...new Set(normalizeArabic(value).match(/[\p{L}\p{N}_\u0600-\u06ff]+/gu) ?? [])]
    .filter(token => token.length >= 2);
}

export function searchChunks(chunks, terms, query, limit = 25) {
  const tokens = tokenizeArabic(query);
  if (!tokens.length) return [];
  const lists = tokens.map(token => new Set(terms[token] ?? []));
  if (lists.some(list => list.size === 0)) return [];
  lists.sort((a, b) => a.size - b.size);
  const matches = [...lists[0]].filter(id => lists.every(list => list.has(id)));
  return matches.sort((a, b) => a - b)
    .slice(0, Math.max(1, limit))
    .map(id => chunks[id])
    .filter(Boolean);
}

async function fetchGzipJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Gagal memuat indeks: " + response.status + " " + url);
  if (typeof DecompressionStream === "undefined") {
    throw new Error("Browser ini belum mendukung DecompressionStream gzip.");
  }
  const stream = response.body.pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).json();
}

async function fetchPartBytes(url) {
  const key = String(url);
  if (!partCache.has(key)) {
    partCache.set(key, (async () => {
      const response = await fetch(url);
      if (!response.ok) throw new Error("Gagal memuat berkas sumber: " + response.status);
      return await response.arrayBuffer();
    })());
  }
  return await partCache.get(key);
}

async function digestHex(bytes) {
  const digest = await crypto.subtle.digest("SHA-256", bytes);
  return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
}

export async function loadFiqhCatalog(url = DEFAULT_CATALOG_URL) {
  const response = await fetch(url);
  if (!response.ok) throw new Error("Gagal memuat katalog kitab: " + response.status);
  return { catalog: await response.json(), url: new URL(url, import.meta.url) };
}

export async function loadFiqhBook(bookId, catalogState) {
  const state = catalogState ?? await loadFiqhCatalog();
  const metadata = state.catalog.books.find(book => book.book_id === bookId);
  if (!metadata) throw new Error("Kitab tidak ditemukan dalam katalog: " + bookId);
  const [chunkPackage, searchPackage] = await Promise.all([
    fetchGzipJson(new URL(metadata.chunks_url, state.url)),
    fetchGzipJson(new URL(metadata.search_index_url, state.url)),
  ]);
  if (chunkPackage.book_id !== bookId || searchPackage.book_id !== bookId) {
    throw new Error("Identitas paket indeks tidak cocok dengan kitab yang dipilih.");
  }
  if (chunkPackage.source_checksum_sha256 !== metadata.source_checksum_sha256 ||
      searchPackage.source_checksum_sha256 !== metadata.source_checksum_sha256) {
    throw new Error("Checksum paket indeks tidak cocok dengan katalog.");
  }
  return { metadata, chunks: chunkPackage.chunks, terms: searchPackage.terms, catalogUrl: state.url };
}

export async function readFiqhChunk(book, chunk) {
  const part = book.metadata.reader_source_parts.find(item => item.part === chunk.part);
  if (!part || part.path !== chunk.source_file) throw new Error("Lokasi sumber potongan tidak cocok dengan manifest kitab.");
  const rootUrl = new URL("../../../", book.catalogUrl);
  const sourceUrl = new URL(part.path, rootUrl);
  const bytes = await fetchPartBytes(sourceUrl);
  if (bytes.byteLength !== part.bytes) throw new Error("Ukuran bagian sumber tidak cocok dengan manifest.");
  if (await digestHex(bytes) !== part.sha256) throw new Error("Checksum bagian sumber tidak cocok dengan manifest.");
  if (chunk.start_byte < 0 || chunk.end_byte > bytes.byteLength || chunk.start_byte >= chunk.end_byte) {
    throw new Error("Rentang byte potongan berada di luar bagian sumber.");
  }
  const excerpt = bytes.slice(chunk.start_byte, chunk.end_byte);
  if (await digestHex(excerpt) !== chunk.text_sha256) throw new Error("Checksum kutipan tidak cocok dengan indeks.");
  return new TextDecoder("utf-8", { fatal: true }).decode(excerpt);
}
