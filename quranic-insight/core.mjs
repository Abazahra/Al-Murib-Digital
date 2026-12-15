export function validateSurahMetadata(data) {
  if (!data || data.schemaVersion !== 1 || !Array.isArray(data.surahs)) {
    throw new TypeError("Metadata surah tidak valid atau skemanya tidak didukung.");
  }
  if (data.surahs.length !== 114) throw new Error("Metadata harus memuat 114 surah.");
  const seen = new Set();
  for (const s of data.surahs) {
    if (!Number.isInteger(s.number) || s.number < 1 || s.number > 114 ||
        !Number.isInteger(s.ayahCount) || s.ayahCount < 1 ||
        typeof s.arabicName !== "string" || !s.arabicName.trim()) {
      throw new Error("Ditemukan metadata surah yang tidak lengkap.");
    }
    if (seen.has(s.number)) throw new Error("Nomor surah duplikat.");
    seen.add(s.number);
  }
  for (let n = 1; n <= 114; n++) if (!seen.has(n)) throw new Error("Nomor surah hilang: " + n);
  return data.surahs.slice().sort((a,b) => a.number - b.number);
}

export function validateAyahEditionResponse(json, expectedSurah) {
  if (!json || json.code !== 200 || !Array.isArray(json.data) || json.data.length !== 2) {
    throw new Error("Respons teks Al-Qur'an tidak sesuai format sumber.");
  }
  const [arabic, translation] = json.data;
  for (const item of [arabic, translation]) {
    if (!item || !Array.isArray(item.ayahs) || !item.surah || item.surah.number !== expectedSurah) {
      throw new Error("Data ayat tidak cocok dengan surah yang diminta.");
    }
  }
  if (arabic.ayahs.length !== translation.ayahs.length || !arabic.ayahs.length) {
    throw new Error("Jumlah ayat Arab dan terjemahan tidak sama.");
  }
  const translatedByNumber = new Map(translation.ayahs.map(a => [a.numberInSurah, a]));
  return arabic.ayahs.map(a => {
    const t = translatedByNumber.get(a.numberInSurah);
    if (!t || typeof a.text !== "string" || typeof t.text !== "string") {
      throw new Error("Pasangan teks Arab dan terjemahan tidak lengkap.");
    }
    return { number: a.numberInSurah, arabic: a.text, translation: t.text, globalNumber: a.number };
  });
}

export function buildAyahContext(ayahs, focusNumber, radius) {
  if (!Array.isArray(ayahs) || !Number.isInteger(focusNumber) || !Number.isInteger(radius) || radius < 0) {
    throw new TypeError("Parameter konteks ayat tidak valid.");
  }
  const focusIndex = ayahs.findIndex(a => a.number === focusNumber);
  if (focusIndex < 0) throw new RangeError("Nomor ayat tidak ditemukan dalam data surah.");
  return ayahs.slice(Math.max(0, focusIndex-radius), Math.min(ayahs.length, focusIndex+radius+1))
    .map(a => ({ ...a, isFocus: a.number === focusNumber }));
}


function normalizeTafsirSurah(value) {
  return String(value ?? "")
    .normalize("NFC")
    .replace(/[\u064B-\u065F\u0670\u0640]/gu, "")
    .replace(/[أإآٱ]/gu, "ا")
    .replace(/ؤ/gu, "و")
    .replace(/ئ/gu, "ي")
    .replace(/ة/gu, "ه")
    .replace(/\s+/gu, " ")
    .trim();
}

export function validateTafsirVerseIndex(index) {
  if (!index || index.schemaVersion !== 1 || !Array.isArray(index.entries) ||
      !Array.isArray(index.parts) || index.source?.id !== "0774IbnKathir.TafsirQuran.JK000161-ara2") {
    throw new TypeError("Indeks Tafsir Ibn Kathir tidak valid atau tidak didukung.");
  }
  if (index.parts.length !== 18 || index.coverage?.parts !== 18 ||
      index.coverage?.unresolvedAnchorCandidates !== 0) {
    throw new Error("Indeks tafsir belum mencakup seluruh bagian atau masih memiliki penanda belum terpetakan.");
  }
  for (const entry of index.entries) {
    if (!/^part-\d{2}\.mARkdown$/.test(entry.part) ||
        !Number.isInteger(entry.offsetCodeUnits) || entry.offsetCodeUnits < 0 ||
        !Number.isInteger(entry.line) || entry.line < 1 ||
        !Number.isInteger(entry.ayahStart) || !Number.isInteger(entry.ayahEnd) ||
        entry.ayahStart < 1 || entry.ayahEnd < entry.ayahStart ||
        typeof entry.surahLabel !== "string" || !entry.surahLabel.trim()) {
      throw new Error("Ditemukan entri lokasi tafsir yang tidak lengkap.");
    }
  }
  return index;
}

