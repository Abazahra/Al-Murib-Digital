import { validateSurahMetadata, validateAyahEditionResponse, buildAyahContext } from "./core.mjs";

const $ = id => document.getElementById(id);
const state = { surahs: [], ayahs: [], selectedSurah: null };
const SURAH_META_URL = "../library/analysis/data/tanzil-surah-metadata-v1.json";
const QURAN_API = "https://api.alquran.cloud/v1";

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
