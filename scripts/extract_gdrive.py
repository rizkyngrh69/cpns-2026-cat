import json
import re
import xml.etree.ElementTree as ET
import zipfile
from pathlib import Path
from pypdf import PdfReader
from docx import Document

ROOT = Path(r"D:\Projects\cpns-2026-cat")
GDRIVE_DIR = ROOT / "raw" / "gdrive"
EXTRACTED_DIR = ROOT / "raw" / "gdrive_extracted"
FILES_JSON = ROOT / "raw" / "gdrive_files.json"
MANIFEST_JSON = ROOT / "raw" / "gdrive_manifest.json"


def extract_pdf(path: Path):
    reader = PdfReader(str(path))
    pages_text = []
    for page in reader.pages:
        txt = page.extract_text() or ""
        pages_text.append(txt)
    return len(reader.pages), "\n\n".join(pages_text)


def extract_docx(path: Path):
    doc = Document(str(path))
    parts = [p.text for p in doc.paragraphs if p.text.strip()]
    for tbl in doc.tables:
        for row in tbl.rows:
            cells = [c.text.strip() for c in row.cells if c.text.strip()]
            if cells:
                parts.append(" | ".join(cells))
    return max(1, len(parts) // 35), "\n".join(parts)


def extract_pptx(path: Path):
    slides = []
    with zipfile.ZipFile(path, "r") as z:
        names = sorted(
            [n for n in z.namelist() if re.match(r"ppt/slides/slide\d+\.xml$", n)],
            key=lambda s: int(re.search(r"slide(\d+)\.xml", s).group(1)),
        )
        for name in names:
            root = ET.fromstring(z.read(name))
            texts = [el.text for el in root.iter() if el.tag.endswith("}t") and el.text]
            if texts:
                slides.append(" ".join(texts))
    return len(slides), "\n\n".join(slides)


def make_preview(text: str, limit: int = 2200) -> str:
    lines = [re.sub(r"[ \t]+", " ", ln).strip() for ln in text.splitlines()]
    lines = [ln for ln in lines if ln]
    joined = "\n".join(lines)
    if len(joined) <= limit:
        return joined
    return joined[:limit].rsplit("\n", 1)[0] + "\n..."


def main():
    items = json.loads(FILES_JSON.read_text(encoding="utf-8"))
    EXTRACTED_DIR.mkdir(parents=True, exist_ok=True)
    manifest = []

    for it in items:
        src = GDRIVE_DIR / it["category"] / it["safeFilename"]
        out_dir = EXTRACTED_DIR / it["category"]
        out_dir.mkdir(parents=True, exist_ok=True)
        txt_path = out_dir / (Path(it["safeFilename"]).stem + ".txt")

        pages = 0
        text = ""
        err = None
        if not it.get("downloadOk") or not src.exists():
            err = "not_downloaded"
        else:
            ext = src.suffix.lower()
            try:
                if ext == ".pdf":
                    pages, text = extract_pdf(src)
                elif ext == ".docx":
                    pages, text = extract_docx(src)
                elif ext == ".pptx":
                    pages, text = extract_pptx(src)
                else:
                    err = f"unsupported_ext:{ext}"
            except Exception as exc:
                err = f"extract_err:{exc}"

        txt_path.write_text(text, encoding="utf-8")
        char_count = len(text.strip())
        is_scanned = char_count < 150

        manifest.append({
            **it,
            "extractedRelPath": f"raw/gdrive_extracted/{it['category']}/{txt_path.name}",
            "pages": pages,
            "charCount": char_count,
            "isScanned": is_scanned,
            "extractError": err,
            "previewText": make_preview(text) if not is_scanned else "",
        })

    MANIFEST_JSON.write_text(json.dumps(manifest, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    total = len(manifest)
    scanned = sum(1 for m in manifest if m["isScanned"])
    print(f"EXTRACTED {total} files (selectable_text={total - scanned}, scanned_or_empty={scanned})")
    for cat in ["twk_soal", "tiu_soal", "tkp_soal"]:
        print(f"\n--- {cat} ---")
        for m in [x for x in manifest if x["category"] == cat]:
            print(f"  {m['safeFilename']:42s} | pages={m['pages']:3d} | chars={m['charCount']:7d} | scanned={m['isScanned']}")


if __name__ == "__main__":
    main()
