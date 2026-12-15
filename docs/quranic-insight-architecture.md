# Al-Murib Qur'anic Insight — rancangan modul terisolasi

Status: rancangan implementasi awal  
Target branch: `fiqh-import-preparation`  
Batas perubahan: tidak mengubah `main`, `index.html`, data produksi, atau konfigurasi deployment.

## 1. Tujuan

Mengembangkan aplikasi sumber `Aplikasi Tadabbur & Analisis Ayat Al-Qur'an.html` menjadi modul kajian ayat yang terintegrasi secara konseptual dengan Al-Murib Digital, tetapi secara teknis tetap terisolasi. Modul ini memperluas kajian dari analisis satu kata/teks Arab ke analisis ayat dalam konteks mushaf, tafsir, bahasa, munasabah, dan tadabbur.

Nama kerja: **Al-Murib Qur'anic Insight**  
Deskripsi: *Tafsir, Tadabbur, Munasabah & Analisis Bahasa Al-Qur'an*.

## 2. Temuan audit sumber awal

Sumber HTML awal sudah memiliki:
- pemilihan surah dan nomor ayat;
- tampilan ayat fokus beserta ayat sebelum dan sesudah;
- sembilan bidang keluaran dalam skema prompt: munasabah ayat, munasabah surah, diksi, nahwu, sharaf, ma'ani, konteks historis, relevansi masa kini, dan kesimpulan;
- hasil analisis yang dapat disalin;
- opsi Gemini API key yang disimpan pada `localStorage` dan dikirim melalui query parameter URL.

Risiko yang wajib diperbaiki sebelum produksi:
1. **Fallback semu.** Fungsi fallback membentuk uraian nahwu, sharaf, balaghah, munasabah, dan sejarah generik tanpa membuktikan bahwa uraian tersebut benar-benar diturunkan dari ayat yang dipilih. Fallback ini tidak boleh ditampilkan sebagai hasil analisis ilmiah.
2. **Klaim tanpa rujukan.** Prompt meminta akar kata, i'rab, sinonim, asbabun nuzul, dan hubungan antar-surah tanpa mewajibkan sumber yang dapat diperiksa.
3. **Keamanan kunci.** Kunci API pada browser/localStorage dan query URL bukan pola yang layak untuk layanan bersama. Modul harus memakai endpoint server/proxy yang sudah tersedia dan telah diverifikasi, atau tetap menyediakan mode non-AI; jangan menanam secret dalam HTML/repository.
4. **Sumber ayat.** Teks Arab, terjemahan, nomor ayat, dan metadata surah harus berasal dari satu sumber kanonik yang konsisten. Sumber, edisi, dan lisensi harus dicatat.
5. **Keterpisahan kode.** Variabel global, fungsi global, CSS generik, dan ID DOM dari HTML lama berisiko bertabrakan dengan aplikasi utama.

## 3. Prinsip epistemik dan label bukti

Setiap bagian hasil harus memiliki status yang jelas:
- **Teks sumber:** teks ayat/terjemahan/metadata yang ditampilkan dari sumber teridentifikasi.
- **Kutipan rujukan:** kutipan kitab atau tafsir yang benar-benar tersedia dalam korpus, disertai judul kitab, pengarang, lokasi/bab/halaman atau pengenal bagian bila tersedia.
- **Analisis terverifikasi:** hasil yang ditopang data atau aturan mesin yang telah diuji.
- **Sintesis AI:** penjelasan bantu yang mengutip sumber yang dipakai dan memisahkan fakta dari interpretasi.
- **Belum terverifikasi:** akar kata, i'rab, riwayat, munasabah, atau klaim lain yang belum memiliki dukungan memadai.

Dilarang mengubah status “belum diketahui” menjadi jawaban yang terdengar meyakinkan. Jika sumber tidak ditemukan, tampilkan “belum ditemukan dalam sumber yang tersedia”, bukan membuat kutipan atau riwayat.

## 4. Susunan modul

### A. Identitas ayat dan siyaq
- pemilih surah/ayat;
- teks ayat fokus dan konteks sebelum/sesudah;
- pilihan rentang konteks lebih luas (misalnya beberapa ayat sebelum/sesudah);
- metadata surah dan sumber teks/terjemahan.

### B. Tafsir berbasis kitab
- tampilkan sumber tafsir yang benar-benar tersedia;
- pisahkan pendapat tiap mufassir;
- jangan menyatukan perbedaan pendapat tanpa menjelaskan atribusinya;
- tampilkan kutipan singkat dan tautan/lokasi sumber bila tersedia;
- bedakan riwayat, penjelasan mufassir, dan sintesis.

### C. Munasabah
- hubungan ayat dengan ayat sebelumnya/sesudahnya;
- hubungan dengan tema bagian atau surah;
- hubungan antar-surah hanya jika ada rujukan atau argumen yang jelas;
- beri label “analisis struktural” bila hanya berdasarkan susunan teks, bukan nukilan ulama.

