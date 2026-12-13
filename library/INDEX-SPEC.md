# Spesifikasi Indeks Pencarian Perpustakaan

Status: rancangan data dan validasi; belum terhubung ke UI atau mesin analisis.

## Sasaran

Pencarian harus mengembalikan kutipan Arab yang dapat ditelusuri kembali ke berkas sumber dan lokasi aslinya. AI bukan sumber primer: AI hanya boleh merangkum atau menjelaskan hasil yang ditemukan dan harus menyertakan rujukan.

## Prinsip arsitektur

1. **Raw source immutable** — simpan berkas OpenITI mARkdown apa adanya; jangan menimpa atau membersihkan teks sumber.
2. **Metadata terpisah** — identitas kitab, pengarang, mazhab, edisi, lisensi, URI, dan checksum berada di registry.
3. **Derived index** — hasil parsing, normalisasi, tokenisasi, dan chunk dibuat ulang dari sumber; jangan dianggap sebagai teks edisi baru.
4. **Traceability** — setiap hasil harus menyimpan file path, part, byte offsets, heading, dan page marker bila tersedia.
5. **Rights-aware** — hanya status `verified_open` dan `public_domain_reviewed` yang boleh masuk indeks teks penuh yang didistribusikan. Metadata-only hanya dapat dicari sebagai metadata.
6. **No fabricated pagination** — halaman hanya ditampilkan jika penanda halaman sumber tersedia dan tervalidasi.

## Struktur entri kitab

Registry `library/sources.json` adalah sumber metadata tingkat kitab. Setiap entri teks yang diimpor wajib memiliki:

- `id`, `title_ar`, `title_id`
- `author`, `author_death_hijri`
- `discipline`, `madhhab`, `work_type`
- `edition_publisher`, `editor`, `edition_year`
- `source_name`, `source_url`, `source_uri`, `source_doi`, `source_version_id`
- `license`, `license_url`, `verification_status`, `attribution`
- `redistribution_allowed`, `commercial_use_allowed`, `adaptation_sharealike_required`
- `editorial_material_reviewed`, `text_imported`
- `text_checksum_sha256`, `text_format`, `last_verified_at`

Nilai hak yang tidak diketahui harus tetap null/unknown. Jangan mengubahnya menjadi true secara asumsi.

## Format dokumen indeks (target)

Satu record per potongan teks, disimpan sebagai JSONL atau diimpor ke database lokal saat proses build:

```json
{
  "schema_version": 1,
  "chunk_id": "tafsir-ibn-kathir:part-01:000001",
  "book_id": "tafsir-ibn-kathir-openiti-2020-2-3",
  "madhhab": null,
  "discipline": "tafsir",
  "source_file": "library/tafsir/ibn-kathir/part-01.mARkdown",
  "part_number": 1,
  "start_byte": 0,
  "end_byte": 2400,
  "text_sha256": "sha256-of-exact-chunk-bytes",
  "heading_path": [],
  "page_marker": null,
  "text": "Exact source excerpt; no AI rewriting",
  "search_text_normalized": "normalized Arabic used only for matching"
}
```

Offset byte dihitung terhadap file UTF-8 asli, bukan karakter JavaScript. Rentang menggunakan awal inklusif dan akhir eksklusif. Batas chunk tidak boleh memotong kata atau unit heading; simpan teks asli dan normalisasi terpisah.

## Normalisasi pencarian Arab

Buat beberapa bentuk pencarian tanpa mengubah kutipan sumber:
- normalisasi Unicode ke NFC;
- samakan variasi alif/hamzah untuk jalur pencarian tambahan;
- opsi pencarian tanpa harakat;
- normalisasi tatwil dan spasi;
- pertahankan bentuk asli untuk hasil yang ditampilkan;
- jangan hapus huruf atau tanda baca dari teks kutipan sumber.

Pencarian harus mendukung dua jalur: exact phrase pada teks asli dan pencarian ternormalisasi. Hasil ternormalisasi tetap menampilkan teks sumber asli.

## Strategi pengindeksan

- Fase awal: generator indeks offline dari file mARkdown; output berupa manifest dan JSONL terkompresi per kitab.
- Fase aplikasi: gunakan indeks lokal yang sesuai dengan platform (misalnya SQLite FTS5 pada build yang mendukung SQLite, atau inverted index ringan di IndexedDB untuk GitHub Pages statis).
- Jangan mengirim seluruh korpus besar ke browser sekaligus. Muat manifest kecil dahulu, kemudian paket indeks per kitab/mazhab sesuai kebutuhan.
- Pencarian lintas mazhab menggabungkan hasil dengan filter mazhab, kitab, pengarang, dan bidang.
- Ranking hasil mengutamakan kecocokan frasa, lalu kecocokan token; ranking tidak boleh dianggap sebagai penilaian kekuatan dalil.

## Bentuk hasil pencarian

Setiap hasil minimum menampilkan:
1. kutipan Arab persis;
2. judul kitab dan pengarang;
3. mazhab (jika relevan);
4. edisi/sumber digital dan lisensi;
5. heading/bab dan halaman jika tersedia;
6. tautan atau identitas file sumber;
7. status verifikasi teks.

## Gerbang validasi sebelum integrasi

- JSON metadata valid dan semua ID unik;
- setiap teks yang diimpor memiliki checksum SHA-256;
- semua part terdaftar, urut, dan dapat digabung ulang;
- tidak ada part hilang atau duplikat;
- setiap chunk dapat dipetakan ke byte range sumber;
- uji pencarian exact dan tanpa harakat;
- uji kutipan balik (reconstruct excerpt from source offsets);
- hasil metadata-only tidak pernah mengeluarkan teks penuh;
- lisensi dan atribusi muncul pada tampilan sumber.

## Batas ruang lingkup saat ini

Dokumen ini tidak mengubah `index.html`, tidak mengaktifkan pencarian aplikasi, tidak menambahkan API key, dan tidak menyatakan teks kitab fikih sudah tersedia. Tahap berikutnya adalah verifikasi rekaman versi sumber satu per satu.
