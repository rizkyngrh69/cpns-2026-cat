import json
from pathlib import Path

ROOT = Path(r"D:\Projects\cpns-2026-cat")
RAW = ROOT / "raw"
MANIFEST = json.loads((RAW / "gdrive_manifest.json").read_text(encoding="utf-8"))

# Build filename -> driveUrl lookup
URL_MAP = {}
for m in MANIFEST:
    URL_MAP[m["safeFilename"]] = {
        "filename": m["safeFilename"],
        "driveUrl": m["driveUrl"],
        "folderLabel": m["folderLabel"],
    }


def resolve_sources(filenames: list[str]) -> list[dict]:
    out = []
    for fn in filenames:
        if fn in URL_MAP:
            out.append(URL_MAP[fn])
    return out


def upsert_section(mod: dict, sec: dict):
    sections = mod.get("sections", [])
    heading = sec["heading"]
    for i, s in enumerate(sections):
        if s.get("heading") == heading:
            sections[i] = sec
            return
    sections.append(sec)


def upsert_flashcards(mod: dict, cards: list[dict]):
    existing = mod.get("flashcards", [])
    by_id = {c["id"]: i for i, c in enumerate(existing)}
    for c in cards:
        if c["id"] in by_id:
            existing[by_id[c["id"]]] = c
        else:
            existing.append(c)


# --- TWK ENRICHMENTS ---
twk_mods = json.loads((RAW / "study_twk.json").read_text(encoding="utf-8"))
twk_by_id = {m["id"]: m for m in twk_mods}

twk_by_id["twk-01"]["driveSources"] = resolve_sources([
    "TWK Nasionalisme.pdf",
    "RANGKUMAN_MATERI_TES_WAWASAN_KEBANGSAAN.pdf",
    "WAWASAN_KEBANGSAAN.pdf",
])
upsert_section(twk_by_id["twk-01"], {
    "heading": "5 Bentuk Nasionalisme Menurut Teori Politik (Materi Drive)",
    "body": [
        "Berdasarkan rangkuman materi TWK di Google Drive, terdapat lima bentuk utama nasionalisme yang kerap dijadikan latar konsep soal penalaran:"
    ],
    "table": {
        "headers": ["Bentuk Nasionalisme", "Dasar Kebenaran Politik & Tokoh", "Catatan Penting"],
        "rows": [
            ["Nasionalisme Kewarganegaraan (Sipil)", "Partisipasi aktif rakyat ('kehendak rakyat' / kontrak sosial); Jean-Jacques Rousseau (Du Contrat Social).", "Model yang selaras dengan negara hukum demokratis seperti Indonesia."],
            ["Nasionalisme Etnis", "Budaya asal atau garis keturunan etnis (konsep Volk); Johann Gottfried von Herder.", "Berisiko memicu eksklusivitas apabila tidak dibingkai persatuan sipil."],
            ["Nasionalisme Romantik (Organik)", "Perwujudan tradisi/kisah romantik ras atau bangsa.", "Menekankan heroisme sejarah dan simbol adat kolektif."],
            ["Nasionalisme Budaya", "Budaya bersama sebagai pemersatu, melampaui warna kulit atau ras.", "Menekankan akulturasi nilai budaya nasional."],
            ["Nasionalisme Kenegaraan", "Gabungan nasionalisme sipil dan etnis yang menempatkan kejayaan negara di atas hak universal.", "Jika ekstrem dapat mengarah ke otoritarianisme/chauvinisme."]
        ]
    }
})
upsert_flashcards(twk_by_id["twk-01"], [
    {"id": "fc-twk01-gd1", "front": "Siapa penggagas Nasionalisme Sipil dan karya terkenalnya?", "back": "Jean-Jacques Rousseau melalui karya Du Contrat Social (Kontrak Sosial) yang menekankan kehendak rakyat."},
    {"id": "fc-twk01-gd2", "front": "Apa beda Nasionalisme Etnis (Herder) dengan Nasionalisme Sipil?", "back": "Nasionalisme Etnis bertumpu pada kesamaan asal-usul/budaya (Volk), sedangkan Nasionalisme Sipil bertumpu pada partisipasi kewarganegaraan yang setara."}
])

