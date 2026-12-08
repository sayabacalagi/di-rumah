import re
import shutil
import subprocess
from pathlib import Path

SRC = Path("/Users/mastff/Documents/sayabacalagi/Webpage")
DST = Path.home() / "Dev" / "di-rumah"
IMG_OUT = DST / "web" / "public" / "images"
IMG_OUT.mkdir(parents=True, exist_ok=True)

SKIP = {
    ".git", ".obsidian", ".backup_images_orig", ".notebook_bundle",
    "assets", "public", "scripts", "web", "supabase",
    "node_modules", "__pycache__",
}
EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"}

synced_dirs = []
for item in sorted(SRC.iterdir()):
    if not item.is_dir() or item.name.startswith(".") or item.name in SKIP:
        continue
    target = DST / item.name
    target.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "rsync", "-a", "--delete",
            "--exclude", ".DS_Store",
            "--exclude", ".*",
            "--exclude", "* 2.*",
            "--exclude", "* 3.*",
            f"{item}/", f"{target}/",
        ],
        check=True,
    )
    synced_dirs.append(item.name)

md_cleaned = 0
img_synced = 0

for p in DST.rglob("*"):
    rel_parts = p.relative_to(DST).parts
    if any(part in SKIP or part.startswith(".") for part in rel_parts):
        continue
    if not p.is_file():
        continue

    if p.suffix.lower() == ".md":
        txt = p.read_text(encoding="utf-8")
        new_txt = re.sub(r"Kata\s+Broty", "Kata Seya", txt, flags=re.IGNORECASE)
        new_txt = re.sub(r"Catatan\s+Broty", "Catatan Seya", new_txt, flags=re.IGNORECASE)
        new_txt = new_txt.replace("■", "")
        if new_txt != txt:
            p.write_text(new_txt, encoding="utf-8")
            md_cleaned += 1
    elif p.suffix.lower() in EXTS:
        safe = re.sub(r"\s+", "_", p.name)
        shutil.copy2(p, IMG_OUT / safe)
        img_synced += 1

print("Folder tersinkron:", ", ".join(synced_dirs))
print(f"Markdown dirapikan: {md_cleaned} file | Gambar tersinkron: {img_synced} file")