export function findTafsirAyahInIndex(index, { surahArabicName, ayahNumber }) {
  validateTafsirVerseIndex(index);
  if (!String(surahArabicName ?? "").trim() || !Number.isInteger(ayahNumber) || ayahNumber < 1) {
    throw new TypeError("Nama surah Arab dan nomor ayat tidak valid.");
  }
  const wanted = normalizeTafsirSurah(surahArabicName);
  const candidates = index.entries.filter(entry =>
    normalizeTafsirSurah(entry.surahLabel) === wanted &&
    ayahNumber >= entry.ayahStart && ayahNumber <= entry.ayahEnd
  );
  const byLocus = new Map();
  for (const entry of candidates) {
    const key = [entry.part, normalizeTafsirSurah(entry.surahLabel), entry.ayahStart, entry.ayahEnd].join("|");
    const previous = byLocus.get(key);
    const rank = item => item.anchorType === "explicit-ayat-heading" ? 0 : 1;
    if (!previous || rank(entry) < rank(previous)) byLocus.set(key, entry);
  }
  const matches = [...byLocus.values()].sort((a,b) =>
    a.part.localeCompare(b.part) || a.offsetCodeUnits-b.offsetCodeUnits
  );
  return { status: matches.length === 0 ? "not-indexed" : matches.length === 1 ? "found" : "multiple-matches", matches };
}

export function extractTafsirPassage(index, match, sourceText, { maxCharacters = 16000 } = {}) {
  validateTafsirVerseIndex(index);
  if (!index.entries.includes(match)) throw new Error("Lokasi tidak berasal dari indeks tafsir ini.");
  if (typeof sourceText !== "string" || !Number.isInteger(maxCharacters) || maxCharacters < 1) {
    throw new TypeError("Teks sumber atau batas kutipan tidak valid.");
  }
  if (match.offsetCodeUnits >= sourceText.length || !sourceText.slice(match.offsetCodeUnits).startsWith("#")) {
    throw new Error("Offset lokasi tidak cocok dengan teks sumber; kutipan dibatalkan.");
  }
  const sameLocus = entry =>
    entry.part === match.part &&
    normalizeTafsirSurah(entry.surahLabel) === normalizeTafsirSurah(match.surahLabel) &&
    entry.ayahStart === match.ayahStart && entry.ayahEnd === match.ayahEnd;
  const next = index.entries
    .filter(entry => entry.part === match.part && entry.offsetCodeUnits > match.offsetCodeUnits && !sameLocus(entry))
    .sort((a,b)=>a.offsetCodeUnits-b.offsetCodeUnits)[0];
  const end = next ? next.offsetCodeUnits : sourceText.length;
  const passage = sourceText.slice(match.offsetCodeUnits, Math.min(end, match.offsetCodeUnits+maxCharacters)).trim();
  const pageMarkers = [...sourceText.slice(0,match.offsetCodeUnits).matchAll(/PageV\d+P\d+/gu)];
  const actualPage = pageMarkers.length ? pageMarkers.at(-1)[0] : null;
  return {
    sourceId: match.sourceId,
    sourcePart: match.part,
    sourceLocator: { line: match.line, pageMarker: actualPage },
    surahLabel: match.surahLabel,
    ayahRange: { start: match.ayahStart, end: match.ayahEnd },
    excerpt: passage,
    truncated: match.offsetCodeUnits+maxCharacters < end,
    verification: "explicit-source-heading; quotation-and-semantic-match-review-required"
  };
}