twk_by_id["twk-02"]["driveSources"] = resolve_sources([
    "TWK Integritas.pdf",
    "Materi TWK Integritas.pdf",
])
upsert_section(twk_by_id["twk-02"], {
    "heading": "Fungsi, 5 Manfaat Integritas & 7 Bentuk Korupsi (UU No. 20/2001 jo. UU 31/1999)",
    "body": [
        "Materi TWK Integritas membagi fungsi integritas menjadi dua: Cognitive Functions (kecerdasan moral dan self-insight/refleksi diri) dan Affective Functions (hati nurani/conscience dan self-regard). Integritas juga memberi 5 manfaat: Fisik (siap bekerja), Intelektual (optimalkan nalar), Emosional (empati & solidaritas), Spiritual (kebijaksanaan), dan Sosial (kekompakan).",
        "UU Tipikor mengelompokkan 7 bentuk tindak pidana korupsi yang wajib dikenali ASN: (1) Kerugian keuangan negara, (2) Suap-menyuap, (3) Penggelapan dalam jabatan, (4) Pemerasan, (5) Perbuatan curang, (6) Benturan kepentingan dalam pengadaan, dan (7) Gratifikasi."
    ],
    "callout": {
        "type": "law",
        "title": "Strategi Preventif Pemberantasan Korupsi",
        "text": "Selain penindakan represif, upaya preventif dilakukan dengan memperbaiki sistem pelayanan publik, transparansi pengadaan (e-procurement), serta pelaporan LHKPN dan gratifikasi."
    }
})
upsert_flashcards(twk_by_id["twk-02"], [
    {"id": "fc-twk02-gd1", "front": "Sebutkan 7 bentuk korupsi menurut UU Tipikor!", "back": "Kerugian keuangan negara, suap-menyuap, penggelapan dalam jabatan, pemerasan, perbuatan curang, benturan kepentingan dalam pengadaan, dan gratifikasi."},
    {"id": "fc-twk02-gd2", "front": "Apa beda fungsi kognitif dan afektif integritas?", "back": "Fungsi kognitif menjaga kecerdasan moral & refleksi diri; fungsi afektif memelihara hati nurani (conscience) dan kehormatan diri."}
])

twk_by_id["twk-03"]["driveSources"] = resolve_sources([
    "TWK Bela Negara.pdf",
    "BELA NEGARA 2.pdf",
    "MODUL BELA NEGARA.pdf",
    "TWK SUB BELA NEGARA.pdf",
])
upsert_section(twk_by_id["twk-03"], {
    "heading": "Fungsi, 5 Tujuan & Contoh Nyata Bela Negara Sipil (Materi Drive)",
    "body": [
        "Materi Bela Negara menekankan 3 fungsi (mempertahankan negara dari berbagai ancaman, menjaga keutuhan wilayah, dan kewajiban tiap warga negara) serta 5 tujuan (mempertahankan kelangsungan hidup bangsa, melestarikan budaya, menjalankan nilai Pancasila & UUD 1945, berbuat terbaik bagi bangsa, dan menjaga identitas/integritas negara).",
        "Contoh bela negara sipil non-militer: melestarikan budaya daerah agar tidak diklaim negara lain, pelajar/ASN rajin belajar untuk menyaring disinformasi asing, taat hukum untuk menciptakan ketertiban, serta meninggalkan korupsi yang merampas hak kesejahteraan warga lain."
    ]
})
upsert_flashcards(twk_by_id["twk-03"], [
    {"id": "fc-twk03-gd1", "front": "Mengapa meninggalkan korupsi termasuk wujud Bela Negara?", "back": "Karena korupsi merampas hak warga negara atas kesejahteraan dan melemahkan ketahanan ekonomi serta integritas bangsa."}
])

