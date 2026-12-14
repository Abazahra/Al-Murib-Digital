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
  { terms: ["jual beli", "jual-beli", "perdagangan", "transaksi jual beli", "akad jual beli"], primary: "بيع", related: ["شراء", "ثمن", "عقد"] },
  { terms: ["riba", "bunga pinjaman", "bunga utang", "tambahan utang"], primary: "ربا", related: ["دين", "قرض"] },
  { terms: ["utang", "hutang", "pinjaman", "qard", "qardh"], primary: "قرض", related: ["دين"] },
  { terms: ["sewa", "sewa menyewa", "ijarah"], primary: "إجارة", related: ["أجرة", "كراء"] },
  { terms: ["pernikahan", "perkawinan", "nikah"], primary: "نكاح", related: ["زواج", "صداق"] },
  { terms: ["perceraian", "talak"], primary: "طلاق", related: ["عدة"] },
  { terms: ["zakat"], primary: "زكاة", related: ["مال"] },
  { terms: ["shalat", "salat"], primary: "صلاة", related: ["وضوء", "طهارة"] },
  { terms: ["puasa"], primary: "صوم", related: ["صيام"] },
  { terms: ["waris", "warisan"], primary: "ميراث", related: ["إرث", "تركة"] },
  { terms: ["wakaf"], primary: "وقف", related: ["حبس"] },
  { terms: ["wasiat"], primary: "وصية", related: ["موصى"] },
  { terms: ["gadai"], primary: "رهن", related: ["مرهون"] },
];

function extractRelevantQuote(text, primaryTerms, maxLength = 2400) {
  const forms = primaryTerms.flatMap(term => {
    const normalized = normalizeArabic(term);
    return [normalized, "ال" + normalized]
      .flatMap(value => [value, value.replace(/^ا/, "إ"), value.replace(/^ا/, "أ")]);
  });
  const positions = forms.map(form => text.indexOf(form)).filter(index => index >= 0);
  if (!positions.length) return text.slice(0, maxLength);
  const first = Math.min(...positions);
  const start = Math.max(0, first - Math.floor(maxLength * 0.3));
  const end = Math.min(text.length, start + maxLength);
  return text.slice(start, end);
}

function arabicSearchVariants(value) {
  const normalized = normalizeArabic(value);
  if (!normalized) return [];
  const variants = new Set([normalized]);
  // Search both the lexical form and the form with the Arabic definite article.
  // Do not strip ال globally: it can be meaningful in other words.
  if (normalized.startsWith("ال") && normalized.length > 2) variants.add(normalized.slice(2));
  else variants.add("ال" + normalized);
  return [...variants];
}

function queryTerms(text) {
  const normalized = normalizeArabic(text);
  const terms = new Map();
  for (const term of tokenizeArabic(text)) {
    if (term.length >= 3 && FIQH_HINTS.has(term)) terms.set(term, { weight: 3, primary: false, canonical: term });
  }
  for (const alias of INDONESIAN_FIQH_ALIASES) {
    if (alias.terms.some(term => normalized.includes(normalizeArabic(term)))) {
      const primary = normalizeArabic(alias.primary);
      for (const variant of arabicSearchVariants(primary)) {
        terms.set(variant, { weight: variant === primary ? 5 : 4, primary: true, canonical: primary });
      }
      for (const related of alias.related) {
        for (const variant of arabicSearchVariants(related)) {
          if (!terms.has(variant)) terms.set(variant, { weight: 1, primary: false, canonical: normalizeArabic(related) });
        }
      }
    }
  }
  return [...terms.entries()].slice(0, 16).map(([term, details]) => ({ term, ...details }));
}