export function validateQurtubiVerseIndex(index) {
  if (!index || index.schemaVersion !== 1 || !Array.isArray(index.entries) ||
      !Array.isArray(index.parts) ||
      index.source?.id !== "0671AbuCabdAllahQurtubi.JamicLiAhkamQuran.Tafsir01005-ara1") {
    throw new TypeError("Indeks Tafsir al-Qurtubi tidak valid atau tidak didukung.");
  }
  if (index.parts.length !== 28 || index.coverage?.parts !== 28 ||
      index.coverage?.unresolvedAnchorCandidates !== 0 || index.coverage?.pageMarkers !== 0) {
    throw new Error("Indeks al-Qurtubi belum lolos pemeriksaan struktur sumber.");
  }
  for (const entry of index.entries) {
    if (!/^part-\d{2}\.mARkdown$/.test(entry.part) ||
        !Number.isInteger(entry.offsetCodeUnits) || entry.offsetCodeUnits < 0 ||
        !Number.isInteger(entry.line) || entry.line < 1 ||
        !Number.isInteger(entry.surahNumber) || entry.surahNumber < 1 || entry.surahNumber > 114 ||
        !Number.isInteger(entry.ayahStart) || !Number.isInteger(entry.ayahEnd) ||
        entry.ayahStart < 1 || entry.ayahEnd < entry.ayahStart) {
      throw new Error("Ditemukan lokasi tafsir al-Qurtubi yang tidak lengkap.");
    }
  }
  return index;
}

export function findQurtubiAyahInIndex(index, { surahNumber, ayahNumber }) {
  validateQurtubiVerseIndex(index);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114 ||
      !Number.isInteger(ayahNumber) || ayahNumber < 1) {
    throw new TypeError("Nomor surah atau ayat untuk pencarian al-Qurtubi tidak valid.");
  }
  const matches = index.entries.filter(entry =>
    entry.surahNumber === surahNumber &&
    ayahNumber >= entry.ayahStart && ayahNumber <= entry.ayahEnd
  ).sort((a,b)=>a.part.localeCompare(b.part)||a.offsetCodeUnits-b.offsetCodeUnits);
  return { status: matches.length === 0 ? "not-indexed" : matches.length === 1 ? "found" : "multiple-matches", matches };
}

export function extractQurtubiPassage(index, match, sourceText, { maxCharacters = 16000 } = {}) {
  validateQurtubiVerseIndex(index);
  if (!index.entries.includes(match)) throw new Error("Lokasi al-Qurtubi tidak berasal dari indeks ini.");
  if (typeof sourceText !== "string" || !Number.isInteger(maxCharacters) || maxCharacters < 1) {
    throw new TypeError("Teks sumber al-Qurtubi atau batas kutipan tidak valid.");
  }
  if (match.offsetCodeUnits >= sourceText.length ||
      !sourceText.slice(match.offsetCodeUnits).startsWith("### || [")) {
    throw new Error("Offset lokasi al-Qurtubi tidak cocok dengan heading sumber.");
  }
  const next = index.entries
    .filter(entry => entry.part === match.part && entry.offsetCodeUnits > match.offsetCodeUnits)
    .sort((a,b)=>a.offsetCodeUnits-b.offsetCodeUnits)[0];
  const end = next ? next.offsetCodeUnits : sourceText.length;
  const excerpt = sourceText.slice(match.offsetCodeUnits, Math.min(end, match.offsetCodeUnits + maxCharacters)).trim();
  return {
    sourceId: match.sourceId,
    sourcePart: match.part,
    sourceLocator: { line: match.line, pageMarker: null },
    surahNumber: match.surahNumber,
    ayahRange: { start: match.ayahStart, end: match.ayahEnd },
    excerpt,
    truncated: match.offsetCodeUnits + maxCharacters < end,
    verification: "explicit-source-heading; incomplete-source-no-edition-no-pagination; scholarly-review-required"
  };
}


