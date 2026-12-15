// Al-Murib Digital — Qur'an reader (teks Arab tanpa harakat).
// Sumber data: mjmirza/quran-dataset, CC BY 4.0; teks dasar dari Tanzil (CC BY 3.0).
// Teks tanpa harakat dihasilkan dengan menghapus tanda harakat Unicode, tanpa mengubah huruf Arab.
const DATA_URL = 'https://cdn.jsdelivr.net/gh/mjmirza/quran-dataset@main/data/quran.json';
let cached = null;
export function removeTashkeel(text) {
  return String(text || '').normalize('NFC')
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u08D3-\u08FF\u0640]/gu, '')
    .replace(/\s+/gu, ' ').trim();
}
export function verseDisplayText(text,surah,ayah) {
  const plain=removeTashkeel(text);
  if(surah===1||surah===9||ayah!==1)return plain;
  return plain.replace(/^بسم\s+[اٱ]لله\s+[اٱ]لرحم[ا]?ن\s+[اٱ]لرحيم\s+/u,'');
}
export async function loadQuran() {
  if (cached) return cached;
  const response = await fetch(DATA_URL, { cache: 'force-cache' });
  if (!response.ok) throw new Error('Sumber teks Al-Qur\'an tidak dapat dimuat (' + response.status + ').');
  const data = await response.json();
  if (!Array.isArray(data.surahs) || data.surahs.length !== 114) throw new Error('Struktur sumber Al-Qur\'an tidak sesuai.');
  const total = data.surahs.reduce((n, s) => n + (Array.isArray(s.ayahs) ? s.ayahs.length : 0), 0);
  if (total !== 6236) throw new Error('Jumlah ayat sumber tidak sesuai (ditemukan ' + total + ').');
  cached = { dataset: data.dataset, surahs: data.surahs.map(s => ({
    number: s.number, nameArabic: s.name_arabic, name: s.name_transliteration,
    nameEnglish: s.name_english, revelation: s.revelation?.type || '',
    ayahs: s.ayahs.map(a => ({ number: a.number, text: verseDisplayText(a.text,s.number,a.number) }))
  })) };
  return cached;
}
