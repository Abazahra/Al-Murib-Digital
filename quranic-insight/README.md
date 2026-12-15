# Al-Murib Qur'anic Insight — v.2

**Karya / Created by:** karaya Q-Yuz  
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
- Tafsir Ibn Kathir: korpus 18 bagian sudah ada di `library/tafsir/ibn-kathir`, tetapi indeks ayat yang ada saat ini dibangun sebagai artefak workflow, belum tersedia sebagai aset browser statis. Karena itu, bagian tafsir belum menampilkan kutipan otomatis.

## Batas tahap awal
- Belum ada panggilan AI dan tidak ada API key yang disimpan di browser.
- Belum ada inferensi i'rab, akar kata, asbabun nuzul, atau munasabah otomatis.
- Belum terhubung ke menu utama; `index.html` aplikasi utama tidak diubah.
- Belum dideploy dan belum menjadi bagian produksi.

## Pengujian
Jalankan:
```sh
node scripts/test_quranic_insight_core.mjs
node --check quranic-insight/app.mjs
node --check quranic-insight/core.mjs
```
Workflow GitHub Actions khusus menjalankan pemeriksaan tersebut pada cabang persiapan.
