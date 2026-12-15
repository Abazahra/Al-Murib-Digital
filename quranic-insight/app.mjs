import { validateSurahMetadata, validateAyahEditionResponse, buildAyahContext, validateTafsirVerseIndex, findTafsirAyahInIndex, extractTafsirPassage, validateQurtubiVerseIndex, findQurtubiAyahInIndex, extractQurtubiPassage, validateTabariVerseIndex, findTabariAyahInIndex, extractTabariPassage, validateJalalaynVerseIndex, findJalalaynAyahInIndex, extractJalalaynPassage, validateBaghawiChapterIndex, findBaghawiSurahChapter, extractBaghawiChapter } from "./core.mjs";

const $ = id => document.getElementById(id);
const state = { surahs: [], ayahs: [], selectedSurah: null };
const SURAH_META_URL = "../library/analysis/data/tanzil-surah-metadata-v1.json";
const QURAN_API = "https://api.alquran.cloud/v1";
const TAFSIR_INDEX_URL = "../library/index/tafsir/ibn-kathir/verse-index.json";
const TAFSIR_SOURCE_BASE = "../library/tafsir/ibn-kathir/";
const QURTUBI_INDEX_URL = "../library/index/tafsir/al-qurtubi/verse-index.json";
const QURTUBI_SOURCE_BASE = "../library/tafsir/al-qurtubi/";
const TABARI_INDEX_URL = "../library/index/tafsir/al-tabari/verse-index.json";
const TABARI_SOURCE_BASE = "../library/tafsir/al-tabari/";
const JALALAYN_INDEX_URL = "../library/index/tafsir/al-jalalayn/verse-index.json";
const JALALAYN_SOURCE_BASE = "../library/tafsir/al-jalalayn/";
const BAGHAWI_INDEX_URL = "../library/index/tafsir/al-baghawi/chapter-index.json";
const BAGHAWI_SOURCE_BASE = "../library/tafsir/al-baghawi/";
let tafsirIndexPromise = null;
let qurtubiIndexPromise = null;
let tabariIndexPromise = null;
let jalalaynIndexPromise = null;
let baghawiIndexPromise = null;
const tafsirPartCache = new Map();
const qurtubiPartCache = new Map();
const tabariPartCache = new Map();
const jalalaynPartCache = new Map();
const baghawiPartCache = new Map();

function setMessage(message, isError = false) {
  $("formMessage").textContent = message;
  $("formMessage").classList.toggle("error", isError);
}
function labelRevelation(value) {
  if (value === "Meccan") return "Makkiyah";
  if (value === "Medinan") return "Madaniyah";
  return "Kategori turunnya belum diketahui";
}
function fillSurahSelect(surahs) {
  const select = $("surahSelect");
  select.replaceChildren();
  for (const surah of surahs) {
    const option = document.createElement("option");
    option.value = String(surah.number);
    option.textContent = `${surah.number}. ${surah.transliteration} — ${surah.arabicName}`;
    select.append(option);
  }
  select.disabled = false;
  $("loadButton").disabled = false;
  updateAyahLimit();
}
function updateAyahLimit() {
  const surah = state.surahs.find(s => s.number === Number($("surahSelect").value));
  state.selectedSurah = surah || null;
  if (!surah) return;
  $("ayahNumber").max = String(surah.ayahCount);
  $("ayahNumber").value = String(Math.min(Number($("ayahNumber").value) || 1, surah.ayahCount));
}
function renderContext(surah, context, radius) {
  const list = $("ayahContext");
  list.replaceChildren();
  for (const ayah of context) {
    const article = document.createElement("article");
    article.className = "ayah-card" + (ayah.isFocus ? " focus" : "");
    const reference = document.createElement("div");
    reference.className = "ayah-ref";
    reference.append(document.createTextNode(`QS ${surah.number}:${ayah.number}`));
    const kind = document.createElement("span");
    kind.className = "ayah-kind";
    kind.textContent = ayah.isFocus ? "Ayat fokus" : "Konteks";
    reference.append(kind);
    const body = document.createElement("div");
    const arabic = document.createElement("p");
    arabic.className = "ayah-arabic";
    arabic.lang = "ar";
    arabic.dir = "rtl";
    arabic.textContent = ayah.arabic;
    const translation = document.createElement("p");
    translation.className = "ayah-translation";
    translation.textContent = ayah.translation;
    body.append(arabic, translation);
    article.append(reference, body);
    list.append(article);
  }
  $("contextTitle").textContent = `Siyaq al-ayat · QS ${surah.transliteration} ${surah.number}`;
  $("surahMeta").textContent = `${labelRevelation(surah.revelationType)} · ${surah.ayahCount} ayat`;
  $("quranSource").textContent = `Sumber teks Arab: Quran Uthmani; terjemahan: edisi Indonesia dari AlQuran Cloud API. Konteks ditampilkan ${radius} ayat di sekitar ayat fokus sejauh tersedia. Periksa kembali sumber/edisi sebelum mengutip dalam karya ilmiah.`;
  $("contextSection").classList.remove("hidden");
}

