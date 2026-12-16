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

export async function retrieveFiqhStudy(queries, catalogState, bookId = "__all__") {
  const state = catalogState ?? await loadFiqhCatalog();
  const books = state.catalog.books.filter(b => bookId === "__all__" || b.book_id === bookId);
  const terms = [...new Set(queries.map(q => String(q).trim()).filter(q => /[\u0621-\u064a]/.test(q)))].slice(0,8);
  const coverage = [], references = [];
  for (const metadata of books) {
    const entry = {bookId:metadata.book_id,title:metadata.title_id,status:"no-match",verified:0};
    coverage.push(entry);
    try {
      const book = await loadFiqhBook(metadata.book_id,state);
      const ranked = new Map();
      for (const q of terms) {
        const exact = searchChunks(book.chunks,book.terms,q,12);
        const tokens = tokenizeArabic(q).filter(t=>book.terms[t]?.length && !["في","من","على","الى","عن","ما","هل","حكم","قال","كان","ان","الذي","التي"].includes(t));
        const fallback = exact.length ? [] : tokens.sort((a,b)=>book.terms[a].length-book.terms[b].length).slice(0,4).flatMap(t=>searchChunks(book.chunks,book.terms,t,8));
        for (const chunk of [...new Set([...exact,...fallback])]) {
        const key = chunk.source_file+":"+chunk.start_byte;
        const item = ranked.get(key) ?? {chunk,score:0};
        item.score += exact.includes(chunk)?3:1; ranked.set(key,item);
        }
      }
      for (const {chunk} of [...ranked.values()].sort((a,b)=>b.score-a.score).slice(0,3)) {
        const quote = await readFiqhChunk(book,chunk);
        references.push({bookId:metadata.book_id,title:metadata.title_id,author:metadata.author,madhhab:metadata.madhhab ?? (metadata.slug==="al-mabsut"?"hanafi":null),sourceUri:metadata.source_uri,sourceUrl:metadata.source_url,license:metadata.license,heading:chunk.heading,pageMarkers:chunk.page_markers,sourceFile:chunk.source_file,startByte:chunk.start_byte,endByte:chunk.end_byte,checksum:chunk.text_sha256,quote});
        entry.verified++;
      }
      if(entry.verified) entry.status="verified";
    } catch(error) { entry.status="error"; entry.error=String(error.message); }
  }
  return {queries:terms,coverage,references,notice:"Kecocokan pencarian bukan bukti pendapat mazhab. Periksa konteks kutipan; jangan menyimpulkan pendapat dari ketiadaan hasil."};
}