export function validateTabariVerseIndex(index) {
  if (!index || index.schemaVersion !== 1 || !Array.isArray(index.entries) ||
      !Array.isArray(index.parts) ||
      index.source?.id !== "0310Tabari.JamicBayan.Tafsir01001-ara1") {
    throw new TypeError("Indeks Tafsir al-Tabari tidak valid atau tidak didukung.");
  }
  if (index.parts.length !== 39 || index.coverage?.parts !== 39 ||
      index.coverage?.unresolvedAnchorCandidates !== 0 || index.coverage?.pageMarkers !== 0) {
    throw new Error("Indeks al-Tabari belum lolos pemeriksaan struktur sumber.");
  }
  for (const entry of index.entries) {
    if (!/^part-\\d{2}\\.mARkdown$/.test(entry.part) ||
        !Number.isInteger(entry.offsetCodeUnits) || entry.offsetCodeUnits < 0 ||
        !Number.isInteger(entry.line) || entry.line < 1 ||
        !Number.isInteger(entry.surahNumber) || entry.surahNumber < 1 || entry.surahNumber > 114 ||
        !Number.isInteger(entry.ayahStart) || !Number.isInteger(entry.ayahEnd) ||
        entry.ayahStart < 1 || entry.ayahEnd < entry.ayahStart) {
      throw new Error("Ditemukan lokasi tafsir al-Tabari yang tidak lengkap.");
    }
  }
  return index;
}

export function findTabariAyahInIndex(index, { surahNumber, ayahNumber }) {
  validateTabariVerseIndex(index);
  if (!Number.isInteger(surahNumber) || surahNumber < 1 || surahNumber > 114 ||
      !Number.isInteger(ayahNumber) || ayahNumber < 1) {
    throw new TypeError("Nomor surah atau ayat untuk pencarian al-Tabari tidak valid.");
  }
  const matches = index.entries.filter(entry =>
    entry.surahNumber === surahNumber &&
    ayahNumber >= entry.ayahStart && ayahNumber <= entry.ayahEnd
  ).sort((a,b)=>a.part.localeCompare(b.part)||a.offsetCodeUnits-b.offsetCodeUnits);
  return { status: matches.length === 0 ? "not-indexed" : matches.length === 1 ? "found" : "multiple-matches", matches };
}

export function extractTabariPassage(index, match, sourceText, { maxCharacters = 16000 } = {}) {
  validateTabariVerseIndex(index);
  if (!index.entries.includes(match)) throw new Error("Lokasi al-Tabari tidak berasal dari indeks ini.");
  if (typeof sourceText !== "string" || !Number.isInteger(maxCharacters) || maxCharacters < 1) {
    throw new TypeError("Teks sumber al-Tabari atau batas kutipan tidak valid.");
  }
  if (match.offsetCodeUnits >= sourceText.length ||
      !sourceText.slice(match.offsetCodeUnits).startsWith("### || [")) {
    throw new Error("Offset lokasi al-Tabari tidak cocok dengan heading sumber.");
  }
  const next = index.entries
    .filter(entry => entry.part === match.part && entry.offsetCodeUnits > match.offsetCodeUnits)
    .sort((a,b)=>a.offsetCodeUnits-b.offsetCodeUnits)[0];
  const end = next ? next.offsetCodeUnits : sourceText.length;
  const excerpt = sourceText.slice(match.offsetCodeUnits, Math.min(end, match.offsetCodeUnits + maxCharacters)).trim();
  return {
    sourceId: match.sourceId, sourcePart: match.part,
    sourceLocator: { line: match.line, pageMarker: null },
    surahNumber: match.surahNumber,
    ayahRange: { start: match.ayahStart, end: match.ayahEnd },
    excerpt, truncated: match.offsetCodeUnits + maxCharacters < end,
    verification: "explicit-source-heading; incomplete-source-no-edition-no-pagination; scholarly-review-required"
  };
}