async function loadTafsirIndex() {
  if (!tafsirIndexPromise) {
    tafsirIndexPromise = fetch(TAFSIR_INDEX_URL, { cache: "no-cache" }).then(async response => {
      if (!response.ok) throw new Error(`Indeks tafsir gagal dimuat (HTTP ${response.status}).`);
      return validateTafsirVerseIndex(await response.json());
    }).catch(error => { tafsirIndexPromise = null; throw error; });
  }
  return tafsirIndexPromise;
}
async function loadTafsirPart(part) {
  if (!/^part-\d{2}\.mARkdown$/.test(part)) throw new Error("Nama bagian sumber tidak valid.");
  if (!tafsirPartCache.has(part)) {
    const promise = fetch(TAFSIR_SOURCE_BASE + part, { cache: "force-cache" }).then(async response => {
      if (!response.ok) throw new Error(`Berkas sumber ${part} gagal dimuat (HTTP ${response.status}).`);
      return response.text();
    }).catch(error => { tafsirPartCache.delete(part); throw error; });
    tafsirPartCache.set(part, promise);
  }
  return tafsirPartCache.get(part);
}
async function loadQurtubiIndex() {
  if (!qurtubiIndexPromise) {
    qurtubiIndexPromise = fetch(QURTUBI_INDEX_URL, { cache: "no-cache" }).then(async response => {
      if (!response.ok) throw new Error(`Indeks al-Qurtubi gagal dimuat (HTTP ${response.status}).`);
      return validateQurtubiVerseIndex(await response.json());
    }).catch(error => { qurtubiIndexPromise = null; throw error; });
  }
  return qurtubiIndexPromise;
}
async function loadQurtubiPart(part) {
  if (!/^part-\d{2}\.mARkdown$/.test(part)) throw new Error("Nama bagian al-Qurtubi tidak valid.");
  if (!qurtubiPartCache.has(part)) {
    const promise = fetch(QURTUBI_SOURCE_BASE + part, { cache: "force-cache" }).then(async response => {
      if (!response.ok) throw new Error(`Berkas al-Qurtubi ${part} gagal dimuat (HTTP ${response.status}).`);
      return response.text();
    }).catch(error => { qurtubiPartCache.delete(part); throw error; });
    qurtubiPartCache.set(part, promise);
  }
  return qurtubiPartCache.get(part);
}
async function loadTabariIndex() {
  if (!tabariIndexPromise) {
    tabariIndexPromise = fetch(TABARI_INDEX_URL, { cache: "no-cache" }).then(async response => {
      if (!response.ok) throw new Error(`Indeks al-Tabari gagal dimuat (HTTP ${response.status}).`);
      return validateTabariVerseIndex(await response.json());
    }).catch(error => { tabariIndexPromise = null; throw error; });
  }
  return tabariIndexPromise;
}
async function loadTabariPart(part) {
  if (!/^part-\d{2}\.mARkdown$/.test(part)) throw new Error("Nama bagian al-Tabari tidak valid.");
  if (!tabariPartCache.has(part)) {
    const promise = fetch(TABARI_SOURCE_BASE + part, { cache: "force-cache" }).then(async response => {
      if (!response.ok) throw new Error(`Berkas al-Tabari ${part} gagal dimuat (HTTP ${response.status}).`);
      return response.text();
    }).catch(error => { tabariPartCache.delete(part); throw error; });
    tabariPartCache.set(part, promise);
  }
  return tabariPartCache.get(part);
}
async function loadJalalaynIndex(){
  if(!jalalaynIndexPromise)jalalaynIndexPromise=fetch(JALALAYN_INDEX_URL,{cache:"no-cache"}).then(async r=>{if(!r.ok)throw new Error("Indeks al-Jalalayn gagal dimuat.");return validateJalalaynVerseIndex(await r.json());}).catch(e=>{jalalaynIndexPromise=null;throw e;});
  return jalalaynIndexPromise;
}
async function loadJalalaynPart(part){
  if(!/^part-\d{2}\.mARkdown$/.test(part))throw new Error("Nama bagian al-Jalalayn tidak valid.");
  if(!jalalaynPartCache.has(part))jalalaynPartCache.set(part,fetch(JALALAYN_SOURCE_BASE+part,{cache:"force-cache"}).then(async r=>{if(!r.ok)throw new Error("Berkas al-Jalalayn gagal dimuat.");return r.text();}).catch(e=>{jalalaynPartCache.delete(part);throw e;}));
  return jalalaynPartCache.get(part);
}
async function loadBaghawiIndex(){
  if(!baghawiIndexPromise)baghawiIndexPromise=fetch(BAGHAWI_INDEX_URL,{cache:"no-cache"}).then(async r=>{if(!r.ok)throw new Error("Indeks bab al-Baghawi gagal dimuat.");return validateBaghawiChapterIndex(await r.json());}).catch(e=>{baghawiIndexPromise=null;throw e;});
  return baghawiIndexPromise;
}
async function loadBaghawiPart(part){
  if(!/^part-\d{2}\.mARkdown$/.test(part))throw new Error("Nama bagian al-Baghawi tidak valid.");
  if(!baghawiPartCache.has(part))baghawiPartCache.set(part,fetch(BAGHAWI_SOURCE_BASE+part,{cache:"force-cache"}).then(async r=>{if(!r.ok)throw new Error("Berkas al-Baghawi gagal dimuat.");return r.text();}).catch(e=>{baghawiPartCache.delete(part);throw e;}));
  return baghawiPartCache.get(part);
}
function renderAdditionalTafsirCard(root,titleText,locatorText,excerptText,noteText,truncated){
  const card=document.createElement("article");card.className="tafsir-card";
  const title=document.createElement("h3");title.textContent=titleText;
  const locator=document.createElement("p");locator.className="tafsir-locator";locator.textContent=locatorText;
  const excerpt=document.createElement("pre");excerpt.className="tafsir-arabic";excerpt.lang="ar";excerpt.dir="rtl";excerpt.textContent=excerptText;
  card.append(title,locator,excerpt);
  if(truncated){const clip=document.createElement("p");clip.className="tafsir-verification";clip.textContent="Kutipan dipotong untuk batas tampilan.";card.append(clip);}
  const note=document.createElement("p");note.className="tafsir-verification";note.textContent=noteText;card.append(note);root.append(card);
}
async function showJalalaynForAyah(surah,ayahNumber){
  const status=$("jalalaynState"),root=$("jalalaynResults");status.textContent="Mencari heading ayat…";root.replaceChildren();
  try{
    const index=await loadJalalaynIndex(),found=findJalalaynAyahInIndex(index,{surahNumber:surah.number,ayahNumber});
    if(!found.matches.length){status.textContent="Tidak ada heading eksplisit";return;}
    const match=found.matches[0],source=await loadJalalaynPart(match.part),passage=extractJalalaynPassage(index,match,source);
    const ayahLabel="QS "+surah.number+":"+passage.ayahRange.start+(passage.ayahRange.end!==passage.ayahRange.start?"–"+passage.ayahRange.end:"");
    renderAdditionalTafsirCard(root,"Al-Jalalayn · "+ayahLabel,"Sumber "+passage.sourcePart+" · baris "+passage.sourceLocator.line+" · tanpa halaman",passage.excerpt,"Versi OpenITI tidak lengkap; hanya komentar, tanpa edisi cetak teridentifikasi dan tanpa pagination. Pemeriksaan ilmiah tetap diperlukan.",passage.truncated);
    status.textContent="Heading sumber ditemukan";status.className="status status-ok";
  }catch(e){status.textContent="Sumber gagal dimuat";const p=document.createElement("p");p.className="message error";p.textContent=e.message;root.append(p);}
}
async function showBaghawiForSurah(surah){
  const status=$("baghawiState"),root=$("baghawiResults");status.textContent="Mencari bab surah…";root.replaceChildren();
  try{
    const index=await loadBaghawiIndex(),match=findBaghawiSurahChapter(index,surah.number);
    if(!match){status.textContent="Bab surah tidak ditemukan";return;}
    const source=await loadBaghawiPart(match.part),passage=extractBaghawiChapter(index,match,source);
    renderAdditionalTafsirCard(root,"Ma'alim al-Tanzil · "+surah.transliteration,"Bab surah ke-"+match.chapterOrdinal+" · "+passage.sourcePart+" · baris "+match.line,passage.excerpt,"Lokasi ini berada pada tingkat bab surah, bukan penanda ayat. Edisi tercatat: Dar Taybah, 1417 H/1997 M; verifikasi halaman cetak diperlukan.",passage.truncated);
    status.textContent="Bab surah ditemukan";status.className="status status-ok";
  }catch(e){status.textContent="Sumber gagal dimuat";const p=document.createElement("p");p.className="message error";p.textContent=e.message;root.append(p);}
}
function renderTabariCard(passage, matchCount) {
  const root = $("tabariResults");
  const card = document.createElement("article");
  card.className = "tafsir-card";
  const title = document.createElement("h3");
  title.textContent = `QS ${passage.surahNumber} · ayat ${passage.ayahRange.start}${passage.ayahRange.end !== passage.ayahRange.start ? "–" + passage.ayahRange.end : ""}`;
  const locator = document.createElement("p");
  locator.className = "tafsir-locator";
  locator.textContent = `Sumber: Al-Tabari · ${passage.sourcePart} · baris ${passage.sourceLocator.line} · tanpa penanda halaman · ${matchCount > 1 ? matchCount + " lokasi eksplisit ditemukan; menampilkan satu lokasi pertama." : "lokasi eksplisit"}`;
  const excerpt = document.createElement("pre");
  excerpt.className = "tafsir-arabic"; excerpt.lang = "ar"; excerpt.dir = "rtl"; excerpt.textContent = passage.excerpt;
  const verification = document.createElement("p");
  verification.className = "tafsir-verification";
  verification.textContent = "Status sumber: OpenITI menandai versi ini tidak lengkap dan hanya memuat bagian komentar; edisi cetak tidak diidentifikasi dan nomor halaman tidak tersedia. Verifikasi ilmiah tetap diperlukan.";
  card.append(title, locator, excerpt);
  if (passage.truncated) {
    const clipped = document.createElement("p");
    clipped.className = "tafsir-verification";
    clipped.textContent = "Kutipan dipotong pada batas tampilan 16.000 karakter.";
    card.append(clipped);
  }
  card.append(verification); root.append(card);
}
async function showTabariForAyah(surah, ayahNumber) {
  const stateNode = $("tabariState"), results = $("tabariResults");
  stateNode.textContent = "Mencari lokasi sumber…"; stateNode.className = "status status-wait";
  results.replaceChildren();
  try {
    const index = await loadTabariIndex();
    const found = findTabariAyahInIndex(index, { surahNumber: surah.number, ayahNumber });
    if (!found.matches.length) {
      stateNode.textContent = "Belum ada heading ayat eksplisit";
      const message = document.createElement("p"); message.className = "message";
      message.textContent = "Indeks al-Tabari belum memiliki heading eksplisit untuk ayat ini. Sistem tidak menebak lokasi dari kutipan ayat di dalam paragraf.";
      results.append(message); return;
    }
    const match = found.matches[0];
    const source = await loadTabariPart(match.part);
    const passage = extractTabariPassage(index, match, source);
    renderTabariCard(passage, found.matches.length);
    stateNode.textContent = found.matches.length > 1 ? `${found.matches.length} lokasi ditemukan` : "Lokasi sumber ditemukan";
    stateNode.className = "status status-ok";
  } catch (error) {
    stateNode.textContent = "Sumber al-Tabari belum dapat dimuat";
    const message = document.createElement("p"); message.className = "message error";
    message.textContent = error.message || "Terjadi kesalahan saat mengambil sumber al-Tabari.";
    results.append(message);
  }
}

