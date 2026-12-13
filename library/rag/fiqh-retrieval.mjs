import { loadFiqhCatalog, loadFiqhBook, readFiqhChunk, tokenizeArabic, normalizeArabic } from "../index/fiqh/reader.mjs";

let catalogPromise;
const bookPromises = new Map();

async function getCatalog() {
  if (!catalogPromise) catalogPromise = loadFiqhCatalog().catch((error) => { catalogPromise = undefined; throw error; });
  return catalogPromise;
}

async function getBook(bookId, state) {
  if (!bookPromises.has(bookId)) {
    bookPromises.set(bookId, loadFiqhBook(bookId, state).catch((error) => { bookPromises.delete(bookId); throw error; }));
  }
  return bookPromises.get(bookId);
}

const FIQH_HINTS = new Set([
  "بيع","البيع","شراء","الشراء","ثمن","الثمن","ربا","الربا","دين","الدين","قرض","القرض","زكاة","الزكاة","صلاة","الصلاة","صوم","الصوم","صيام","الصيام","حج","الحج","طلاق","الطلاق",
  "نكاح","النكاح","زواج","الزواج","ميراث","الميراث","إرث","الإرث","وضوء","الوضوء","طهارة","الطهارة","نجاسة","النجاسة","مسح","المسح","غسل","الغسل","سجود","السجود","صيام",
  "كفارة","الكفارة","وقف","الوقف","وصية","الوصية","رهن","الرهن","إجارة","الإجارة","شركة","الشركة","شفعة","الشفعة","حد","الحد","قصاص","القصاص","دية","الدية",
  "حلال","الحلال","حرام","الحرام","واجب","الواجب","فرض","الفرض","مكروه","المكروه","مباح","المباح","فسخ","الفسخ","عدة","العدة","نفقة","النفقة","رضاع","الرضاع"
].map(normalizeArabic));

const INDONESIAN_FIQH_ALIASES = [
  { terms: ["jual beli", "jual-beli", "perdagangan", "transaksi jual beli", "akad jual beli"], arabic: "بيع" },
  { terms: ["riba", "bunga pinjaman", "bunga utang", "tambahan utang"], arabic: "ربا" },
  { terms: ["utang", "hutang", "pinjaman", "qard", "qardh"], arabic: "قرض" },
  { terms: ["sewa", "sewa menyewa", "ijarah"], arabic: "إجارة" },
  { terms: ["pernikahan", "perkawinan", "nikah"], arabic: "نكاح" },
  { terms: ["perceraian", "talak"], arabic: "طلاق" },
  { terms: ["zakat"], arabic: "زكاة" },
  { terms: ["shalat", "salat"], arabic: "صلاة" },
  { terms: ["puasa"], arabic: "صوم" },
  { terms: ["waris", "warisan"], arabic: "ميراث" },
  { terms: ["wakaf"], arabic: "وقف" },
  { terms: ["wasiat"], arabic: "وصية" },
  { terms: ["gadai"], arabic: "رهن" },
];

function uniqueTerms(text) {
  const normalized = normalizeArabic(text);
  const terms = new Set(tokenizeArabic(text).filter(term => term.length >= 3 && FIQH_HINTS.has(term)));
  for (const alias of INDONESIAN_FIQH_ALIASES) {
    if (alias.terms.some(term => normalized.includes(normalizeArabic(term)))) {
      terms.add(normalizeArabic(alias.arabic));
    }
  }
  return [...terms].slice(0, 8);
}

export async function retrieveFiqhReferences(query, maxResults = 3) {
  const terms = uniqueTerms(query);
  if (!terms.some(term => FIQH_HINTS.has(term))) {
    return { searched: false, references: [], note: "Pertanyaan tidak terdeteksi sebagai persoalan fikih; pencarian kitab fikih dilewati agar rujukan tidak dipaksakan." };
  }

  const state = await getCatalog();
  const books = state.catalog.books.filter(book => book.search_ready && book.reader_ready);
  const loaded = await Promise.all(books.map(async metadata => {
    try {
    const book = await getBook(metadata.book_id, state);
    const scored = new Map();
    for (const term of terms) {
      const hits = book.terms[term] || [];
      for (const id of hits) scored.set(id, (scored.get(id) || 0) + 1);
    }
    const candidates = [...scored.entries()]
      .filter(([, score]) => score > 0)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 2);
    return { book, candidates };
    } catch (error) {
      console.warn("Indeks kitab dilewati karena gagal dimuat atau diverifikasi:", metadata.book_id, error);
      return null;
    }
  }));

  // Ambil paling banyak satu kutipan terbaik dari setiap kitab agar hasil tidak didominasi satu mazhab.
  const ranked = loaded.filter(Boolean).flatMap(({ book, candidates }) =>
    candidates.slice(0, 1).map(([id, score]) => ({ book, chunk: book.chunks[id], score }))
  ).sort((a, b) => b.score - a.score).slice(0, maxResults);

  const references = [];
  for (const item of ranked) {
    try {
      const quote = await readFiqhChunk(item.book, item.chunk);
      references.push({
        book: item.book.metadata.title_id,
        titleArabic: item.book.metadata.title_ar,
        author: item.book.metadata.author,
        madhhab: item.book.metadata.madhhab || "Belum ditetapkan dalam metadata",
        source: item.book.metadata.source_name,
        license: item.book.metadata.license,
        heading: item.chunk.heading || "Judul bagian tidak tercatat",
        pageMarkers: item.chunk.page_markers || [],
        quote: quote.slice(0, 2400),
        sourceFile: item.chunk.source_file,
        part: item.chunk.part,
        startByte: item.chunk.start_byte,
        endByte: item.chunk.end_byte,
        checksum: item.chunk.text_sha256,
        relevanceScore: item.score
      });
    } catch (error) {
      console.warn("Rujukan fikih dilewati karena verifikasi sumber gagal:", error);
    }
  }

  return {
    searched: true,
    references,
    note: references.length
      ? "Kutipan diambil dari bagian teks sumber yang checksum-nya diverifikasi. Hasil pencarian bersifat penunjuk sumber, bukan fatwa atau tarjih."
      : "Tidak ditemukan kutipan fikih yang cocok dalam indeks tiga kitab yang tersedia. Jangan membuat kutipan pengganti."
  };
}

export function formatFiqhReferencesForPrompt(result) {
  if (!result?.searched) return "";
  if (!result.references?.length) return "\n\nRUJUKAN FIKIH: " + result.note;
  const blocks = result.references.map((ref, i) =>
    `[RUJUKAN ${i + 1}] ${ref.book} (${ref.titleArabic}), pengarang: ${ref.author}; mazhab: ${ref.madhhab}; sumber: ${ref.source}; lisensi: ${ref.license}; bagian: ${ref.heading}; file: ${ref.sourceFile}, part ${ref.part}, byte ${ref.startByte}-${ref.endByte}, checksum kutipan: ${ref.checksum}\nKUTIPAN ASLI:\n${ref.quote}`
  );
  return "\n\nRUJUKAN KITAB FIKIH HASIL PENCARIAN (gunakan hanya bila relevan; jangan mengubah kutipan asli, jangan mengarang nomor halaman, dan bedakan kutipan dengan penjelasan AI):\n" + blocks.join("\n\n") + "\n\nCatatan: " + result.note;
}
