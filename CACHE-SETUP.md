# Menyiapkan Cache Analisis Bersama Al-Mu'rib Digital

## Tujuan
Menyimpan hasil analisis yang berhasil di satu cache server agar pengguna lain yang mengirim permintaan analisis identik dapat menerima hasil yang sama tanpa memanggil Gemini lagi.

## File
- Worker sumber: `worker-shared-cache.js`
- Worker analisis Gemini yang sudah ada tetap dipakai sebagai upstream:
  `https://almurib-gemini-api.al-murib-digital.workers.dev/analyze`

## Langkah konfigurasi Cloudflare (dilakukan satu kali)
1. Buat KV namespace baru bernama `ALMURIB_ANALYSIS_CACHE`.
2. Buat Worker baru bernama `almurib-shared-cache`.
3. Salin isi file `worker-shared-cache.js` ke editor Worker tersebut, lalu deploy.
4. Pada Worker baru, buka Settings > Bindings:
   - Tambahkan KV Namespace binding dengan Variable name `ANALYSIS_CACHE`, pilih namespace `ALMURIB_ANALYSIS_CACHE`.
5. Pada Settings > Variables and Secrets, tambahkan Secret:
   - Name: `GEMINI_WORKER_URL`
   - Value: `https://almurib-gemini-api.al-murib-digital.workers.dev/analyze`
6. Deploy ulang Worker setelah binding dan secret tersimpan.
7. Buka alamat Worker baru. Status harus menunjukkan `online`, `cache: true`, dan `upstreamConfigured: true`.

## Uji cache sebelum mengubah aplikasi
- Kirim satu analisis dari aplikasi setelah endpoint diarahkan ke Worker cache.
- Ulangi teks dan permintaan yang sama dari perangkat/browser lain.
- Respons pertama seharusnya memiliki header `X-Al-Murib-Cache: MISS`.
- Permintaan identik berikutnya seharusnya memiliki header `X-Al-Murib-Cache: HIT`.
- Cache menyimpan hanya respons sukses, dengan masa simpan 30 hari.

## Integrasi ke aplikasi
Setelah Worker baru terpasang dan tes status berhasil, ubah konstanta `apiUrl` di `index.html` menjadi:
`https://almurib-shared-cache.<subdomain-akun>.workers.dev/analyze`

Jangan mengubah URL aplikasi sebelum Worker baru aktif dan lolos tes. Dengan urutan ini, analisis yang sedang berjalan tidak terputus.

## Catatan batasan
- Cache hanya menghemat permintaan yang payload-nya identik. Teks sama tetapi konfigurasi prompt/model berbeda bisa menghasilkan kunci berbeda.
- Cache bersama tidak menghapus batas kuota Gemini untuk teks baru.
- Cache tidak boleh menyimpan kegagalan atau respons kuota habis.
- API key Gemini tetap berada di Worker Gemini yang sudah ada; jangan masukkan ke GitHub atau aplikasi browser.
