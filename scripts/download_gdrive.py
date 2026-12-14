import json
import os
import re
from concurrent.futures import ThreadPoolExecutor, as_completed
from pathlib import Path
import requests

ROOT = Path(r"D:\Projects\cpns-2026-cat")
GDRIVE_DIR = ROOT / "raw" / "gdrive"
OUT_JSON = ROOT / "raw" / "gdrive_files.json"

FOLDERS = [
    {"category": "twk_materi", "label": "TWK - Materi", "subtest": "TWK", "kind": "Materi", "folderId": "1z5f-s_teyQEqCYMEPw_CDTFWN6t1IKuH"},
    {"category": "twk_soal",   "label": "KHUSUS SOAL TWK", "subtest": "TWK", "kind": "Soal", "folderId": "13dhMpDpmIri-_-mr9pmuRBmDtldhljO4"},
    {"category": "tiu_materi", "label": "TIU - Materi", "subtest": "TIU", "kind": "Materi", "folderId": "1shrmBmxwPhdJEQQUL7mY9lVtgtNlsodu"},
    {"category": "tiu_soal",   "label": "KHUSUS SOAL TIU", "subtest": "TIU", "kind": "Soal", "folderId": "1eqYGpGIjOnZt-o_47viW0SqS2vW3-BSc"},
    {"category": "tkp_materi", "label": "TKP - Materi", "subtest": "TKP", "kind": "Materi", "folderId": "17MgWipZmn0VifW7WHB2PRBvYedzuHxEP"},
    {"category": "tkp_soal",   "label": "KHUSUS SOAL TKP", "subtest": "TKP", "kind": "Soal", "folderId": "1bPNoi7T4VGEu6c00G9-CV7GrIL6JrXDP"},
]

def safe_filename(name: str) -> str:
    cleaned = re.sub(r'[<>:"/\\|?*]', "_", name).strip()
    return cleaned or "unnamed_file"

def has_valid_magic(path: Path) -> bool:
    if not path.exists() or path.stat().st_size < 100:
        return False
    ext = path.suffix.lower()
    with open(path, "rb") as f:
        head = f.read(8)
    if ext == ".pdf":
        return head.startswith(b"%PDF")
    if ext in (".docx", ".pptx", ".xlsx"):
        return head.startswith(b"PK")
    return True

def list_folder_files(folder_info):
    fid = folder_info["folderId"]
    url = f"https://drive.google.com/embeddedfolderview?id={fid}#list"
    r = requests.get(url, timeout=25)
    r.raise_for_status()
    pattern = re.compile(
        r'href="https://drive\.google\.com/(file/d|drive/folders)/([^"/?]+)[^"]*"[^>]*>[\s\S]*?<div class="flip-entry-title">(.*?)</div>',
        re.S,
    )
    items = []
    for kind, eid, title in pattern.findall(r.text):
        if kind != "file/d":
            continue
        title_clean = re.sub(r"\s+", " ", title).strip()
        items.append({
            "category": folder_info["category"],
            "folderLabel": folder_info["label"],
            "subtest": folder_info["subtest"],
            "kind": folder_info["kind"],
            "folderId": fid,
            "fileId": eid,
            "filename": title_clean,
            "safeFilename": safe_filename(title_clean),
            "driveUrl": f"https://drive.google.com/file/d/{eid}/view",
        })
    return items

def download_one(item):
    dest_dir = GDRIVE_DIR / item["category"]
    dest_dir.mkdir(parents=True, exist_ok=True)
    dest = dest_dir / item["safeFilename"]
    rel_path = f"../raw/gdrive/{item['category']}/{item['safeFilename']}"

    if has_valid_magic(dest):
        return {**item, "localRelPath": rel_path, "sizeBytes": dest.stat().st_size, "downloadOk": True, "status": "skipped_existing"}

    url = f"https://drive.usercontent.google.com/download?id={item['fileId']}&export=download&confirm=t"
    try:
        r = requests.get(url, timeout=40, stream=True)
        r.raise_for_status()
        with open(dest, "wb") as f:
            for chunk in r.iter_content(chunk_size=65536):
                if chunk:
                    f.write(chunk)
        ok = has_valid_magic(dest)
        return {
            **item,
            "localRelPath": rel_path,
            "sizeBytes": dest.stat().st_size if dest.exists() else 0,
            "downloadOk": ok,
            "status": "downloaded" if ok else "invalid_magic",
        }
    except Exception as exc:
        return {
            **item,
            "localRelPath": rel_path,
            "sizeBytes": 0,
            "downloadOk": False,
            "status": f"error: {exc}",
        }

def main():
    GDRIVE_DIR.mkdir(parents=True, exist_ok=True)
    all_items = []
    for f in FOLDERS:
        found = list_folder_files(f)
        print(f"Listed {f['category']} ({f['label']}): {len(found)} files")
        all_items.extend(found)

    results = []
    with ThreadPoolExecutor(max_workers=6) as pool:
        futures = [pool.submit(download_one, it) for it in all_items]
        for fut in as_completed(futures):
            results.append(fut.result())

    # Preserve original folder order
    order_map = {(it["category"], it["fileId"]): i for i, it in enumerate(all_items)}
    results.sort(key=lambda x: order_map.get((x["category"], x["fileId"]), 9999))

    OUT_JSON.write_text(json.dumps(results, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    ok_count = sum(1 for r in results if r["downloadOk"])
    skip_count = sum(1 for r in results if r["status"] == "skipped_existing")
    new_count = sum(1 for r in results if r["status"] == "downloaded")
    fail_list = [r for r in results if not r["downloadOk"]]
    print(f"TOTAL={len(results)} | OK={ok_count} (new={new_count}, skipped={skip_count}) | FAILED={len(fail_list)}")
    for fl in fail_list:
        print(f"  FAIL: {fl['category']}/{fl['filename']} -> {fl['status']}")

if __name__ == "__main__":
    main()
