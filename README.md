# GymLog — Catatan Gym, Jadwal & Kalori

Web app statis (HTML + CSS + JavaScript murni) yang di-bundle dengan **Parcel 2**.

## Fitur
- **Hari Ini** — latihan sesuai jadwal hari ini, status sudah/belum latihan, ringkasan kalori & makro, 6 hari ke depan.
- **Latihan** — catat gerakan (set × reps × kg), durasi, berat badan, catatan. Tombol *Isi dari jadwal* otomatis mengisi gerakan + beban terakhir. Riwayat, total volume, tombol *Ulangi*, dan tabel rekor pribadi (PR).
- **Jadwal** — dua mode:
  - *Siklus berputar* (default: Upper → Lower → Istirahat, mulai 23 Nov 2026, jam 17:00)
  - *Per hari* Senin–Minggu
  Tulis gerakan satu per baris: `Bench Press 4x8`. Ada pratinjau 14 hari.
- **Kalori** — tulis makanan dalam bahasa sehari-hari, kalori & makro dihitung otomatis:
  - `2 piring nasi, ayam goreng 1 potong, tempe 2, es teh manis`
  - `dada ayam 150g + brokoli, susu 250ml, 1 scoop whey`
  - `sepiring nasi goreng sama telur ceplok`
  - `kue lapis 150 kkal` (kalori manual untuk makanan yang belum ada)
  ±120 makanan & minuman Indonesia sudah ada di database (`src/js/foods.js`), dan Anda bisa menambah **Makanan Saya** sendiri. Ada grafik 7 hari.
- **Data** — target kalori/protein, unduh & pulihkan backup JSON, hapus semua data.

Data disimpan di **localStorage browser** (per perangkat/browser). Gunakan menu *Data → Unduh backup* untuk memindahkan data.

## Menjalankan di komputer
```bash
npm install
npm start          # buka http://localhost:1234
```

## Build untuk hosting
```bash
npm run build      # hasil di folder dist/
```
Folder `dist/` berisi file statis siap upload ke hosting apa pun:
- **Netlify / Cloudflare Pages / Vercel** — build command `npm run build`, output/publish directory `dist`.
- **GitHub Pages** — upload isi `dist/` (sudah memakai `--public-url ./`, jadi aman di subfolder).
- **Hosting biasa / cPanel / Nginx** — upload isi `dist/` ke `public_html`.

## Struktur
```
src/
  index.html
  style.css
  js/
    app.js          # router tab
    store.js        # simpan/baca localStorage
    schedule.js     # jadwal default & logika siklus
    foods.js        # database makanan (per 100 g)
    parser.js       # pengurai teks makanan → kalori
    utils.js
    views/          # today, workout, plan, food, settings
```

## Menambah makanan ke database bawaan
Edit `src/js/foods.js`, tambah baris:
```js
['Nama', ['alias 1', 'alias 2'], kkal, protein, karbo, lemak, gramPerPorsi, '1 porsi', { satuan: gram }],
```
Semua nilai gizi per 100 g. Angka adalah perkiraan umum, bukan nilai laboratorium.