function renderQurtubiCard(passage, matchCount) {
  const root = $("qurtubiResults");
  const card = document.createElement("article");
  card.className = "tafsir-card";
  const title = document.createElement("h3");
  title.textContent = `QS ${passage.surahNumber} · ayat ${passage.ayahRange.start}${passage.ayahRange.end !== passage.ayahRange.start ? "–" + passage.ayahRange.end : ""}`;
  const locator = document.createElement("p");
  locator.className = "tafsir-locator";
  locator.textContent = `Sumber: Al-Qurtubi · ${passage.sourcePart} · baris ${passage.sourceLocator.line} · tanpa penanda halaman · ${matchCount > 1 ? matchCount + " lokasi eksplisit ditemukan; menampilkan satu lokasi pertama." : "lokasi eksplisit"}`;
  const excerpt = document.createElement("pre");
  excerpt.className = "tafsir-arabic";
  excerpt.lang = "ar";
  excerpt.dir = "rtl";
  excerpt.textContent = passage.excerpt;
  const verification = document.createElement("p");
  verification.className = "tafsir-verification";
  verification.textContent = "Status sumber: versi OpenITI ditandai tidak lengkap; berupa salinan komentar tanpa pengantar dan parateks. Edisi cetak tidak diidentifikasi dan nomor halaman tidak tersedia. Kutipan dan kecocokan makna tetap memerlukan pemeriksaan ilmiah.";
  card.append(title, locator, excerpt);
  if (passage.truncated) {
    const clipped = document.createElement("p");
    clipped.className = "tafsir-verification";
    clipped.textContent = "Kutipan dipotong pada batas tampilan 16.000 karakter.";
    card.append(clipped);
  }
  card.append(verification);
  root.append(card);
}
async function showQurtubiForAyah(surah, ayahNumber) {
  const stateNode = $("qurtubiState");
  const results = $("qurtubiResults");
  stateNode.textContent = "Mencari lokasi sumber…";
  stateNode.className = "status status-wait";
  results.replaceChildren();
  try {
    const index = await loadQurtubiIndex();
    const found = findQurtubiAyahInIndex(index, { surahNumber: surah.number, ayahNumber });
    if (!found.matches.length) {
      stateNode.textContent = "Belum ada heading ayat eksplisit";
      stateNode.className = "status status-wait";
      const message = document.createElement("p");
      message.className = "message";
      message.textContent = "Indeks al-Qurtubi belum memiliki heading eksplisit untuk ayat ini. Sistem tidak menebak lokasi dari kutipan ayat di dalam paragraf.";
      results.append(message);
      return;
    }
    const match = found.matches[0];
    const source = await loadQurtubiPart(match.part);
    const passage = extractQurtubiPassage(index, match, source);
    renderQurtubiCard(passage, found.matches.length);
    stateNode.textContent = found.matches.length > 1 ? `${found.matches.length} lokasi ditemukan` : "Lokasi sumber ditemukan";
    stateNode.className = "status status-ok";
  } catch (error) {
    stateNode.textContent = "Sumber al-Qurtubi belum dapat dimuat";
    stateNode.className = "status status-wait";
    const message = document.createElement("p");
    message.className = "message error";
    message.textContent = error.message || "Terjadi kesalahan saat mengambil sumber al-Qurtubi.";
    results.append(message);
  }
}

