import re
import shutil
from pathlib import Path

SRC = Path("/Users/mastff/Documents/sayabacalagi/Webpage")
DST = Path.home() / "Dev" / "di-rumah"
IMG_OUT = DST / "web" / "public" / "images"
IMG_OUT.mkdir(parents=True, exist_ok=True)

SKIP_TOP = {
    ".git", ".obsidian", ".backup_images_orig", ".notebook_bundle",
    "assets", "public", "scripts", "web", "supabase",
    "node_modules", "__pycache__",
}

# Gabungkan folder Notion bernomor ke folder kanonis yang rapi
FOLDER_MAP = {
    "1 Saraf Neuro": "Neuro",
    "2 Psikiatri": "Psikiatri",
    "3 Indera, THT-KL & Mata": "Indera",
    "4 Respirasi": "Pulmo",
    "7 Renal Nephro & Urologi": "Nefro",
    "11 Muskuloskeletal": "Muskuloskeletal",
    "14 Sistem Kesehatan Nasional": "SKN",
    "15 Forensic": "Forensik",
    "Extra-Pediatrics": "Pediatri",
}

IMG_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"}
NOTION_UUID_RE = re.compile(r"\s+[0-9a-f]{32}$", re.IGNORECASE)
DUP_SUFFIX_RE = re.compile(r"\s+[23]$")
INDEX_STUB_RE = re.compile(r"^\d{1,2}\s+(saraf|psikiatri|indera|respirasi|kardio|gastro|renal|reproduksi|endokrin|hemato|muskulo|intergumen|sistem kesehatan|forensic)", re.IGNORECASE)

def clean_name(stem: str) -> str:
    s = NOTION_UUID_RE.sub("", stem).strip()
    s = re.sub(r"\s{2,}", " ", s)
    return s

def is_junk_md(cleaned_stem: str, text: str) -> bool:
    low = cleaned_stem.lower()
    if low == "untitled" or low.startswith("image png") or low.startswith("image_png"):
        return True
    if INDEX_STUB_RE.match(cleaned_stem):
        return True
    if len(text.strip()) < 30:
        return True
    return False

def clean_md_content(txt: str) -> str:
    txt = re.sub(r"Kata\s+Broty", "Kata Seya", txt, flags=re.IGNORECASE)
    txt = re.sub(r"Catatan\s+Broty", "Catatan Seya", txt, flags=re.IGNORECASE)
    txt = txt.replace("■", "")
    return txt

# 1. Hapus folder mentah bernomor lama di ~/Dev/di-rumah jika sempat tersalin sebelumnya
for raw_name in FOLDER_MAP:
    old_dir = DST / raw_name
    if old_dir.exists() and old_dir.is_dir():
        shutil.rmtree(old_dir)

# Kumpulkan semua folder target yang akan disegarkan
target_dirs = set()
for item in sorted(SRC.iterdir()):
    if not item.is_dir() or item.name.startswith(".") or item.name in SKIP_TOP:
        continue
    target_dirs.add(FOLDER_MAP.get(item.name, item.name))

for td in target_dirs:
    dest_path = DST / td
    if dest_path.exists():
        shutil.rmtree(dest_path)
    dest_path.mkdir(parents=True, exist_ok=True)

md_copied = 0
md_skipped = 0
img_copied = 0

# 2. Salin & rapikan seluruh folder sumber ke folder kanonis
for item in sorted(SRC.iterdir()):
    if not item.is_dir() or item.name.startswith(".") or item.name in SKIP_TOP:
        continue
    target_name = FOLDER_MAP.get(item.name, item.name)
    target_root = DST / target_name

    for p in sorted(item.rglob("*")):
        rel_parts = p.relative_to(item).parts
        if any(part.startswith(".") for part in rel_parts):
            continue
        if not p.is_file():
            continue

        ext = p.suffix.lower()

        # Tangani gambar (termasuk memulihkan file berakhiran " 2.png" bila versi bersih belum ada)
        if ext in IMG_EXTS:
            stem_clean = DUP_SUFFIX_RE.sub("", p.stem).strip()
            safe_name = re.sub(r"\s+", "_", f"{stem_clean}{ext}")
            dest_img = IMG_OUT / safe_name
            if not dest_img.exists() or not DUP_SUFFIX_RE.search(p.stem):
                shutil.copy2(p, dest_img)
                img_copied += 1
            continue

        if ext != ".md":
            continue

        # Abaikan duplikat macOS (* 2.md / * 3.md)
        if DUP_SUFFIX_RE.search(p.stem):
            md_skipped += 1
            continue

        raw_txt = p.read_text(encoding="utf-8", errors="ignore")
        cleaned_stem = clean_name(p.stem)
        is_notion_file = bool(NOTION_UUID_RE.search(p.stem))

        if is_notion_file and is_junk_md(cleaned_stem, raw_txt):
            md_skipped += 1
            continue

        # Bersihkan juga UUID pada nama subfolder (grup)
        clean_parents = [clean_name(part) for part in rel_parts[:-1]]
        out_dir = target_root.joinpath(*clean_parents) if clean_parents else target_root
        out_dir.mkdir(parents=True, exist_ok=True)
        out_file = out_dir / f"{cleaned_stem}.md"

        final_txt = clean_md_content(raw_txt)

        # Jika bentrok nama: prioritaskan file kurasi (non-Notion) atau file yang lebih panjang
        if out_file.exists():
            existing_txt = out_file.read_text(encoding="utf-8", errors="ignore")
            if existing_txt.startswith("---\n") and not final_txt.startswith("---\n"):
                md_skipped += 1
                continue
            if len(existing_txt) >= len(final_txt):
                md_skipped += 1
                continue

        out_file.write_text(final_txt, encoding="utf-8")
        md_copied += 1

print(f"Folder aktif ({len(target_dirs)}): {', '.join(sorted(target_dirs))}")
print(f"Markdown tersinkron: {md_copied} | Diabaikan (sampah/duplikat): {md_skipped} | Gambar: {img_copied}")
