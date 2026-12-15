# Rencana Pengadaan dan Integrasi Kitab — Al-Mu'rib Digital

Dokumen ini membedakan ketersediaan teks, kelayakan redistribusi, indeks pencarian, dan integrasi AI. Mencantumkan kitab di katalog tidak berarti teksnya sudah tersedia atau sudah dipakai AI.

## Status koleksi yang sudah ada di repositori

| Bidang | Kitab | Status saat ini |
|---|---|---|
| Nahwu | المقدمة الآجرومية — Al-Ajurrumiyyah | Teks OpenITI tersimpan; perlu proofreading ilmiah dan integrasi pencarian khusus |
| Fikih Hanafi | المبسوط — Al-Mabsut | Teks, indeks, dan reader tersedia |
| Fikih Syafi'i | الأم — Al-Umm | Teks, indeks, dan reader tersedia |
| Fikih Hanbali | المغني — Al-Mughni | Teks, indeks, dan reader tersedia |
| Fikih Maliki | المدونة — Al-Mudawwanah | Metadata saja; versi/izin spesifik belum lolos verifikasi |
| Tafsir | تفسير القرآن العظيم — Ibn Kathir | Teks 18 bagian dan indeks tersedia; integrasi/validasi jawaban AI tetap perlu diuji |

## Prioritas pengadaan yang sumber digitalnya sudah ditelusuri

| Prioritas | Kitab | Versi OpenITI | Status hak/teks | Pekerjaan berikutnya |
|---:|---|---|---|---|
| 1 | تفسير الجلالين — Tafsir al-Jalalayn | `0911Suyuti.TafsirJalalayn.JK000818-ara1` | `verified_open`; versi bersih, parateks editor dihapus; edisi cetak tidak disebut dalam YML | Impor, cocokkan 938.909 karakter dan 224.855 token OpenITI, indeks per surah |
| 2 | صحيح البخاري — Sahih al-Bukhari | `0256Bukhari.Sahih.JK000110-ara1` | `verified_open`; versi bersih; edisi Mustafa Dib al-Bugha, Dar Ibn Kathir/al-Yamama, 1407 H | Impor, cocokkan 2.349.294 karakter dan 609.626 token, pertahankan kitab/bab; jangan mengarang nomor hadis |
| 3 | فتح الباري — Fath al-Bari | `0852IbnHajarCasqalani.FathBari.JK000166-ara1` | `verified_open`; versi bersih; edisi Dar al-Ma'rifa, Beirut, ditranskripsi dari edisi yang dikaitkan dengan Muhibb al-Din al-Khatib | Impor, cocokkan 13.295.094 karakter dan 3.285.465 token; indeks sebagai syarah, bukan teks hadis primer |
| 4 | صحيح مسلم — Sahih Muslim | `0261Muslim.Sahih.JK000109-ara1` | `metadata_only`; YML belum membuktikan versi bersih/paratesk sudah diperiksa | Audit teks dan pilih versi yang hak serta materi editornya lolos sebelum impor |

Lisensi teks digital OpenITI: CC BY-NC-SA 4.0. Atribusi wajib, penggunaan komersial tidak diizinkan, dan adaptasi harus dibagikan dengan lisensi serupa. Status hak teks digital tidak boleh disamakan dengan izin untuk materi edisi modern lain.

## Balaghah: belum boleh mengimpor teks penuh

| Kitab | Status | Tindakan |
|---|---|---|
| البلاغة الواضحة — Al-Balaghah al-Wadihah | `metadata_only`; karya pedagogis modern; belum ditemukan lisensi/izin teks digital spesifik | Cari izin penerbit/pemegang hak atau versi yang secara eksplisit boleh didistribusikan |
| جواهر البلاغة — Jawahir al-Balaghah | `metadata_only`; edisi dan hak digital belum diverifikasi | Telusuri edisi domain publik dan hak digitalisasi; jangan menganggap semua PDF daring bebas disalin |

Sambil menunggu izin, aplikasi dapat menyediakan materi pengantar Balaghah yang ditulis sendiri, contoh kalimat orisinal, dan rujukan bibliografi. Materi orisinal tersebut harus diberi label sebagai penjelasan Al-Mu'rib, bukan kutipan kitab.

## Gerbang mutu wajib untuk setiap impor

1. Pin URL sumber dan commit/release OpenITI; simpan URI dan YML versi yang sama.
2. Periksa lisensi, atribusi, edisi, status CLEANED_VERSION, dan materi editor.
3. Unduh melalui workflow; jangan mengubah sumber mentah.
4. Cocokkan byte, karakter/token resmi, UTF-8, dan SHA-256.
5. Bangun indeks terpisah per disiplin; simpan heading, bab, penanda halaman/ayat/hadis hanya jika ada di sumber.
6. Uji pencarian dan pembacaan kutipan; setiap kutipan harus dapat ditelusuri ke file dan rentang byte.
7. Integrasikan ke AI hanya setelah indeks lulus; tampilkan sumber yang benar-benar ditemukan, bukan daftar kitab yang sekadar ada di katalog.
8. Uji hasil di desktop dan ponsel. Jangan mengubah fungsi produksi yang sudah berjalan tanpa pengujian regresi.

## Batas perubahan

Pendaftaran sumber dalam `library/sources.json` dan dokumen ini hanya merupakan tahap kurasi. Ini **bukan** klaim bahwa kitab-kitab tersebut sudah diunduh, diindeks, atau terhubung ke AI. Impor dan integrasi dilakukan sebagai tahap terpisah setelah validasi sumber.