### D. Analisis bahasa
- diksi dan medan makna;
- akar kata dan derivasi sharaf;
- struktur nahwu/i'rab;
- ma'ani, bayan, dan badi';
- bandingkan sinonim hanya jika perbedaan makna dapat didukung kamus/kitab bahasa atau tafsir;
- hubungkan dengan mesin bahasa Arab Al-Murib yang sudah ada, bukan membuat mesin duplikat.

### E. Asbabun nuzul dan konteks sejarah
- tampilkan riwayat beserta sumber dan penilaian yang tersedia;
- bedakan riwayat sahih, hasan, dhaif, mursal, dan keterangan tanpa sanad sesuai sumber;
- jika tidak ada riwayat yang dapat dipastikan, nyatakan secara eksplisit;
- jangan menyimpulkan sebab turun hanya dari tema ayat atau kategori Makkiyah/Madaniyah.

### F. Tadabbur dan relevansi
- pisahkan makna yang dijelaskan tafsir dari refleksi/penerapan kontemporer;
- tandai bagian refleksi sebagai tadabbur, bukan tafsir riwayat;
- jangan mengklaim satu penerapan modern sebagai satu-satunya maksud ayat.

### G. Narasi sintesis
- ringkasan terstruktur yang merangkum hasil sebelumnya;
- setiap klaim penting merujuk kembali pada bagian sumber;
- tampilkan batasan dan ketidakpastian, bukan hanya kesimpulan tegas.

## 5. Arsitektur teknis

- Bangun sebagai modul/folder mandiri, dengan namespace JS dan CSS khusus; hindari fungsi global generik dan ID yang berpotensi sama.
- Jangan menyisipkan HTML sumber langsung ke `index.html`.
- Integrasi navigasi ke aplikasi utama baru dilakukan setelah modul lulus uji dan mendapat persetujuan perubahan entry point.
- Gunakan satu Quran data adapter sebagai pintu masuk teks Arab, terjemahan, metadata, dan nomor ayat.
- Gunakan adapter terpisah untuk korpus tafsir dan korpus bahasa Arab. Adapter tidak boleh mengarang data saat sumber kosong.
- Gunakan endpoint AI server-side yang telah diverifikasi pada proyek. Jika endpoint belum terverifikasi, nonaktifkan analisis AI dan tetap tampilkan data sumber.
- Jangan menaruh API key di query URL, localStorage untuk kredensial bersama, file HTML, atau repository.
- Cache hanya data publik yang bersumber jelas; jangan menyimpan secret atau mencampur hasil AI dengan teks sumber.

## 6. Tahapan pengerjaan

1. **Audit kompatibilitas:** pastikan struktur repo, endpoint AI yang benar-benar aktif, sumber Quran yang digunakan, dan sumber tafsir yang tersedia.
2. **Fondasi modul mandiri:** buat halaman/komponen terisolasi, kontrak data, status bukti, dan penanganan error.
3. **Sumber Quran dan siyaq:** validasi nomor ayat, batas awal/akhir surah, teks, terjemahan, dan sumber.
4. **Tafsir dan referensi:** hubungkan hanya kitab yang sudah ada/terverifikasi di repo; jangan mengklaim koleksi yang belum diimpor.
5. **Analisis bahasa:** integrasikan mesin Al-Murib yang sudah ada melalui adapter, dengan status belum terverifikasi untuk hasil yang tidak didukung.
6. **AI sebagai asisten:** prompt berbasis sumber yang tersedia, keluaran terstruktur, atribusi, dan larangan mengarang rujukan.
7. **Uji regresi:** pastikan halaman utama dan seluruh menu lama tidak berubah; uji desktop, ponsel, koneksi lambat, API gagal, ayat pertama/terakhir surah, dan hasil tanpa sumber.
8. **Integrasi navigasi:** hanya setelah persetujuan terpisah; perubahan entry point tidak termasuk tahap awal ini.

## 7. Kriteria penerimaan

- Modul dapat dibuka terpisah dan tidak mengubah perilaku halaman utama.
- Teks ayat dan terjemahan memiliki sumber yang dapat diidentifikasi.
- Tidak ada fallback yang mengarang i'rab, akar kata, asbabun nuzul, atau munasabah.
- Semua kutipan kitab/tafsir memiliki atribusi yang dapat ditelusuri.
- Hasil AI selalu dibedakan dari teks dan kutipan sumber.
- Kegagalan API tidak merusak halaman atau menampilkan hasil palsu.
- Tidak ada API key/secret di HTML, browser storage, URL, atau commit.
- Uji otomatis dan uji manual utama lulus sebelum integrasi ke menu utama.

## 8. Batas tahap ini

Dokumen ini adalah spesifikasi dan pagar mutu. Belum ada perubahan pada `index.html`, belum ada integrasi menu, belum ada deployment, dan belum ada klaim bahwa sumber Quran/tafsir atau endpoint AI telah diverifikasi.
