import json
import re
from pathlib import Path

ROOT = Path(r"D:\Projects\cpns-2026-cat")
MANIFEST_PATH = ROOT / "raw" / "gdrive_manifest.json"
OUT_PACKS = ROOT / "raw" / "gdrive_packs.json"

NOISE_LINE_PATTERNS = [
    re.compile(r"t\.me/\S+", re.I),
    re.compile(r"^@utarim\b", re.I),
    re.compile(r"^Pembahasan Bank Soal", re.I),
    re.compile(r"^Jawaban Anda\s*:", re.I),
    re.compile(r"^\d{1,3}$"),
]

FIGURE_HINT_RE = re.compile(r"(perhatikan gambar|gambar berikut|pola gambar|gambar di bawah|berikut ini adalah gambar|tabel berikut)", re.I)


def clean_lines(raw_text: str) -> list[str]:
    out = []
    for line in raw_text.splitlines():
        s = re.sub(r"[ \t]+", " ", line).strip()
        if not s:
            continue
        if any(p.search(s) for p in NOISE_LINE_PATTERNS):
            continue
        # Remove inline telegram/watermark fragments if present
        s = re.sub(r"t\.me/\S+|Utari Mardatillah", "", s).strip()
        if s:
            out.append(s)
    return out


def split_question_blocks(lines: list[str]) -> list[list[str]]:
    blocks = []
    cur = []
    # Match numbered question start like "1. " or "66. " (1..300)
    q_start = re.compile(r"^(\d{1,3})\.\s+(.+)$")
    for ln in lines:
        m = q_start.match(ln)
        if m:
            num = int(m.group(1))
            if 1 <= num <= 300:
                if cur:
                    blocks.append(cur)
                cur = [m.group(2).strip()]
                continue
        if cur is not None and len(cur) > 0:
            cur.append(ln)
    if cur:
        blocks.append(cur)
    return blocks


def parse_options_and_tail(block_lines: list[str]):
    # Find A., B., C., D., E. in order
    opt_re = re.compile(r"^([A-E])\.\s+(.+)$")
    stem_parts = []
    options = {}
    tail_lines = []
    current_opt = None
    in_tail = False

    tail_trigger = re.compile(
        r"^(Kunci Jawaban|Opsi Jawaban|Pembahasan|Jawab\s*:|Jawaban\s*:|v\s*Jawab)",
        re.I,
    )

    for ln in block_lines:
        if tail_trigger.match(ln):
            in_tail = True
            current_opt = None
            tail_lines.append(ln)
            continue

        if in_tail:
            tail_lines.append(ln)
            continue

        m = opt_re.match(ln)
        if m:
            letter = m.group(1)
            if letter in options and letter == "A":
                # Likely a numbered sub-item inside pembahasan/stem; abort cleanly
                return None
            options[letter] = m.group(2).strip()
            current_opt = letter
        elif current_opt:
            options[current_opt] = (options[current_opt] + " " + ln).strip()
        else:
            stem_parts.append(ln)

    if set(options.keys()) != {"A", "B", "C", "D", "E"}:
        return None

    stem = re.sub(r"\s+", " ", " ".join(stem_parts)).strip()
    if len(stem) < 20 or FIGURE_HINT_RE.search(stem):
        return None
    if len({v.strip().lower() for v in options.values()}) != 5:
        return None
    if any(len(v.strip()) < 1 for v in options.values()):
        return None

    return stem, options, tail_lines


def extract_twk_tiu_key(tail_lines: list[str]):
    joined = "\n".join(tail_lines)
    # Pattern 1: "Kunci Jawaban: B" or "Kunci: B" or "Jawaban: B"
    m = re.search(r"(?:Kunci Jawaban|Kunci|Jawaban\s*(?:yang tepat)?)\s*[:=]\s*([A-E])\b", joined, re.I)
    if m:
        ans = m.group(1).upper()
    else:
        # Pattern 2: "jawaban yang tepat ... adalah D." or "Maka jawaban yang tepat adalah opsi c."
        m2 = re.search(r"jawaban\s+(?:yang\s+)?(?:tepat|benar)[^.\n]{0,60}?\b(?:opsi\s+)?([A-E])\b", joined, re.I)
        if m2:
            ans = m2.group(1).upper()
        else:
            return None

    # Extract explanation text after "Pembahasan"
    exp_lines = []
    seen_pemb = False
    for ln in tail_lines:
        if re.match(r"^Pembahasan\s*[!:]?\s*$", ln, re.I):
            seen_pemb = True
            continue
        if re.match(r"^Pembahasan\s*[!:]\s*(.+)$", ln, re.I):
            seen_pemb = True
            exp_lines.append(re.sub(r"^Pembahasan\s*[!:]\s*", "", ln, flags=re.I))
            continue
        if seen_pemb:
            exp_lines.append(ln)
    explanation = re.sub(r"\s+", " ", " ".join(exp_lines)).strip()
    if len(explanation) < 10:
        explanation = f"Kunci jawaban sesuai sumber asli adalah {ans}."
    return ans, explanation


