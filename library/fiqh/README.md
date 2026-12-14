# Koleksi Fikih Empat Mazhab — Al-Mu'rib Digital

Status: tiga kitab fikih dari tiga mazhab telah diimpor, diverifikasi integritasnya, dan memiliki paket indeks pencarian/pembacaan turunan. Al-Mudawwanah (Maliki) masih menunggu verifikasi versi OpenITI yang tepat.

## Koleksi yang tersedia

| Mazhab | Kitab | Status teks | Bagian sumber | Potongan indeks |
|---|---|---|---:|---:|
| Hanafi | المبسوط — Al-Mabsut | Terverifikasi | 6 | 3.867 |
| Syafi'i | الأم — Al-Umm | Terverifikasi | 3 | 1.788 |
| Hanbali | المغني — Al-Mughni | Terverifikasi | 4 | 2.708 |
| Maliki | المدونة الكبرى — Al-Mudawwanah al-Kubra | Metadata saja; versi belum dipastikan | — | — |

Ketiga kitab yang tersedia memakai teks digital OpenITI berlisensi CC BY-NC-SA 4.0. Penggunaan komersial tidak diizinkan; adaptasi harus memakai lisensi serupa dan mempertahankan atribusi.

## Sumber mentah dan verifikasi

Teks asli OpenITI mARkdown disimpan tanpa normalisasi atau penulisan ulang di folder masing-masing:

- [Al-Mabsut](al-mabsut/) — URI `0483IbnAhmadSarakhsi.Mabsut.JK000266-ara1`
- [Al-Umm](al-umm/) — URI `0204Shafici.Umm.JK000147-ara1`
- [Al-Mughni](al-mughni/) — URI `0620IbnQudamaMaqdisi.Mughni.JK000154-ara1`

Setiap folder memiliki manifest, YML versi sumber, bagian teks bernomor, jumlah karakter/kata resmi OpenITI, dan SHA-256. Penggabungan ulang seluruh bagian telah diverifikasi terhadap checksum sumber.

Verifikasi teknis tidak menggantikan proofreading ilmiah atau pencocokan kutipan terhadap edisi cetak.

## Indeks pencarian dan pembacaan

Paket turunan berada di [index/fiqh/](../index/fiqh/):

- `catalog.json` — katalog kitab dan lokasi paket.
- `<slug>/chunks.json.gz` — 8.363 potongan bacaan dengan sumber, nomor bagian, rentang byte, checksum kutipan, heading, penanda halaman asli, dan cuplikan.
- `<slug>/search-index.json.gz` — indeks terbalik token Arab per kitab.
- `reader.mjs` — modul browser untuk memuat katalog/paket, mencari, dan mengambil kutipan asli yang checksum-nya diverifikasi.

Pencarian menghapus harakat dan tatwil hanya pada jalur pencocokan, serta menyatukan variasi alif. Teks yang dibaca tetap diambil dari byte sumber asli. Nomor halaman hanya ditampilkan jika penanda halaman memang tersedia pada teks sumber.

## Rebuild indeks

Workflow **Build verified fiqh search and reader indexes** berjalan di cabang `fiqh-import-preparation`. Workflow memeriksa SHA-256 bagian sumber, rekonstruksi sumber, rentang byte setiap potongan, checksum kutipan, dan referensi posting token.

## Tahap berikutnya

1. Uji integrasi modul pembaca pada UI terpisah tanpa mengubah `index.html` produksi.
2. Uji kinerja pada ponsel dan browser utama.
3. Impor Al-Mudawwanah dari versi OpenITI JK000227 yang sudah diverifikasi; validasi CLENGTH/LENGTH, UTF-8, dan SHA-256 sebelum indeks dibuat.
