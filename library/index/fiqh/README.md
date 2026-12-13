# Indeks pencarian dan pembacaan kitab fikih

Folder ini berisi data turunan dari teks OpenITI yang telah diverifikasi. Berkas sumber asli di library/fiqh/ tidak diubah.

## Paket yang dihasilkan

- catalog.json: katalog kecil untuk memilih kitab dan menemukan paket indeks.
- <slug>/chunks.json.gz: potongan bacaan dengan nomor bagian, rentang byte UTF-8, checksum kutipan, heading, penanda halaman asli, dan cuplikan.
- <slug>/search-index.json.gz: inverted index token Arab ke nomor potongan.
- Berkas mARkdown sumber tetap menjadi sumber bacaan kanonik. Pembaca mengambil bagian sumber yang tercantum pada katalog dan menggunakan rentang byte.

## Aturan pencarian

Pencarian mendukung bentuk Arab asli dan bentuk pencocokan ternormalisasi: NFC, penghapusan harakat/tatwil untuk pencocokan, penyatuan variasi alif, serta penyatuan alif maqsurah ke ya. Kutipan yang ditampilkan harus selalu diambil dari teks asli, bukan dari teks normalisasi.

## Aturan pembacaan dan sitasi

Setiap hasil memiliki source_file, part, start_byte, end_byte, text_sha256, heading, dan page_markers. Penanda halaman hanya ditampilkan bila ada pada teks sumber. Jangan membuat nomor halaman dari urutan potongan.

Antarmuka Perpustakaan Fikih telah diintegrasikan pada `index.html` di cabang `fiqh-import-preparation` melalui tab Fikih. Pengguna dapat memilih kitab, mencari kata/frasa Arab, membuka cuplikan, lalu membaca kutipan dari sumber asli. Integrasi ini belum digabung ke `main` dan belum di-deploy; uji browser nyata pada desktop dan ponsel masih menjadi gerbang sebelum rilis.

Modul browser tersedia di `reader.mjs`: `loadFiqhCatalog()`, `loadFiqhBook(bookId)`, `searchChunks(chunks, terms, query, limit)`, dan `readFiqhChunk(book, chunk)`. Modul mendekompresi paket gzip, menormalisasi kata Arab untuk pencocokan, mengambil bagian sumber saat pembaca membuka potongan, lalu memverifikasi SHA-256 bagian dan kutipan. Pemeriksaan statis sintaks skrip inline dan kelengkapan UI tersedia melalui `node scripts/test_fiqh_ui.mjs`; workflow `Test fiqh library UI` menjalankan pemeriksaan tersebut pada cabang persiapan. Hasil pencarian adalah alat navigasi ke sumber, bukan fatwa, tarjih, atau penilaian kekuatan dalil.

## Hak penggunaan

Teks digital OpenITI yang menjadi dasar paket ini berlisensi CC BY-NC-SA 4.0. Cantumkan atribusi OpenITI, larangan penggunaan komersial, dan kewajiban ShareAlike pada setiap distribusi adaptasi. Periksa metadata dan manifest masing-masing kitab.

## Rebuild

Jalankan workflow Build verified fiqh search and reader indexes pada cabang fiqh-import-preparation, atau jalankan python3 scripts/build_fiqh_index.py dari root repositori.