def extract_tkp_scores(tail_lines: list[str]):
    joined = "\n".join(tail_lines)
    scores = {}
    for letter, val in re.findall(r"Opsi Jawaban\s+([A-E])\s*[:=]\s*([1-5])\b", joined, re.I):
        scores[letter.upper()] = int(val)

    if len(scores) != 5:
        # Fallback: "Jawaban : D - E - C - B - A" or "A – B – D – E – C"
        m = re.search(r"([A-E])\s*[–\-]\s*([A-E])\s*[–\-]\s*([A-E])\s*[–\-]\s*([A-E])\s*[–\-]\s*([A-E])", joined)
        if m:
            order = [m.group(i).upper() for i in range(1, 6)]
            if len(set(order)) == 5:
                scores = {order[i]: 5 - i for i in range(5)}

    if len(scores) != 5 or sorted(scores.values()) != [1, 2, 3, 4, 5]:
        return None

    ans = next(k for k, v in scores.items() if v == 5)
    exp_lines = []
    seen_pemb = False
    for ln in tail_lines:
        if re.match(r"^Pembahasan\s*[!:]?\s*$", ln, re.I):
            seen_pemb = True
            continue
        if seen_pemb:
            exp_lines.append(ln)
    explanation = re.sub(r"\s+", " ", " ".join(exp_lines)).strip()
    if len(explanation) < 10:
        explanation = f"Opsi bernilai 5 sesuai sumber asli adalah {ans}."
    return ans, scores, explanation


def infer_subtopic(subtest: str, filename: str, stem: str) -> str:
    fn = filename.upper()
    st = stem.lower()
    if subtest == "TWK":
        if "PANCASILA" in fn or "sila ke" in st or "pancasila" in st:
            return "Pilar Negara"
        if "BAHASA INDONESIA" in fn or "kalimat" in st or "ejaan" in st or "kata baku" in st:
            return "Bahasa Indonesia"
        if "bela negara" in st or "sishankamrata" in st or "ancaman" in st:
            return "Bela Negara"
        if "korupsi" in st or "gratifikasi" in st or "integritas" in st or "jujur" in st:
            return "Integritas"
        if "uud" in st or "pasal" in st or "mpr" in st or "dpr" in st or "nkri" in st or "bhinneka" in st:
            return "Pilar Negara"
        return "Nasionalisme"
    if subtest == "TIU":
        if "ANALITIS" in fn or "duduk" in st or "urutan" in st or "meja bundar" in st:
            return "Penalaran Analitis"
        if "jika " in st and "maka" in st or "semua " in st or "sebagian " in st:
            return "Silogisme"
        if ":" in stem and "=" in stem:
            return "Analogi"
        if re.search(r"\d+\s*,\s*\d+\s*,\s*\d+", stem):
            return "Deret Angka"
        if "hubungan" in st and ("p " in st or "x " in st):
            return "Perbandingan Kuantitatif"
        if any(w in st for w in ["harga", "persen", "kecepatan", "jarak", "hari", "pekerja", "umur"]):
            return "Soal Cerita"
        return "Berhitung"
    # TKP
    if any(w in st for w in ["radikal", "ekstrem", "intoleran", "teroris", "pancasila", "hoaks"]):
        return "Anti-Radikalisme"
    if any(w in st for w in ["aplikasi", "sistem", "digital", "komputer", "teknologi", "internet", "daring"]):
        return "TIK"
    if any(w in st for w in ["adat", "budaya", "suku", "agama", "bahasa daerah", "tradisi"]):
        return "Sosial Budaya"
    if any(w in st for w in ["tim", "divisi", "rekan", "rapat", "koordinasi", "kolaborasi"]):
        return "Jejaring Kerja"
    if any(w in st for w in ["masyarakat", "pasien", "nasabah", "pelanggan", "warga", "pemohon", "loket", "puskesmas", "pelayanan"]):
        return "Pelayanan Publik"
    return "Profesionalisme"