twk_by_id["twk-04"]["driveSources"] = resolve_sources([
    "Tabel Praktis UUD 1945.pdf",
    "TWK Pilar Kebangsaan.pdf",
    "Materi - Hafalan UUD 1945 Amandemen.pdf",
    "Materi - Modul Pancasila.pdf",
    "EMPAT PILAR Berbangsa dan Bernegara (TWK).pdf",
])
upsert_section(twk_by_id["twk-04"], {
    "heading": "Tabel Praktis UUD 1945: Pilpres, Pemakzulan & Penggantian Presiden (Pasal 6A, 7A–7C, 8)",
    "body": [
        "Pilar Negara juga menuntut pemahaman philosophische grondslag (Pancasila sebagai sistem keyakinan bersama) dan alasan pendiri bangsa memilih bentuk negara kesatuan NKRI untuk mematahkan strategi pecah belah (devide et impera). Berikut ringkasan pasal-pasal krusial dari Tabel Praktis UUD 1945:"
    ],
    "table": {
        "headers": ["Pasal UUD 1945", "Aturan Konstitusi Kunci"],
        "rows": [
            ["Pasal 6A", "Presiden/Wapres dipilih langsung 1 pasangan; menang jika >50% suara nasional dan min. 20% di lebih dari 1/2 jumlah provinsi (jika tidak, putaran ke-2)."],
            ["Pasal 7A & 7B", "Pemakzulan: DPR usul ke MK (didukung min. 2/3 hadir dari min. 2/3 anggota DPR) -> MK periksa maks. 90 hari -> MPR putuskan maks. 30 hari."],
            ["Pasal 7C", "Presiden tidak dapat membekukan dan/atau membubarkan Dewan Perwakilan Rakyat (DPR)."],
            ["Pasal 8 Ayat (1)–(3)", "Jika Presiden mangkat/berhenti diganti Wapres; jika Wapres kosong, MPR pilih dari 2 calon usul Presiden maks. 60 hari; jika keduanya mangkat/berhenti serentak, tugas kepresidenan dilaksanakan Triumvirat (Menlu, Mendagri, Menhan) dan MPR pilih maks. 30 hari."]
        ]
    }
})
upsert_flashcards(twk_by_id["twk-04"], [
    {"id": "fc-twk04-gd1", "front": "Berapa batas waktu MK dan MPR memproses usulan pemakzulan Presiden (Pasal 7B)?", "back": "MK wajib memeriksa dan memutus paling lama 90 hari; jika terbukti, MPR wajib bersidang memutus paling lama 30 hari."},
    {"id": "fc-twk04-gd2", "front": "Siapa Triumvirat pelaksana tugas kepresidenan jika Presiden & Wapres mangkat bersamaan (Pasal 8 Ayat 3)?", "back": "Menteri Luar Negeri, Menteri Dalam Negeri, dan Menteri Pertahanan secara bersama-sama (hingga MPR memilih paling lambat 30 hari)."}
])

twk_by_id["twk-05"]["driveSources"] = resolve_sources([
    "BAHASA INDONESIA.pdf",
    "Bahasa Indonesia(1).pdf",
])
upsert_section(twk_by_id["twk-05"], {
    "heading": "Ringkasan Tanda Baca Krusial (Titik Dua & Tanda Hubung) — Materi Drive",
    "body": [
        "1) Tanda Titik Dua (:) dipakai pada akhir suatu pernyataan lengkap yang diikuti pemerian atau penjelasan (contoh: 'Peserta membawa perlengkapan berikut: KTP, kartu ujian, dan pensil.'), dan tidak dipakai jika pemerian tersebut merupakan pelengkap yang mengakhiri pernyataan langsung setelah kata kerja.",
        "2) Tanda Hubung (-) berfungsi menyambung suku kata yang terpisah pergantian baris, menyambung unsur kata ulang, serta merangkai imbuhan dengan singkatan kapital (ber-KTP) atau kata berhuruf awal kapital (se-Indonesia)."
    ]
})

