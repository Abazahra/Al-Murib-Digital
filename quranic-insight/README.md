# Al-Murib Qur'anic Insight — v.2

**Karya / Created by:** Q-Yuz  
**Version:** v.2

Modul kajian ayat yang berdiri sendiri. Pada tahap awal, modul ini hanya memuat teks Al-Qur'an, terjemahan, dan konteks ayat; bagian kajian yang belum memiliki sumber tidak diisi dengan jawaban buatan.

## Berkas
- `index.html`: antarmuka mandiri.
- `app.mjs`: pemuatan metadata, pengambilan teks ayat, dan rendering aman.
- `core.mjs`: validasi metadata/respons ayat dan pembentukan rentang konteks.
- `styles.css`: gaya modul yang terisolasi.

## Sumber data
- Metadata surah lokal: `library/analysis/data/tanzil-surah-metadata-v1.json` (atribusi dan lisensi tercatat pada metadata).
- Teks Arab dan terjemahan Indonesia: endpoint AlQuran Cloud API, edisi `quran-uthmani` dan `id.indonesian`. Modul memeriksa bentuk respons dan pasangan nomor ayat sebelum ditampilkan.
- Tafsir Ibn Kathir: korpus 18 bagian ada di `library/tafsir/ibn-kathir`. Indeks browser statis tersedia di `library/index/tafsir/ibn-kathir/verse-index.json` dan memuat 3.810 penanda heading eksplisit. Modul mencari rentang ayat berdasarkan nama surah Arab metadata, lalu mengambil hanya bagian sumber yang terkait dari berkas OpenITI.
- Dokumentasi provenance: `library/tafsir/al-baghawi/README.md` dan `library/tafsir/al-jalalayn/README.md`.\n- Tafsir al-Jalalayn: OpenITI `0911Suyuti.TafsirJalalayn.Tafsir01008-ara1`, 4 bagian dan 6.214 heading ayat eksplisit yang mencakup 114 surah. Versi ini tidak lengkap, berupa scrape komentar dari altafsir.com, tanpa edisi cetak teridentifikasi dan tanpa pagination; UI menampilkan bagian/baris.
- Tafsir al-Baghawi: OpenITI `0510IbnMascudBaghawi.Tafsir.Shamela0000041-ara1`, 13 bagian dan 111 heading bab surah. Tiga surah tidak memiliki heading bab dalam transkripsi: al-Ma'idah (5), al-Ahzab (33), dan al-Taghabun (64). Karena heading internal tidak konsisten bernomor ayat, UI hanya mengambil bab surah, bukan kutipan spesifik ayat. Catatan metadata: teks berbasis edisi 1417 H, sedangkan anotator menggunakan edisi 1409 H; OpenITI memperingatkan adanya kemungkinan perbedaan penempatan ayat pada sebagian halaman. Karena itu, jangan memakai nomor halaman digital sebagai locator terverifikasi.
- Tafsir al-Tabari: korpus OpenITI `0310Tabari.JamicBayan.Tafsir01001-ara1` disimpan dalam 39 bagian dengan indeks 3.967 heading rentang ayat eksplisit yang mencakup seluruh 114 surah pada tingkat heading. Angka ini mengukur navigasi heading, bukan kelengkapan isi tafsir. Metadata OpenITI menandai versi ini tidak lengkap dan hanya berupa scrape bagian komentar dari altafsir.com; edisi cetak tidak diidentifikasi dan pagination tidak tersedia. Karena itu modul menampilkan bagian/baris, bukan nomor halaman.
- Tafsir al-Qurtubi: korpus OpenITI `0671AbuCabdAllahQurtubi.JamicLiAhkamQuran.Tafsir01005-ara1` disimpan dalam 28 bagian dengan indeks 3.262 heading rentang ayat eksplisit yang mencakup 6.235 dari 6.236 lokasi ayat menurut metadata mushaf; satu lokasi yang belum memiliki heading adalah QS 33:56. Angka ini mengukur cakupan penanda navigasi, bukan kelengkapan isi tafsir. Sumber ini secara resmi ditandai tidak lengkap, hanya memuat komentar, tidak menyebut edisi cetak, dan tidak memiliki pagination. Karena itu modul menampilkan lokasi bagian/baris, bukan nomor halaman.
- Kutipan Ibn Kathir menampilkan bagian sumber, nomor baris, dan penanda halaman bila tersedia. Pencarian hanya memakai heading eksplisit; tidak menebak lokasi dari ayat yang kebetulan dikutip di dalam paragraf. Jika tidak ada heading, modul menyatakan belum ditemukan.
- Teks sumber diambil per bagian (bukan mengunduh seluruh 18 bagian sekaligus untuk Ibn Kathir atau 28 bagian sekaligus untuk al-Qurtubi). Indeks dan berkas sumber tetap memerlukan hosting statis yang mempertahankan struktur folder repositori.

## Batas tahap awal
- Belum ada panggilan AI dan tidak ada API key yang disimpan di browser.
- Penanda ayat yang ditemukan membuktikan lokasi heading dalam transkripsi, bukan otomatis membuktikan kecocokan semantik seluruh isi tafsir dengan ayat. Verifikasi kutipan terhadap edisi cetak tetap diperlukan.
- Belum ada inferensi i'rab, akar kata, asbabun nuzul, atau munasabah otomatis. Tampilan lima sumber tafsir adalah pembandingan sumber, bukan sintesis atau penetapan kesamaan pendapat.
- Belum terhubung ke menu utama; `index.html` aplikasi utama tidak diubah.
- Belum dideploy dan belum menjadi bagian produksi.

## Pengujian
Jalankan:
```sh
node scripts/test_quranic_insight_core.mjs
node --check quranic-insight/app.mjs
node --check quranic-insight/core.mjs
```
Workflow GitHub Actions khusus menjalankan pemeriksaan tersebut pada cabang persiapan. Uji bridge juga mencakup normalisasi nama surah, pencarian rentang, ekstraksi kutipan, dan validasi offset terhadap teks sumber.