def parse_file(entry: dict) -> list[dict]:
    txt_path = ROOT / entry["extractedRelPath"]
    if not txt_path.exists() or entry.get("isScanned"):
        return []
    raw_text = txt_path.read_text(encoding="utf-8")
    lines = clean_lines(raw_text)
    blocks = split_question_blocks(lines)

    subtest = entry["subtest"]
    parsed = []
    for blk in blocks:
        res = parse_options_and_tail(blk)
        if not res:
            continue
        stem, options, tail_lines = res
        if subtest == "TKP":
            tkp_res = extract_tkp_scores(tail_lines)
            if not tkp_res:
                continue
            ans, scores, explanation = tkp_res
            parsed.append({
                "type": "TKP",
                "subtopic": infer_subtopic("TKP", entry["safeFilename"], stem),
                "stem": stem,
                "options": options,
                "answer": ans,
                "scores": scores,
                "explanation": explanation,
                "sourceFile": entry["safeFilename"],
                "sourceUrl": entry["driveUrl"],
                "sourceFolder": entry["folderLabel"],
            })
        else:
            kt = extract_twk_tiu_key(tail_lines)
            if not kt:
                continue
            ans, explanation = kt
            parsed.append({
                "type": subtest,
                "subtopic": infer_subtopic(subtest, entry["safeFilename"], stem),
                "stem": stem,
                "options": options,
                "answer": ans,
                "scores": None,
                "explanation": explanation,
                "sourceFile": entry["safeFilename"],
                "sourceUrl": entry["driveUrl"],
                "sourceFolder": entry["folderLabel"],
            })
    return parsed


def main():
    manifest = json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))
    soal_entries = [m for m in manifest if m["category"] in ("twk_soal", "tiu_soal", "tkp_soal")]

    pools = {"TWK": [], "TIU": [], "TKP": []}
    seen_stems = set()
    per_file_counts = []

    for entry in soal_entries:
        qs = parse_file(entry)
        kept = 0
        for q in qs:
            norm = re.sub(r"\W+", "", q["stem"].lower())[:120]
            if norm in seen_stems:
                continue
            seen_stems.add(norm)
            pools[q["type"]].append(q)
            kept += 1
        per_file_counts.append((entry["category"], entry["safeFilename"], len(qs), kept))

    print("PARSED POOL SUMMARY:")
    for st in ("TWK", "TIU", "TKP"):
        print(f"  {st}: {len(pools[st])} unique verified questions")
    print("\nPER FILE:")
    for cat, fn, raw_n, kept_n in per_file_counts:
        if raw_n > 0:
            print(f"  [{cat}] {fn:38s} -> parsed={raw_n:3d}, unique={kept_n:3d}")

    # Build Full 110-question packs while pool supports (30 TWK + 35 TIU + 45 TKP)
    packs = []
    idx_twk = idx_tiu = idx_tkp = 0
    pack_num = 1
    while (idx_twk + 30 <= len(pools["TWK"])) and (idx_tiu + 35 <= len(pools["TIU"])) and (idx_tkp + 45 <= len(pools["TKP"])):
        slice_qs = (
            pools["TWK"][idx_twk:idx_twk + 30]
            + pools["TIU"][idx_tiu:idx_tiu + 35]
            + pools["TKP"][idx_tkp:idx_tkp + 45]
        )
        idx_twk += 30
        idx_tiu += 35
        idx_tkp += 45

        formatted = []
        for n, q in enumerate(slice_qs, start=1):
            formatted.append({
                "id": f"GD-P{pack_num}-{q['type']}-{n:03d}",
                "number": n,
                **q,
            })

        packs.append({
            "id": f"gdrive-paket-{pack_num}",
            "code": f"GDrive Paket {pack_num}",
            "title": f"Tryout Soal Asli Google Drive — Paket {pack_num}",
            "subtitle": "Soal terverifikasi langsung dari folder KHUSUS SOAL TWK, TIU, & TKP Google Drive Anda.",
            "difficulty": "Asli Google Drive",
            "isGdrive": True,
            "questions": formatted,
        })
        pack_num += 1

    # Also build per-subtest complete banks from all parsed questions in each subtest
    for st, title in [
        ("TWK", "Bank Soal Asli Google Drive — Semua TWK"),
        ("TIU", "Bank Soal Asli Google Drive — Semua TIU"),
        ("TKP", "Bank Soal Asli Google Drive — Semua TKP"),
    ]:
        if len(pools[st]) > 0:
            formatted = [
                {"id": f"GD-ALL-{st}-{n:03d}", "number": n, **q}
                for n, q in enumerate(pools[st], start=1)
            ]
            packs.append({
                "id": f"gdrive-all-{st.lower()}",
                "code": f"GDrive {st}",
                "title": f"{title} ({len(formatted)} Soal)",
                "subtitle": f"Seluruh soal {st} terverifikasi dari arsip Google Drive Anda.",
                "difficulty": f"Bank {st} Asli",
                "isGdrive": True,
                "isSubtestBank": True,
                "questions": formatted,
            })

    OUT_PACKS.write_text(json.dumps(packs, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\nSAVED {len(packs)} packs to {OUT_PACKS}")
    for p in packs:
        print(f"  - {p['id']:20s} | {len(p['questions']):3d} soal | {p['title']}")


if __name__ == "__main__":
    main()
