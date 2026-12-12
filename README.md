# Al-Mu'rib Digital

Aplikasi web mobile-first untuk analisis teks Arab/kitab gundul: harakat, Nahwu, Sharaf, Balaghah, konteks Tafsir/Hadis, dan referensi kitab.

## Deploy gratis ke GitHub Pages
1. Buat repository **Al-Murib-Digital** pada akun `encepyuyus-lab` (Public atau Private; GitHub Pages untuk repository public tersedia gratis pada GitHub Free).
2. Unggah seluruh isi folder ini ke root repository, terutama `index.html`, `manifest.webmanifest`, `service-worker.js`, dan folder `icons`.
3. Buka **Settings → Pages**.
4. Pada **Build and deployment**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu **Save**.
5. Tunggu proses publikasi, kemudian buka URL Pages yang ditampilkan GitHub.
6. Di HP Android, buka URL tersebut di Chrome → menu ⋮ → **Tambahkan ke layar utama** / **Install app**.

## Catatan
- Aplikasi menggunakan Gemini API untuk analisis AI. Masukkan API Key sendiri melalui menu Pengaturan di aplikasi.
- Jangan pernah menaruh API Key di file HTML atau repository.
- API Key yang dimasukkan di aplikasi disimpan di localStorage browser perangkat tersebut. Jangan gunakan kunci yang memiliki akses sensitif atau kuota besar.
- PWA menyimpan kerangka aplikasi (app shell) untuk membantu pemuatan ulang; proses analisis Gemini tetap memerlukan koneksi internet.
- Tailwind, Lucide, Google Fonts, dan Gemini API menggunakan layanan eksternal sehingga fitur/tampilan tertentu memerlukan internet.
- Logika aplikasi utama dipertahankan; perubahan pada paket ini terbatas pada metadata PWA, ikon, manifest, dan service worker.
