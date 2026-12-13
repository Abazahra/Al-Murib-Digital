# Koleksi Fikih Empat Mazhab — Al-Mu'rib Digital

Status: tahap kurasi sumber dan metadata. Belum ada teks fikih yang diimpor.

Keempat mazhab diperlakukan setara. Daftar awal ini adalah titik mulai kurasi, bukan fatwa, bukan penilaian otoritas, dan bukan klaim bahwa satu kitab mewakili seluruh mazhab.

## Kitab induk untuk penelusuran

| Mazhab | Kitab | Pengarang | Wafat | Status |
|---|---|---|---:|---|
| Hanafi | المبسوط — Al-Mabsut | Muhammad ibn Ahmad al-Sarakhsi | 483 H | Metadata saja; edisi, URI, dan lisensi belum diverifikasi |
| Maliki | المدونة — Al-Mudawwanah | Sahnun ibn Sa'id al-Tanukhi | 240 H | Metadata saja; edisi, URI, dan lisensi belum diverifikasi |
| Syafi'i | الأم — Al-Umm | Muhammad ibn Idris al-Shafi'i | 204 H | Metadata saja; edisi, URI, dan lisensi belum diverifikasi |
| Hanbali | المغني — Al-Mughni | 'Abd Allah ibn Ahmad Ibn Qudamah | 620 H | Metadata saja; edisi, URI, dan lisensi belum diverifikasi |

Kandidat lanjutan dalam katalog utama: al-Hidayah dan Bada'i al-Sana'i (Hanafi); Mukhtasar Khalil dan Bidayat al-Mujtahid (Maliki); al-Majmu' dan Tuhfat al-Muhtaj (Syafi'i); al-Muqni' dan al-Insaf (Hanbali).

## Kebijakan sumber dan hak

1. OpenITI adalah jalur utama untuk menemukan versi teks yang memiliki URI spesifik dan metadata edisi. Catat URI versi, bukan hanya judul kitab.
2. Rilis OpenITI dinyatakan CC BY-NC-SA 4.0. Setiap teks tetap harus diperiksa berdasarkan versi dan materi yang benar-benar diimpor; atribusi dan share-alike wajib dipenuhi, penggunaan komersial tidak diizinkan oleh lisensi tersebut.
3. Fiqh Corpus Arabic Digital Humanities berguna untuk menemukan judul dan metadata lintas mazhab. README-nya menyatakan mayoritas teks bersumber dari Shamela, tetapi tidak menetapkan lisensi redistribusi seragam per judul. Karena itu korpus tersebut hanya dipakai untuk penemuan/metadata sampai hak setiap item dibuktikan.
4. Status lisensi yang kosong atau tidak diketahui berarti dilarang impor teks, bukan dianggap bebas.
5. Edisi cetak klasik dan hasil digitalisasinya harus dibedakan. Tahqiq, ta'liq, pengantar, indeks, catatan kaki, serta tata letak edisi modern dapat memiliki hak tersendiri.
6. Simpan teks sumber asli tanpa modifikasi. Normalisasi pencarian dan ekstraksi struktur dilakukan pada lapisan indeks terpisah.

## Model penyajian ilmiah

- Tampilkan nama mazhab, kitab, pengarang, edisi, serta lokasi teks.
- Bedakan kutipan asli, ringkasan AI, terjemahan, dan penjelasan.
- Jangan menyimpulkan hukum hanya dari hasil pencarian kata; tampilkan konteks bab dan paragraf.
- Bandingkan empat mazhab ketika pertanyaan memang meminta perbandingan atau ketika perbedaan pendapat relevan. Jangan memaksakan empat jawaban pada persoalan yang tidak memerlukannya.
- Jangan mengarang nomor halaman. Jika sumber digital tidak menyediakan pemetaan halaman yang dapat diverifikasi, tampilkan bab/heading dan identitas bagian teks.

## Tahap berikutnya

1. Temukan rekaman OpenITI dan versi persis untuk masing-masing kitab.
2. Periksa YAML versi, edisi, asal digital, lisensi, dan materi editorial.
3. Impor hanya teks dengan status `verified_open` atau `public_domain_reviewed`.
4. Validasi integritas berkas, checksum SHA-256, dan urutan bagian.
5. Bangun indeks pencarian sesuai `../INDEX-SPEC.md`.
6. Setelah korpus dan indeks lulus uji, barulah rancang integrasi ke aplikasi. `index.html` belum diubah.