export function validateJalalaynVerseIndex(index) {
  if (!index || index.schemaVersion!==1 || index.source?.id!=="0911Suyuti.TafsirJalalayn.Tafsir01008-ara1" ||
      !Array.isArray(index.entries) || !Array.isArray(index.parts) || !index.entries.length) {
    throw new TypeError("Indeks Tafsir al-Jalalayn tidak valid.");
  }
  for(const e of index.entries){
    if(!/^part-\\d{2}\\.mARkdown$/.test(e.part)||!Number.isInteger(e.offsetCodeUnits)||e.offsetCodeUnits<0||
       !Number.isInteger(e.line)||e.line<1||!Number.isInteger(e.surahNumber)||e.surahNumber<1||e.surahNumber>114||
       !Number.isInteger(e.ayahStart)||!Number.isInteger(e.ayahEnd)||e.ayahStart<1||e.ayahEnd<e.ayahStart)
      throw new Error("Lokasi al-Jalalayn tidak lengkap.");
  }
  return index;
}
export function findJalalaynAyahInIndex(index,{surahNumber,ayahNumber}){
  validateJalalaynVerseIndex(index);
  const matches=index.entries.filter(e=>e.surahNumber===surahNumber&&ayahNumber>=e.ayahStart&&ayahNumber<=e.ayahEnd)
    .sort((a,b)=>a.part.localeCompare(b.part)||a.offsetCodeUnits-b.offsetCodeUnits);
  return {status:matches.length===0?"not-indexed":matches.length===1?"found":"multiple-matches",matches};
}
export function extractJalalaynPassage(index,match,sourceText,{maxCharacters=12000}={}){
  validateJalalaynVerseIndex(index);
  if(!index.entries.includes(match)||typeof sourceText!=="string"||!sourceText.slice(match.offsetCodeUnits).startsWith("### || ["))
    throw new Error("Offset al-Jalalayn tidak cocok dengan heading sumber.");
  const next=index.entries.filter(e=>e.part===match.part&&e.offsetCodeUnits>match.offsetCodeUnits).sort((a,b)=>a.offsetCodeUnits-b.offsetCodeUnits)[0];
  const end=next?next.offsetCodeUnits:sourceText.length;
  return {sourceId:match.sourceId,sourcePart:match.part,sourceLocator:{line:match.line,pageMarker:null},surahNumber:match.surahNumber,
    ayahRange:{start:match.ayahStart,end:match.ayahEnd},excerpt:sourceText.slice(match.offsetCodeUnits,Math.min(end,match.offsetCodeUnits+maxCharacters)).trim(),
    truncated:match.offsetCodeUnits+maxCharacters<end,verification:"explicit-heading; incomplete-source-no-edition-no-pagination"};
}
export function validateBaghawiChapterIndex(index){
  if(!index||index.schemaVersion!==1||index.source?.id!=="0510IbnMascudBaghawi.Tafsir.Shamela0000041-ara1"||
    !Array.isArray(index.entries)||!Array.isArray(index.parts)||index.entries.length<100||index.unresolvedHeadings?.length)
    throw new TypeError("Indeks bab Tafsir al-Baghawi tidak valid atau tidak mencakup 114 bab.");
  for(const e of index.entries) if(!/^part-\\d{2}\\.mARkdown$/.test(e.part)||!Number.isInteger(e.offsetCodeUnits)||!Number.isInteger(e.chapterOrdinal)||e.chapterOrdinal<1||e.chapterOrdinal>114||!Number.isInteger(e.surahNumber)||e.surahNumber<1||e.surahNumber>114)
    throw new Error("Lokasi bab al-Baghawi tidak lengkap.");
  return index;
}
export function findBaghawiSurahChapter(index,surahNumber){
  validateBaghawiChapterIndex(index);
  if(!Number.isInteger(surahNumber)||surahNumber<1||surahNumber>114)throw new TypeError("Nomor surah tidak valid.");
  return index.entries.find(e=>e.surahNumber===surahNumber)||null;
}
export function extractBaghawiChapter(index,match,sourceText,{maxCharacters=16000}={}){
  validateBaghawiChapterIndex(index);
  if(!index.entries.includes(match)||typeof sourceText!=="string"||!sourceText.slice(match.offsetCodeUnits).startsWith("### | سورة"))
    throw new Error("Offset bab al-Baghawi tidak cocok dengan heading sumber.");
  const next=index.entries.find(e=>e.chapterOrdinal===match.chapterOrdinal+1);
  let end=sourceText.length;
  if(next&&next.part===match.part)end=next.offsetCodeUnits;
  return {sourceId:match.sourceId,sourcePart:match.part,sourceLocator:{line:match.line,pageMarker:null},chapterOrdinal:match.chapterOrdinal,
    heading:match.heading,excerpt:sourceText.slice(match.offsetCodeUnits,Math.min(end,match.offsetCodeUnits+maxCharacters)).trim(),
    truncated:match.offsetCodeUnits+maxCharacters<end,verification:"explicit-surah-heading; not an ayah-level locator"};
}
