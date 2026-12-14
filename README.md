# SKD CPNS 2026 — Materi Lengkap & Simulasi CAT BKN

Aplikasi web pembelajaran lengkap dan simulator ujian **CAT BKN SKD CPNS 2026** berdasarkan **Keputusan Menteri PANRB Nomor 674 Tahun 2026** (110 soal: 30 TWK + 35 TIU + 45 TKP, durasi 100 menit standar / 130 menit disabilitas netra, skor maksimal 550).

- **Live GitHub Pages:** https://rizkyngrh69.github.io/cpns-2026-cat/
- **Silabus Cetak:** [`output/SILABUS_SKD_CPNS_2026.md`](output/SILABUS_SKD_CPNS_2026.md)

## Fitur Utama

1. **17 Modul Materi Lengkap (TWK, TIU, TKP)** — dilengkapi Ringkasan & Jebakan FR, Flashcard interaktif, dan Latihan Mini.
2. **Pustaka Google Drive (94 File)** — indeks materi & soal asli dengan filter TWK/TIU/TKP, pratinjau teks, dan tautan langsung ke Google Drive.
3. **Simulator CAT BKN Autentik** — timer real-time, `Simpan dan Lanjutkan`, `Lewatkan Soal Ini`, `Tandai Ragu-Ragu`, navigasi nomor soal hijau/merah/kuning, pintasan keyboard, dan **Skor Langsung & Pembahasan**.
4. **Bank Soal Lengkap:**
   - **5 Paket Standar SKD 2026** (550 soal unik + 25 soal Figural SVG).
   - **Paket Soal Asli Google Drive** (432 soal terverifikasi: 2 Paket Penuh 110 soal + Bank Soal Asli TWK/TIU/TKP) dengan tautan sumber dokumen asli.
   - **Import Paket Soal JSON** untuk menambahkan bank soal pribadi.

## Menjalankan Secara Lokal

- **Tanpa Server (`file://`):** Buka `web/index.html` langsung di peramban.
- **Dengan Node.js:**
  ```bash
  node scripts/serve.mjs
  ```
  Lalu buka `http://127.0.0.1:4173/`.

## Pengujian & Build

```bash
node scripts/validate_data.mjs
node scripts/build_web.mjs
node scripts/test_cat_engine.mjs
```
