# Spesifikasi Indeks Pencarian Perpustakaan

Status: generator indeks turunan, paket pencarian, dan modul pembaca browser telah diimplementasikan untuk tiga kitab fikih yang sumber OpenITI-nya telah diverifikasi. Integrasi antarmuka aplikasi utama masih ditunda.

## Sasaran

Pencarian mengembalikan kutipan Arab yang dapat ditelusuri kembali ke berkas sumber dan lokasi aslinya. AI bukan sumber primer: AI hanya boleh merangkum atau menjelaskan hasil yang ditemukan dan harus menyertakan rujukan.

## Prinsip arsitektur

1. **Raw source immutable** — simpan berkas OpenITI mARkdown apa adanya; jangan menimpa atau membersihkan teks sumber.
2. **Metadata terpisah** — identitas kitab, pengarang, mazhab, edisi, lisensi, URI, dan checksum berada di registry.
3. **Derived index** — hasil parsing, normalisasi, tokenisasi, dan chunk dibuat ulang dari sumber; bukan teks edisi baru.
4. **Traceability** — setiap hasil menyimpan file path, nomor part, byte offsets UTF-8, checksum kutipan, heading, dan page marker bila tersedia.
5. **Rights-aware** — hanya status `verified_open` atau `public_domain_reviewed` dengan izin redistribusi eksplisit yang boleh masuk indeks teks penuh. Metadata-only hanya dapat dicari sebagai metadata.
6. **No fabricated pagination** — halaman hanya ditampilkan jika penanda halaman sumber tersedia dan tervalidasi.

## Struktur metadata kitab

Registry `library/sources.json` adalah sumber metadata tingkat kitab. Setiap entri teks yang diimpor wajib memiliki identitas, judul, pengarang, disiplin, mazhab, edisi, URI versi sumber, lisensi, atribusi, status verifikasi, izin redistribusi, dan status impor. Nilai hak yang tidak diketahui harus tetap null/unknown; jangan mengubahnya menjadi true secara asumsi.

Setiap folder kitab memiliki `manifest.json` yang mencatat URI OpenITI, edisi, lisensi, ukuran sumber, hitungan resmi OpenITI, daftar bagian, ukuran dan SHA-256 setiap bagian, checksum teks gabungan, serta status rekonstruksi.

## Format indeks turunan

Generator `scripts/build_fiqh_index.py` menghasilkan:

- `library/index/fiqh/catalog.json` — katalog kitab, sumber, checksum, daftar bagian sumber, dan lokasi paket.
- `<slug>/chunks.json.gz` — daftar potongan bacaan dengan `chunk_no`, `part`, `source_file`, `start_byte`, `end_byte`, `text_sha256`, `heading`, `page_markers`, dan `preview`.
- `<slug>/search-index.json.gz` — inverted index token Arab ke daftar nomor potongan.
- `reader.mjs` — modul browser untuk memuat katalog/paket, mencari potongan, dan membaca kutipan dari berkas sumber asli.

Rentang byte menggunakan awal inklusif dan akhir eksklusif, dihitung per berkas part UTF-8. Kutipan pembaca diambil dari byte sumber, lalu checksum SHA-256 bagian dan kutipan diverifikasi sebelum teks ditampilkan. Preview hanya untuk navigasi; bukan pengganti kutipan asli.

## Normalisasi pencarian Arab

Normalisasi hanya digunakan untuk pencocokan, bukan untuk menulis ulang teks sumber:

- Unicode NFC;
- penghapusan harakat/tanda gabung dan tatwil pada jalur pencocokan;
- penyatuan variasi alif (أ، إ، آ، ٱ) menjadi ا;
- penyatuan alif maqsurah ى menjadi ي;
- normalisasi tanda baca dan spasi.

Pencarian menggabungkan token dengan operasi AND dalam satu potongan. Hasil tetap menampilkan kutipan dari sumber asli. Bentuk asli dan bentuk ternormalisasi tidak boleh dicampur dalam kutipan yang diklaim verbatim.

## Strategi pemuatan

- Katalog kecil dimuat lebih dahulu.
- Paket indeks gzip dimuat hanya untuk kitab yang dipilih.
- Berkas sumber mARkdown dimuat saat pembaca membuka potongan terkait; modul menyimpan cache per bagian.
- Jangan mengirim seluruh korpus ke browser sekaligus.
- Integrasi UI aplikasi dilakukan terpisah setelah uji browser dan kinerja perangkat.

## Bentuk hasil pencarian

Setiap hasil minimum menampilkan:

1. kutipan Arab persis dari sumber;
2. judul kitab dan pengarang;
3. mazhab (jika relevan);
4. edisi/sumber digital dan lisensi;
5. heading/bab dan halaman jika tersedia;
6. identitas file, part, dan rentang byte;
7. status verifikasi teks.

Ranking hasil adalah alat navigasi, bukan penilaian kekuatan dalil, tarjih, atau fatwa.

## Gerbang validasi

Workflow GitHub Actions memeriksa:

- metadata JSON dan identitas kitab;
- status hak redistribusi;
- SHA-256 setiap part dan teks gabungan;
- jumlah part, ukuran, dan checksum manifest;
- rentang byte setiap potongan dan checksum kutipan;
- UTF-8 yang valid;
- referensi posting token yang menunjuk ke nomor potongan yang sah;
- uji normalisasi Arab dan pencarian AND melalui modul browser.

## Status implementasi saat ini

- Al-Mabsut (Hanafi): 6 part, 3.867 potongan indeks.
- Al-Umm (Syafi'i): 3 part, 1.788 potongan indeks.
- Al-Mughni (Hanbali): 4 part, 2.708 potongan indeks.
- Al-Mudawwanah (Maliki): metadata-only sampai versi OpenITI dan hak distribusi yang tepat diverifikasi.
- Semua perubahan tahap ini berada di cabang `fiqh-import-preparation`.
- `index.html` tidak diubah, `main` tidak diubah, dan tidak ada deployment.