export async function retrieveFiqhReferences(query, maxResults = 3) {
  const weightedTerms = queryTerms(query);
  const terms = weightedTerms.map(item => item.term);
  if (!terms.some(term => FIQH_HINTS.has(term))) {
    return { searched: false, references: [], note: "Pertanyaan tidak terdeteksi sebagai persoalan fikih; pencarian kitab fikih dilewati agar rujukan tidak dipaksakan." };
  }

  const state = await getCatalog();
  const books = state.catalog.books.filter(book => book.search_ready && book.reader_ready);
  const loaded = await Promise.all(books.map(async metadata => {
    try {
    const book = await getBook(metadata.book_id, state);
    const scored = new Map();
    const requiredTerms = [...new Set(weightedTerms.filter(item => item.primary).map(item => item.canonical))];
    for (const { term, weight } of weightedTerms) {
      const hits = book.terms[term] || [];
      for (const id of hits) scored.set(id, (scored.get(id) || 0) + weight);
    }
    const candidates = [...scored.entries()]
      .filter(([id, score]) => score > 0 &&
        requiredTerms.every(canonical => weightedTerms
          .filter(item => item.primary && item.canonical === canonical)
          .some(item => (book.terms[item.term] || []).includes(id))))
      .sort((a, b) => b[1] - a[1] || a[0] - b[0])
      .slice(0, 2);
    return { book, candidates };
    } catch (error) {
      console.warn("Indeks kitab dilewati karena gagal dimuat atau diverifikasi:", metadata.book_id, error);
      return null;
    }
  }));

  // Ambil paling banyak satu kutipan terbaik dari setiap kitab agar hasil tidak didominasi satu mazhab.
  const ranked = loaded.filter(Boolean).flatMap(({ book, candidates }) =>
    candidates.slice(0, 1).map(([id, score]) => ({ book, chunk: book.chunks[id], chunkId: id, score }))
  ).sort((a, b) => b.score - a.score).slice(0, maxResults);

  const references = [];
  for (const item of ranked) {
    try {
      const quote = await readFiqhChunk(item.book, item.chunk);
      const primaryTerms = weightedTerms.filter(({ primary }) => primary).map(({ canonical }) => canonical);
      const displayQuote = extractRelevantQuote(quote, primaryTerms);
      const normalizedQuote = normalizeArabic(displayQuote);
      const quoteTerms = new Set(tokenizeArabic(normalizedQuote));
      const requiredPresent = primaryTerms.every(canonical =>
        arabicSearchVariants(canonical).some(variant => quoteTerms.has(variant)));
      if (!requiredPresent) {
        console.warn("Kutipan dibuang karena istilah pokok tidak ada di teks kutipan:", item.book.metadata.book_id, weightedTerms.filter(({ primary }) => primary).map(({ canonical }) => canonical));
        continue;
      }
      references.push({
        book: item.book.metadata.title_id,
        titleArabic: item.book.metadata.title_ar,
        author: item.book.metadata.author,
        madhhab: item.book.metadata.madhhab || "Belum ditetapkan dalam metadata",
        source: item.book.metadata.source_name,
        sourceUri: item.book.metadata.source_uri || "",
        sourceUrl: item.book.metadata.source_url || "",
        license: item.book.metadata.license,
        heading: item.chunk.heading || "Judul bagian tidak tercatat",
        pageMarkers: item.chunk.page_markers || [],
        quote: displayQuote,
        sourceFile: item.chunk.source_file,
        part: item.chunk.part,
        startByte: item.chunk.start_byte,
        endByte: item.chunk.end_byte,
        checksum: item.chunk.text_sha256,
        relevanceScore: item.score,
        matchedTerms: [...new Set(weightedTerms.filter(({ term }) => (item.book.terms[term] || []).includes(item.chunkId)).map(({ canonical }) => canonical))],
        matchedIndexTerms: weightedTerms.filter(({ term }) => (item.book.terms[term] || []).includes(item.chunkId)).map(({ term }) => term),
        requiredTerms: weightedTerms.filter(({ primary }) => primary).map(({ canonical }) => canonical)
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
      : "Tidak ditemukan kutipan yang memuat istilah pokok persoalan secara langsung dalam indeks tiga kitab yang tersedia. Jangan membuat kutipan pengganti."
  };
}

export function formatFiqhReferencesForPrompt(result) {
  if (!result?.searched) return "";
  if (!result.references?.length) return "\n\nRUJUKAN FIKIH: " + result.note;
  const blocks = result.references.map((ref, i) =>
    `[RUJUKAN ${i + 1}] ${ref.book} (${ref.titleArabic}), pengarang: ${ref.author}; mazhab: ${ref.madhhab}; sumber: ${ref.source}; ID sumber: ${ref.sourceUri || "tidak tercatat"}; URL sumber: ${ref.sourceUrl || "tidak tersedia"}; lisensi: ${ref.license}; istilah pokok yang cocok: ${(ref.matchedTerms || []).join(", ")}; bentuk indeks: ${(ref.matchedIndexTerms || []).join(", ")}; bagian: ${ref.heading}; file: ${ref.sourceFile}, part ${ref.part}, byte ${ref.startByte}-${ref.endByte}, checksum kutipan: ${ref.checksum}\nKUTIPAN ASLI:\n${ref.quote}`
  );
  return "\n\nRUJUKAN KITAB FIKIH HASIL PENCARIAN (gunakan hanya bila relevan; jangan mengubah kutipan asli, jangan mengarang nomor halaman, dan bedakan kutipan dengan penjelasan AI):\n" + blocks.join("\n\n") + "\n\nCatatan: " + result.note;
}