function renderTafsirCard(passage, matchCount) {
  const root = $("tafsirResults");
  root.replaceChildren();
  const card = document.createElement("article");
  card.className = "tafsir-card";
  const title = document.createElement("h3");
  title.textContent = `QS ${passage.surahLabel} ${passage.ayahRange.start}${passage.ayahRange.end !== passage.ayahRange.start ? "–" + passage.ayahRange.end : ""}`;
  const locator = document.createElement("p");
  locator.className = "tafsir-locator";
  locator.textContent = `Sumber: Ibn Kathir · ${passage.sourcePart} · baris ${passage.sourceLocator.line}${passage.sourceLocator.pageMarker ? " · " + passage.sourceLocator.pageMarker : " · penanda halaman tidak tersedia"} · ${matchCount > 1 ? matchCount + " lokasi eksplisit ditemukan; menampilkan satu lokasi pertama." : "lokasi eksplisit"}`;
  const excerpt = document.createElement("pre");
  excerpt.className = "tafsir-arabic";
  excerpt.lang = "ar";
  excerpt.dir = "rtl";
  excerpt.textContent = passage.excerpt;
  const verification = document.createElement("p");
  verification.className = "tafsir-verification";
  verification.textContent = "Status: lokasi ditemukan melalui heading eksplisit dalam transkripsi. Kecocokan semantik dan kutipan ilmiah masih perlu diperiksa terhadap edisi cetak.";
  card.append(title, locator, excerpt);
  if (passage.truncated) {
    const clipped = document.createElement("p");
    clipped.className = "tafsir-verification";
    clipped.textContent = "Kutipan dipotong pada batas tampilan 16.000 karakter.";
    card.append(clipped);
  }
  card.append(verification);
  root.append(card);
}
async function showTafsirForAyah(surah, ayahNumber) {
  const section = $("tafsirSection");
  const stateNode = $("tafsirState");
  const results = $("tafsirResults");
  section.classList.remove("hidden");
  results.replaceChildren();
  stateNode.textContent = "Mencari lokasi sumber…";
  stateNode.className = "status status-wait";
  try {
    const index = await loadTafsirIndex();
    const found = findTafsirAyahInIndex(index, { surahArabicName: surah.arabicName, ayahNumber });
    if (!found.matches.length) {
      stateNode.textContent = "Belum ada heading ayat eksplisit";
      stateNode.className = "status status-wait";
      const message = document.createElement("p");
      message.className = "message";
      message.textContent = "Indeks belum memiliki penanda sumber eksplisit untuk ayat ini. Sistem tidak menebak lokasi dari kutipan ayat di dalam paragraf.";
      results.append(message);
      return;
    }
    const match = found.matches[0];
    const source = await loadTafsirPart(match.part);
    const passage = extractTafsirPassage(index, match, source);
    renderTafsirCard(passage, found.matches.length);
    stateNode.textContent = found.matches.length > 1 ? `${found.matches.length} lokasi ditemukan` : "Lokasi sumber ditemukan";
    stateNode.className = "status status-ok";
  } catch (error) {
    stateNode.textContent = "Sumber tafsir belum dapat dimuat";
    stateNode.className = "status status-wait";
    const message = document.createElement("p");
    message.className = "message error";
    message.textContent = error.message || "Terjadi kesalahan saat mengambil sumber tafsir.";
    results.append(message);
  }
}