(RAW / "study_twk.json").write_text(json.dumps(twk_mods, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# --- TIU ENRICHMENTS ---
tiu_mods = json.loads((RAW / "study_tiu.json").read_text(encoding="utf-8"))
tiu_by_id = {m["id"]: m for m in tiu_mods}

tiu_by_id["tiu-01"]["driveSources"] = resolve_sources([
    "TIU VERBAL.pdf",
    "TIU.pdf",
    "SEMUA MATERI TIU.pdf",
])

tiu_by_id["tiu-02"]["driveSources"] = resolve_sources([
    "TIU VERBAL.pdf",
    "MATERI TIU penalaran SILOGISME dan ANALITIK.pdf",
    "PENALARAN LOGIS.pdf",
])
upsert_section(tiu_by_id["tiu-02"], {
    "heading": "5 Pola Analisis Diagram Venn Silogisme (Materi Drive)",
    "body": [
        "Saat premis sulit diselesaikan dengan rumus implikasi, gunakan 5 pola irisan himpunan (Diagram Venn):"
    ],
    "table": {
        "headers": ["Pola Himpunan", "Makna Logis yang Sah"],
        "rows": [
            ["1. Semua A bersifat B", "Himpunan A berada penuh di dalam B; ada anggota B yang tidak bersifat A."],
            ["2. Irisan C bersifat A dan B", "Ada anggota C yang sekaligus A dan B, namun ada A yang bukan B dan B yang bukan A."],
            ["3. A dan B Saling Lepas", "Tidak ada anggota A yang bersifat B, dan tidak ada anggota B yang bersifat A."],
            ["4. Sifat Transitif (A -> B -> C)", "Semua A bersifat B dan semua B bersifat C, maka semua A pasti bersifat C."],
            ["5. Irisan Tiga Kejadian (D)", "D berada di irisan A, B, dan C; tetap ada bagian tiap himpunan yang di luar irisan."]
        ]
    }
})
upsert_flashcards(tiu_by_id["tiu-02"], [
    {"id": "fc-tiu02-gd1", "front": "Jika 'Semua A bersifat B', apakah pasti 'Semua B bersifat A'?", "back": "Tidak! Himpunan A berada di dalam B, sehingga mungkin ada anggota B yang tidak memiliki sifat A."}
])

tiu_by_id["tiu-03"]["driveSources"] = resolve_sources([
    "TIU SUB ANALITIS.pdf",
    "MATERI TIU penalaran SILOGISME dan ANALITIK.pdf",
])

tiu_by_id["tiu-04"]["driveSources"] = resolve_sources([
    "RUMUS SERBA CEPAT.pdf",
    "TIU SUB ALJABAR.pdf",
    "TIU SUB PROSENTASE.pdf",
    "ARITMATIKA.pdf",
])
upsert_section(tiu_by_id["tiu-04"], {
    "heading": "Rumus Serba Cepat TIU: Akar Berulang & Metode Silang Rata-Rata (Materi Drive)",
    "body": [
        "Dari arsip RUMUS SERBA CEPAT.pdf, tiga pola berikut memangkas waktu hitung dari 60 detik menjadi 5 detik:"
    ],
    "table": {
        "headers": ["Tipe Soal", "Rumus Cepat", "Contoh Aplikasi"],
        "rows": [
            ["Akar Berulang Perkalian", "akar(a * akar(a * akar(a * ...))) = a", "akar(9 * akar(9 * akar(9 * ...))) = 9"],
            ["Akar Berulang (+/-)", "Cari dua faktor selisih 1: a = n(n+1). Jika (+) ambil faktor besar (n+1); jika (-) ambil faktor kecil (n).", "akar(6 + akar(6 + ...)) = 3 (karena 6 = 3x2, ambil 3); untuk (-) hasilnya 2."],
            ["Metode Silang Rata-Rata Gabungan", "nA : nB = |xB - xGab| : |xGab - xA| (selisih dibandingkan terbalik)", "Rata-rata A=152, B=155, Gabungan=154 -> selisih B=1, selisih A=2 -> rasio nA:nB = 1:2."]
        ]
    }
})
upsert_flashcards(tiu_by_id["tiu-04"], [
    {"id": "fc-tiu04-gd1", "front": "Berapa nilai cepat dari akar(12 + akar(12 + akar(12 + ...)))?", "back": "4 (faktorkan 12 = 4 x 3 yang berselisih 1; karena tandanya tambah, ambil faktor lebih besar = 4)."},
    {"id": "fc-tiu04-gd2", "front": "Bagaimana rumus cepat mencari rasio jumlah kelompok A dan B jika diketahui rata-rata A, B, dan gabungan?", "back": "Gunakan perbandingan terbalik selisih terhadap rata-rata gabungan: nA : nB = |xB - xGab| : |xGab - xA|."}
])

tiu_by_id["tiu-05"]["driveSources"] = resolve_sources([
    "BARIS DERET TIU.pdf",
    "TIU SUB DERET ANGKA DAN HURUF.pdf",
])

tiu_by_id["tiu-06"]["driveSources"] = resolve_sources([
    "SOAL CERITA.pdf",
    "TIU SUB PERBANDING.pdf",
    "TIU SUB JARAK, WAKTU, KECEPATAN.pdf",
    "TIU SUB PELUANG.pdf",
    "TIU SUB ARITMATIKA SOSIAL.pdf",
    "FIGURAL.pdf",
    "TIU SUB DERET GAMBAR.pdf",
])
upsert_section(tiu_by_id["tiu-06"], {
    "heading": "Rumus Cepat Diskon Berganda & Perbandingan Waktu/Pekerja (Materi Drive)",
    "body": [
        "Untuk diskon bertingkat d1% lalu d2%: %Diskon Total = d1 + d2 - (d1 x d2)/100, lalu Harga Bayar = (100% - %Diskon Total) x Harga Awal. Contoh: diskon 30% + 50% menghasilkan total diskon 30 + 50 - 15 = 65%, sehingga pembeli cukup membayar 35%.",
        "Pada soal proyek dengan jumlah mesin atau pekerja berubah, gunakan hukum proporsi total satuan kerja: Total Kerja = Pekerja x Hari x Jam/Hari."
    ]
})

(RAW / "study_tiu.json").write_text(json.dumps(tiu_mods, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

# --- TKP ENRICHMENTS ---
tkp_mods = json.loads((RAW / "study_tkp.json").read_text(encoding="utf-8"))
tkp_by_id = {m["id"]: m for m in tkp_mods}

tkp_by_id["tkp-01"]["driveSources"] = resolve_sources([
    "TKP Pelayanan Publik.pdf",
    "BONGKAR SEMUA SOAL TKP.pdf",
])
upsert_section(tkp_by_id["tkp-01"], {
    "heading": "UU No. 25/2009: 8 Prinsip Pelayanan Publik & Batas Kewenangan Jabatan (Materi Drive)",
    "body": [
        "Undang-Undang Nomor 25 Tahun 2009 membagi ruang lingkup pelayanan publik menjadi (1) Pelayanan Barang & Jasa Publik dan (2) Pelayanan Administratif, dengan 8 prinsip wajib: Kepastian Hukum, Keterbukaan, Partisipatif, Akuntabilitas, Kepentingan Umum, Profesionalisme, Kesamaan Hak (nondiskriminasi), serta Keseimbangan Hak & Kewajiban."
    ],
    "callout": {
        "type": "trap",
        "title": "Jebakan Batas Kewenangan Jabatan (Bongkar Soal TKP)",
        "text": "Perhatikan peran Anda di soal! Jika Anda berperan sebagai resepsionis/penerima tamu sedangkan penyelesaian keluhan merupakan wewenang divisi teknis lain, skor 5 adalah menerima keluhan dengan ramah, meneruskannya ke divisi berwenang, sambil mengedukasi pemohon—bukan melampaui wewenang."
    }
})
upsert_flashcards(tkp_by_id["tkp-01"], [
    {"id": "fc-tkp01-gd1", "front": "Sebutkan 8 prinsip pelayanan publik menurut UU No. 25 Tahun 2009!", "back": "Kepastian hukum, keterbukaan, partisipatif, akuntabilitas, kepentingan umum, profesionalisme, kesamaan hak, dan keseimbangan hak-kewajiban."},
    {"id": "fc-tkp01-gd2", "front": "Mengapa penting memperhatikan peran jabatan pada soal TKP Pelayanan Publik?", "back": "Karena skor 5 selalu sesuai tugas dan wewenang (misal resepsionis menerima & mengarahkan ke divisi teknis, bukan mengambil alih wewenang divisi lain)."}
])

tkp_by_id["tkp-02"]["driveSources"] = resolve_sources(["TKP Jejaring Kerja.pdf"])
upsert_section(tkp_by_id["tkp-02"], {
    "heading": "3 Prinsip Dasar Jejaring Kerja / Kemitraan (Materi Drive)",
    "body": [
        "Membangun kemitraan strategis antarunit atau antarinstansi bertumpu pada tiga pilar: (1) Kesamaan Visi-Misi sebagai perekat tujuan bersama, (2) Kepercayaan (Trust) yang dibangun lewat komunikasi jujur dan itikad baik, serta (3) Saling Menguntungkan di mana tiap pihak memberi kontribusi sesuai perannya."
    ]
})
upsert_flashcards(tkp_by_id["tkp-02"], [
    {"id": "fc-tkp02-gd1", "front": "Sebutkan 3 prinsip utama membangun kemitraan/jejaring kerja!", "back": "Kesamaan visi-misi, kepercayaan (trust), dan asas saling menguntungkan."}
])

tkp_by_id["tkp-03"]["driveSources"] = resolve_sources(["TKP Sosial Budaya.pdf"])
upsert_section(tkp_by_id["tkp-03"], {
    "heading": "3 Proses Perubahan Sosial Budaya (Materi Drive)",
    "body": [
        "Dalam memahami dinamika masyarakat majemuk, materi TKP Sosial Budaya membedakan tiga proses perubahan budaya:"
    ],
    "table": {
        "headers": ["Proses Budaya", "Pengertian Kunci"],
        "rows": [
            ["Difusi", "Penyebaran unsur kebudayaan dari satu orang/masyarakat ke orang/masyarakat lain."],
            ["Akulturasi", "Penerimaan unsur budaya baru dari luar secara lambat tanpa menghilangkan kepribadian budaya sendiri."],
            ["Asimilasi", "Percampuran budaya luar dan budaya lokal menjadi unsur kebudayaan baru yang berbeda."]
        ]
    }
})
upsert_flashcards(tkp_by_id["tkp-03"], [
    {"id": "fc-tkp03-gd1", "front": "Apa perbedaan Akulturasi dan Asimilasi?", "back": "Akulturasi menerima unsur budaya luar tanpa menghilangkan ciri budaya asli; Asimilasi meleburkan keduanya menjadi budaya baru yang berbeda."},
    {"id": "fc-tkp03-gd2", "front": "Apa yang dimaksud dengan Difusi budaya?", "back": "Proses penyebaran unsur-unsur kebudayaan dari individu/masyarakat satu ke individu/masyarakat lainnya."}
])

tkp_by_id["tkp-04"]["driveSources"] = resolve_sources(["TKP TIK.pdf"])
upsert_section(tkp_by_id["tkp-04"], {
    "heading": "Teknologi Informasi vs Teknologi Komunikasi & Manfaatnya (Materi Drive)",
    "body": [
        "Teknologi Informasi mencakup proses, manipulasi, dan pengelolaan informasi; sedangkan Teknologi Komunikasi mencakup alat bantu memproses serta mentransfer data antarperangkat. Pemanfaatannya meliputi akses informasi cepat, konsultasi pakar jarak jauh, perpustakaan digital, diskusi daring, dan e-learning."
    ]
})

tkp_by_id["tkp-05"]["driveSources"] = resolve_sources(["TKP Profesionalisme.pdf", "BONGKAR SEMUA SOAL TKP.pdf"])
upsert_section(tkp_by_id["tkp-05"], {
    "heading": "3 Ciri Profesionalisme & Trik Modifikasi Bertahap (Materi Drive)",
    "body": [
        "Jiwa profesionalisme ditandai oleh: (1) keinginan menampilkan perilaku mendekati standar ideal (piawai), (2) menjaga citra dan etika profesi, dan (3) kemauan terus mengembangkan pengetahuan serta keterampilan.",
        "Trik dari materi Drive: saat solusi yang sudah Anda jalankan di tengah proyek terasa sedikit kurang optimal, langkah pertama skor 5 adalah melakukan modifikasi/penyempurnaan kecil terlebih dahulu sebelum merombak seluruh sistem atau melimpahkan tugas ke orang lain."
    ]
})
upsert_flashcards(tkp_by_id["tkp-05"], [
    {"id": "fc-tkp05-gd1", "front": "Jika solusi kerja Anda di tengah jalan kurang optimal sedikit, langkah mana yang bernilai paling tinggi?", "back": "Melakukan modifikasi/perbaikan terukur pada solusi yang ada terlebih dahulu sebelum merombak total atau mengembalikan tugas ke atasan."}
])

tkp_by_id["tkp-06"]["driveSources"] = resolve_sources([
    "TKP Anti Radikalisme.pdf",
    "TWK RADIKALISME.pdf",
    "TWK SUB ANTI RADIKALISME.pdf",
])
upsert_section(tkp_by_id["tkp-06"], {
    "heading": "6 Ciri Radikalisme, SKB 11 K/L (12 Nov 2019) & Pelanggaran ASN (Materi Drive)",
    "body": [
        "Enam ciri radikalisme menurut modul Drive: penyampaian penolakan secara keras, menuntut perubahan drastik terus-menerus, keyakinan kaku sepihak, tidak segan menggunakan kekerasan, mengklaim pihak berbeda pandangan pasti salah (klaim kebenaran tunggal), serta bersikap intoleran/anti-Pancasila/anti-NKRI.",
        "Pada 12 November 2019 terbit Surat Keputusan Bersama (SKB) Penanganan Radikalisme ASN oleh 11 Kementerian/Lembaga (termasuk KemenPANRB, BKN, Kemendagri, Kemenag, Kominfo, BIN, BNPT, BPIP, dan KASN) yang membentuk Satgas Lintas K/L untuk menerima laporan dan menindaklanjuti pelanggaran seperti ujaran kebencian terhadap Pancasila/UUD 1945/Bhinneka Tunggal Ika/NKRI di media sosial maupun lingkungan kerja."
    ]
})
upsert_flashcards(tkp_by_id["tkp-06"], [
    {"id": "fc-tkp06-gd1", "front": "Kapan terbit SKB Penanganan Radikalisme ASN dan siapa yang menanganinya?", "back": "Terbit 12 November 2019 oleh 11 Kementerian/Lembaga, membentuk Satgas Lintas K/L dengan tembusan ke KemenPANRB, Kemendagri, BKN, dan KASN."},
    {"id": "fc-tkp06-gd2", "front": "Sebutkan ciri utama pola pikir radikalisme dalam modul TKP!", "back": "Klaim kebenaran tunggal, intoleran, menuntut perubahan drastik, membenarkan cara kekerasan, dan menolak Pancasila/UUD 1945/NKRI."}
])

(RAW / "study_tkp.json").write_text(json.dumps(tkp_mods, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

print("Enriched all 17 study modules (TWK: 5, TIU: 6, TKP: 6) with Drive material and source links.")
