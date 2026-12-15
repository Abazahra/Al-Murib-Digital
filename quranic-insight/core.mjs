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