async function loadMetadata() {
  const response = await fetch(SURAH_META_URL, { cache: "no-cache" });
  if (!response.ok) throw new Error("Metadata surah lokal tidak dapat dimuat.");
  const metadata = await response.json();
  state.surahs = validateSurahMetadata(metadata);
  fillSurahSelect(state.surahs);
  $("connectionState").textContent = "Metadata lokal siap";
  $("connectionState").className = "status status-ok";
  setMessage("Metadata 114 surah siap. Pilih ayat untuk memuat teks dan konteksnya.");
}
async function loadAyahs(event) {
  event.preventDefault();
  const surahNumber = Number($("surahSelect").value);
  const ayahNumber = Number($("ayahNumber").value);
  const radius = Number($("contextRange").value);
  const surah = state.surahs.find(s => s.number === surahNumber);
  if (!surah || !Number.isInteger(ayahNumber) || ayahNumber < 1 || ayahNumber > surah.ayahCount) {
    setMessage("Nomor surah atau ayat tidak valid untuk pilihan tersebut.", true);
    return;
  }
  $("loadButton").disabled = true;
  $("loadButton").textContent = "Memuat ayat…";
  setMessage("Mengambil teks Arab dan terjemahan dari sumber ayat…");
  try {
    const response = await fetch(`${QURAN_API}/surah/${surahNumber}/editions/quran-uthmani,id.indonesian`, { headers: { Accept: "application/json" } });
    if (!response.ok) throw new Error(`Sumber ayat mengembalikan HTTP ${response.status}.`);
    const json = await response.json();
    state.ayahs = validateAyahEditionResponse(json, surahNumber);
    const context = buildAyahContext(state.ayahs, ayahNumber, radius);
    renderContext(surah, context, radius);
    $("tafsirResults").replaceChildren();
    $("qurtubiResults").replaceChildren();
    $("tabariResults").replaceChildren();
    $("jalalaynResults").replaceChildren();
    $("baghawiResults").replaceChildren();
    await Promise.all([showTafsirForAyah(surah, ayahNumber), showQurtubiForAyah(surah, ayahNumber), showTabariForAyah(surah, ayahNumber), showJalalaynForAyah(surah, ayahNumber), showBaghawiForSurah(surah)]);
    setMessage(`Teks ayat berhasil dimuat. Ayat fokus: QS ${surah.number}:${ayahNumber}. Periksa terjemahan dan konteks sebelum mengutip.`);
  } catch (error) {
    setMessage(error.message || "Gagal memuat data ayat. Coba kembali saat koneksi tersedia.", true);
  } finally {
    $("loadButton").disabled = false;
    $("loadButton").textContent = "Tampilkan konteks ayat";
  }
}
$("surahSelect").addEventListener("change", updateAyahLimit);
$("ayahForm").addEventListener("submit", loadAyahs);
loadMetadata().catch(error => {
  $("connectionState").textContent = "Metadata gagal dimuat";
  $("connectionState").className = "status status-wait";
  setMessage(error.message, true);
});
