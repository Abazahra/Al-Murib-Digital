import { loadTafsirCatalog, loadTafsirBook, readTafsirChunk, tokenizeArabic, normalizeArabic } from "../index/tafsir/reader.mjs";

let catalogPromise;
let bookPromise;
const BOOK_ID = "tafsir-ibn-kathir-archive-org-candidate";
const STOP = new Set(["من","في","على","الى","إلى","عن","ما","لا","لم","لن","هو","هي","هم","هذا","هذه","ذلك","الذي","التي","كان","كانت","قال","ثم","قد","إن","أن","او","أو","و","ف","ب","ل"]);

export async function retrieveTafsirReferences(query, maxResults = 2) {
  const terms = tokenizeArabic(query).filter(term => term.length >= 3 && !STOP.has(term));
  if (!terms.length) return { searched: false, references: [], note: "Tidak ada istilah Arab yang cukup spesifik untuk pencarian Tafsir." };
  if (!catalogPromise) catalogPromise = loadTafsirCatalog().catch(error => { catalogPromise = undefined; throw error; });
  const state = await catalogPromise;
  const metadata = state.catalog.books.find(book => book.book_id === BOOK_ID);
  if (!metadata) return { searched: false, references: [], note: "Katalog Tafsir Ibn Kathir tidak tersedia." };
  if (!bookPromise) bookPromise = loadTafsirBook(BOOK_ID, state).catch(error => { bookPromise = undefined; throw error; });
  const book = await bookPromise;
  const scored = new Map();
  for (const term of terms) for (const id of (book.terms[term] || [])) scored.set(id, (scored.get(id) || 0) + 1);
  const ranked = [...scored.entries()].filter(([,score]) => score >= (terms.length > 1 ? 2 : 1))
    .sort((a,b) => b[1]-a[1] || a[0]-b[0]).slice(0, Math.max(1, Math.min(3, maxResults)));
  const references = [];
  for (const [chunkId, score] of ranked) {
    const chunk = book.chunks[chunkId];
    if (!chunk) continue;
    try {
      const quote = await readTafsirChunk(book, chunk);
      const matchedTerms = terms.filter(term => (book.terms[term] || []).includes(chunkId));
      if (!matchedTerms.length) continue;
      references.push({
        title: metadata.title_id, titleArabic: metadata.title_ar, author: metadata.author,
        source: metadata.source_name, sourceUri: metadata.source_uri, sourceUrl: metadata.source_url,
        license: metadata.license, licenseUrl: metadata.license_url, attribution: metadata.attribution,
        heading: chunk.heading || "Bagian tanpa judul", pageMarkers: chunk.page_markers || [],
        quote, sourceFile: chunk.source_file, part: chunk.part, startByte: chunk.start_byte,
        endByte: chunk.end_byte, checksum: chunk.text_sha256, relevanceScore: score, matchedTerms
      });
    } catch (error) { console.warn("Kutipan Tafsir dilewati karena verifikasi gagal:", error); }
  }
  return { searched: true, references, note: references.length
    ? "Kutipan asli diambil setelah checksum sumber dan rentang byte diverifikasi. Kecocokan kata tidak otomatis membuktikan relevansi tafsir."
    : "Tidak ditemukan kutipan yang memenuhi ambang kecocokan istilah. Jangan membuat kutipan pengganti." };
}
export function formatTafsirReferencesForPrompt(result) {
  if (!result?.searched) return "";
  if (!result.references?.length) return "\n\nRUJUKAN TAFSIR IBN KATHIR: " + result.note;
  const blocks = result.references.map((ref,i) =>
    `[TAFSIR ${i+1}] ${ref.title} — ${ref.author}; sumber: ${ref.source}; ID: ${ref.sourceUri}; lisensi: ${ref.license}; bagian: ${ref.heading}; file: ${ref.sourceFile}, part ${ref.part}, byte ${ref.startByte}-${ref.endByte}; SHA-256: ${ref.checksum}; istilah cocok: ${ref.matchedTerms.join(", ")}\nKUTIPAN ASLI:\n${ref.quote}`);
  return "\n\nRUJUKAN TAFSIR IBN KATHIR (rujukan penunjuk, bukan kesimpulan otomatis; nilai relevansi isi secara substantif):\n" + blocks.join("\n\n") + "\n\nCatatan: " + result.note;
}
