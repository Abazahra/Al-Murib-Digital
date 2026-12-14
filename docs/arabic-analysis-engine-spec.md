# Spesifikasi Analisis Bahasa Arab Ilmiah — Al-Mu'rib Digital

Status: rancangan teknis tahap pertama; belum dihubungkan ke UI atau endpoint produksi.
Target branch: `fiqh-import-preparation`.

## 1. Tujuan

Membangun lapisan analisis yang menjelaskan bagaimana susunan kata bahasa Arab menghasilkan makna. Sistem tidak berhenti pada tasykil dan terjemahan, tetapi menguraikan bukti kebahasaan secara bertahap:

1. Teks sumber dan konteks.
2. Tasykil dengan tingkat keyakinan dan kemungkinan alternatif.
3. Analisis setiap kata: lema, akar kata, kategori, bentuk/wazan, dan fungsi.
4. Nahwu dan i'rab: 'amil, ma'mul, kedudukan, hukum, tanda, serta alasan.
5. Sharaf: shighah, bina', derivasi, dan dampak bentuk terhadap makna.
6. Balaghah: ma'ani, bayan, badi' jika memang ada indikasi tekstual.
7. Dalalah dan siyاق: makna lafaz dalam susunan dan konteksnya.
8. Implikasi pemahaman atau istidlal, hanya jika teks dan sumber pendukung memadai.
9. Rujukan yang dapat diperiksa: kitab, pengarang, bab/bagian, halaman atau penanda sumber yang benar-benar tersedia.

## 2. Prinsip ilmiah wajib

- Pisahkan dengan jelas: (a) teks asli, (b) keterangan eksplisit dari kitab/sumber, (c) analisis kebahasaan sistem, dan (d) inferensi atau kemungkinan.
- Jangan membuat kutipan matan, bait Alfiyyah, hadis, nomor halaman, jilid, atau atribusi yang tidak berhasil diverifikasi.
- Jika rujukan belum ditemukan, tulis "rujukan belum terverifikasi"; jangan mengisi dengan kutipan rekaan.
- Jangan menyatakan satu i'rab sebagai satu-satunya analisis jika susunan memungkinkan lebih dari satu wajah i'rab yang diakui.
- Beri alasan untuk setiap keputusan penting: tanda i'rab, 'amil, hubungan antarfrasa, bentuk kata, dan konteks.
- Nahwu dan sharaf membantu memahami dalalah, tetapi tidak sendirian menetapkan hukum fikih.
- Bedakan dalalah lughawiyyah, siyاق, pemahaman mufassir/muhaddits/fuqaha, dan kesimpulan usul fikih.
- Jika teks tidak cukup untuk memastikan konteks, nyatakan keterbatasannya dan minta konteks tambahan.
- Pertahankan ejaan dan byte teks sumber. Normalisasi hanya untuk pencarian; kutipan yang ditampilkan harus berasal dari sumber asli.

## 3. Bentuk keluaran analisis

### A. Ikhtisar teks
- Teks asli tanpa perubahan.
- Teks berharakat.
- Terjemahan.
- Jenis jumlah dan gambaran struktur.
- Catatan konteks dan tingkat kepastian.

### B. Tabel analisis kata
Setiap token sekurang-kurangnya memuat:
- urutan dan bentuk asli;
- bentuk berharakat;
- lema dan akar kata (atau alasan tidak dapat ditentukan);
- kategori kalimah;
- shighah/wazan dan ciri sharaf yang relevan;
- fungsi nahwu/kedudukan i'rab;
- hukum dan tanda i'rab atau status bina';
- 'amil dan hubungan sintaksis;
- alasan analisis;
- makna kata dalam konteks.

### C. Analisis susunan
- pemenggalan frasa dan klausa;
- relasi musnad-musnad ilayh;
- taqdim-ta'khir, hazf, taqdim, ta'kid, qasr, atau pola lain hanya jika terbukti;
- alternatif i'rab atau pembacaan bila relevan;
- dampak perbedaan analisis terhadap makna.

### D. Balaghah dan dalalah
- identifikasi fenomena yang benar-benar didukung teks;
- jelaskan indikator kebahasaannya;
- jelaskan makna literal dan kemungkinan makna kontekstual;
- tandai analisis yang bersifat dugaan.

### E. Hubungan dengan fikih
- tampilkan kutipan fikih dari korpus dengan identitas kitab dan lokasi yang tersedia;
- bandingkan pendapat mazhab hanya berdasarkan teks yang ditemukan;
- jelaskan jalur istidlal: lafaz, susunan, jenis dalalah, konteks, dan kaidah usul yang relevan;
- jangan menghasilkan fatwa otomatis atau menyamakan analisis gramatikal dengan keputusan hukum.

## 4. Integrasi dengan korpus fikih

Korpus saat ini memiliki empat kitab terindeks:
- Hanafi: Al-Mabsut.
- Maliki: Al-Mudawwanah al-Kubra.
- Syafi'i: Al-Umm.
- Hanbali: Al-Mughni.

Indeks pencarian adalah alat penemuan lokasi, bukan bukti bahwa hasil pencarian merupakan keseluruhan pendapat mazhab. Setiap hasil harus dibuka kembali ke teks sumber dan checksum diverifikasi oleh reader sebelum dikutip. Ketiadaan hasil tidak boleh ditafsirkan sebagai ketiadaan pendapat dalam mazhab tersebut.

## 5. Tahapan implementasi yang aman

1. **Kontrak data dan validator** — tetapkan skema keluaran analisis, status kepastian, alternatif i'rab, dan validasi referensi.
2. **Mesin analisis terpisah** — buat modul baru tanpa mengubah `index.html`, fungsi analisis lama, riwayat, OCR, atau endpoint AI.
3. **Uji contoh terkontrol** — mulai dengan jumlah sederhana dan teks turats yang memiliki rujukan nahwu/sharaf yang dapat diperiksa.
4. **Pengujian ilmiah** — cocokkan hasil dengan sumber tata bahasa yang teridentifikasi; catat kesalahan tasykil, i'rab, akar kata, dan atribusi.
5. **Pencarian lintas mazhab** — hubungkan analisis dalalah dengan pencarian empat kitab, sambil mempertahankan kutipan sumber.
6. **UI terpisah** — integrasi baru dilakukan setelah validator dan uji ilmiah lulus; jangan menimpa fungsi yang telah berjalan.
7. **Uji browser dan perangkat** — jalankan tes otomatis serta pemeriksaan tampilan desktop dan ponsel sebelum ada keputusan rilis.

## 6. Kriteria penerimaan

- Keluaran memenuhi skema dan lolos validator.
- Tidak ada referensi atau kutipan yang dibuat-buat.
- Setiap analisis i'rab penting menyertakan alasan.
- Alternatif yang masuk akal ditampilkan, bukan disembunyikan.
- Kutipan kitab fikih dapat dilacak ke sumber asli dan checksum.
- Kegagalan layanan AI tidak menghapus riwayat atau mengganggu fungsi lama.
- Tidak ada perubahan pada `main` atau produksi sebelum persetujuan dan pengujian terpisah.

## 7. Batasan tahap ini

Dokumen ini hanya menetapkan spesifikasi. Belum ada perubahan pada antarmuka, endpoint AI, konfigurasi rahasia, atau data produksi.