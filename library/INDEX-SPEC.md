# Koleksi Fikih Empat Mazhab — Al-Mu'rib Digital

Status: kurasi sumber telah maju; tiga versi OpenITI telah diverifikasi pada tingkat file dan metadata. Teks lengkap belum diimpor ke repositori Al-Mu'rib.

Keempat mazhab diperlakukan setara. Daftar awal ini adalah titik mulai kurasi, bukan fatwa atau klaim bahwa satu kitab mewakili seluruh mazhab.

## Kitab induk dan status sumber

| Mazhab | Kitab | Versi OpenITI | Status verifikasi |
|---|---|---|---|
| Hanafi | المبسوط — Al-Mabsut | `0483IbnAhmadSarakhsi.Mabsut.JK000266-ara1` | Versi dan YML cocok; CLEANED_VERSION; siap tahap impor |
| Maliki | المدونة الكبرى — Al-Mudawwanah al-Kubra | URI versi belum dipastikan | Metadata/atribusi sumber ditemukan; path dan YML belum cocok |
| Syafi'i | الأم — Al-Umm | `0204Shafici.Umm.JK000147-ara1` | Versi dan YML cocok; CLEANED_VERSION; siap tahap impor |
| Hanbali | المغني — Al-Mughni | `0620IbnQudamaMaqdisi.Mughni.JK000154-ara1` | Versi dan YML cocok; CLEANED_VERSION; siap tahap impor |

### Verifikasi teknis yang telah dilakukan

Untuk Al-Mabsut, Al-Umm, dan Al-Mughni:
- File teks dan file YML pasangan berhasil diambil dari repositori OpenITI yang tepat.
- URI di dalam YML cocok dengan nama versi.
- Metadata YML menandai `PRIMARY_VERSION` dan `CLEANED_VERSION`.
- Catatan OpenITI menyebut pengantar, catatan kaki, dan indeks editorial dihapus melalui OpenITI Clean operation (2023).
- Identitas edisi dan lisensi digital diperiksa silang dengan rekaman Rosetta.
- Ukuran sumber menurut YML:
  - Al-Mabsut: 2.474.865 kata; 10.184.443 karakter (CLENGTH).
  - Al-Umm: 1.188.658 kata; 4.644.860 karakter (CLENGTH).
  - Al-Mughni: 1.747.737 kata; 7.108.675 karakter (CLENGTH).

Pemeriksaan ini belum menggantikan proofreading ilmiah atau pencocokan kutipan ke eksemplar cetak. File teks belum disalin ke repositori aplikasi; status `text_imported` tetap false.

## Sumber dan hak

- Ketiga versi OpenITI digital di atas dinyatakan CC BY-NC-SA 4.0. Atribusi OpenITI wajib, penggunaan komersial tidak diizinkan, dan adaptasi harus menggunakan lisensi serupa.
- Al-Mabsut: diketik dari edisi Beirut, Dar al-Ma'rifa; materi parateks dihapus menurut YML.
- Al-Umm: Dar al-Ma'rifa, Beirut, cetakan kedua 1973; materi parateks dihapus menurut YML.
- Al-Mughni: Dar al-Fikr, Beirut, cetakan pertama 1405 H / 1985 M; materi parateks dihapus menurut YML.
- Al-Mudawwanah: ditemukan rekaman pembaca yang mengatribusikan teks kepada OpenITI, dari Shamela no. 587, edisi Dar al-Kutub al-Ilmiyyah 1415 H / 1994 M, dan menyebut CC BY-NC-SA 4.0. Namun exact version URI dan file YAML belum berhasil dipastikan. Teks tidak boleh diimpor sampai itu selesai.

## Sumber pemeriksaan

- [Al-Mabsut — OpenITI version](https://github.com/OpenITI/0500AH/blob/master/data/0483IbnAhmadSarakhsi/0483IbnAhmadSarakhsi.Mabsut/0483IbnAhmadSarakhsi.Mabsut.JK000266-ara1)
- [Al-Mabsut — version metadata](https://github.com/OpenITI/0500AH/blob/master/data/0483IbnAhmadSarakhsi/0483IbnAhmadSarakhsi.Mabsut/0483IbnAhmadSarakhsi.Mabsut.JK000266-ara1.yml)
- [Al-Umm — OpenITI version](https://github.com/OpenITI/0225AH/blob/master/data/0204Shafici/0204Shafici.Umm/0204Shafici.Umm.JK000147-ara1)
- [Al-Umm — version metadata](https://github.com/OpenITI/0225AH/blob/master/data/0204Shafici/0204Shafici.Umm/0204Shafici.Umm.JK000147-ara1.yml)
- [Al-Mughni — OpenITI version](https://github.com/OpenITI/0625AH/blob/master/data/0620IbnQudamaMaqdisi/0620IbnQudamaMaqdisi.Mughni/0620IbnQudamaMaqdisi.Mughni.JK000154-ara1)
- [Al-Mughni — version metadata](https://github.com/OpenITI/0625AH/blob/master/data/0620IbnQudamaMaqdisi/0620IbnQudamaMaqdisi.Mughni/0620IbnQudamaMaqdisi.Mughni.JK000154-ara1.yml)
- [Al-Mudawwanah — source discovery](https://babelmadina.com/livre/s_fmudawwana/1797)
- [OpenITI metadata search](https://kitab-project.org/metadata/)

## Tahap berikutnya

1. Impor satu per satu tiga versi yang sudah diverifikasi; pertahankan file mentah dan YML, pecah menjadi bagian yang aman untuk GitHub, lalu hitung SHA-256 dari teks gabungan.
2. Validasi bahwa penggabungan bagian menghasilkan teks identik dengan sumber OpenITI.
3. Temukan versi OpenITI persis untuk Al-Mudawwanah dan ulangi pemeriksaan.
4. Bangun indeks per kitab/bab dengan lokasi sumber yang dapat ditelusuri.
5. Baru setelah uji integritas dan hak lolos, integrasikan ke aplikasi. `index.html` tetap tidak diubah.
