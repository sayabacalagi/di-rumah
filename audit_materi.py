import re
from pathlib import Path

ROOT = Path.home() / "Dev" / "di-rumah"
IMG_DIR = ROOT / "web" / "public" / "images"
SKIP = {
    ".git", ".obsidian", ".backup_images_orig", ".notebook_bundle",
    "assets", "public", "scripts", "web", "supabase",
    "node_modules", "__pycache__", "MEDIA",
}

def norm_img_key(name: str) -> str:
    return re.sub(r"[\s_-]+", " ", name.strip().lower()).strip()

img_keys = set()
if IMG_DIR.exists():
    for f in IMG_DIR.iterdir():
        if f.is_file():
            img_keys.add(f.name.lower())
            img_keys.add(f.stem.lower())
            img_keys.add(norm_img_key(f.name))
            img_keys.add(norm_img_key(f.stem))

def parse_frontmatter(raw: str):
    meta = {}
    body = raw
    norm = raw.replace("\r\n", "\n")
    if norm.startswith("---\n"):
        idx = norm.find("\n---\n", 4)
        if idx != -1:
            fm = norm[4:idx]
            body = norm[idx + 5:]
            for line in fm.splitlines():
                if ":" in line and not line.startswith(" "):
                    k, v = line.split(":", 1)
                    meta[k.strip()] = v.strip().strip('"').strip("'")
    return meta, body

def count_quiz_questions(path: Path) -> int:
    raw = path.read_text(encoding="utf-8", errors="ignore")
    _, body = parse_frontmatter(raw)
    q_block = re.split(r"\*\*Kunci Jawaban:?\*\*|Kunci Jawaban:?", body, flags=re.IGNORECASE)[0]
    return len(re.findall(r"(?m)^\s*\d+\.\s+.+", q_block))

def find_missing_images(body: str):
    missing = []
    for m in re.finditer(r"!\[\[([^\]]+)\]\]", body):
        target = m.group(1).split("|")[0].strip()
        base = Path(target).name
        stem = Path(base).stem
        candidates = {base.lower(), stem.lower(), norm_img_key(base), norm_img_key(stem)}
        if not (candidates & img_keys):
            missing.append(base)
    return missing

total_lessons = 0
missing_quiz_list = []
broken_img_list = []
no_seya_list = []

print("=== AUDIT MATERI DI-RUMAH ===\n")

for sys_dir in sorted(ROOT.iterdir(), key=lambda p: p.name.lower()):
    if not sys_dir.is_dir() or sys_dir.name.startswith(".") or sys_dir.name in SKIP:
        continue

    md_files = sorted(p for p in sys_dir.rglob("*.md") if not any(part.startswith(".") for part in p.parts))
    quizzes = {}
    lessons = []
    has_landing = False

    for f in md_files:
        sl = f.stem.lower()
        if "landing" in sl or "clinical reference hub" in sl:
            has_landing = True
        elif "pre-postest" in sl or "pretest" in sl:
            quizzes[f.stem.lower()] = (f.stem, count_quiz_questions(f), f.read_text(encoding="utf-8", errors="ignore")[:500].lower())
        else:
            lessons.append(f)

    total_lessons += len(lessons)
    print(f"[{sys_dir.name}] {len(lessons)} submateri | {len(quizzes)} file kuis | landing: {'YA' if has_landing else 'TIDAK'}")

    for lf in lessons:
        raw = lf.read_text(encoding="utf-8", errors="ignore")
        meta, body = parse_frontmatter(raw)
        title = meta.get("title") or f"(tanpa frontmatter: {lf.stem})"

        # Cocokkan kuis seperti obsidian.ts
        q_count = 0
        q_name = "-"
        meta_q = meta.get("quiz", "").lower().replace(".md", "")
        if meta_q and meta_q in quizzes:
            q_name, q_count, _ = quizzes[meta_q]
        else:
            m_tag = re.search(r"==NILAI PRETEST\s+([^\n=]+)", raw, flags=re.IGNORECASE)
            if m_tag:
                t = m_tag.group(1).strip().lower()
                for k, v in quizzes.items():
                    if t in k:
                        q_name, q_count, _ = v
                        break
            if q_count == 0:
                title_clean = title.split(":")[-1].strip().lower()
                for k, v in quizzes.items():
                    if len(title_clean) >= 6 and title_clean in v[2]:
                        q_name, q_count, _ = v
                        break

        seya_count = len(re.findall(r"\[!tip\]|kata seya|kata broty", body, flags=re.IGNORECASE))
        miss_imgs = find_missing_images(body)

        flags = []
        if q_count == 0:
            flags.append("NO_QUIZ")
            missing_quiz_list.append(f"{sys_dir.name}/{lf.stem}")
        elif q_count != 15:
            flags.append(f"QUIZ={q_count}")
            missing_quiz_list.append(f"{sys_dir.name}/{lf.stem} ({q_count} soal)")
        if seya_count == 0:
            flags.append("NO_SEYA")
            no_seya_list.append(f"{sys_dir.name}/{lf.stem}")
        if miss_imgs:
            flags.append(f"IMG_BROKEN={len(miss_imgs)}")
            broken_img_list.append((f"{sys_dir.name}/{lf.stem}", miss_imgs))

        flag_str = f"  <-- {', '.join(flags)}" if flags else ""
        print(f"  - {lf.stem} | judul: {title} | soal: {q_count} | Seya: {seya_count}{flag_str}")
    print()

print("=== RINGKASAN TEMUAN ===")
print(f"Total submateri: {total_lessons}")
print(f"Kuis kosong / != 15 ({len(missing_quiz_list)}): {', '.join(missing_quiz_list) if missing_quiz_list else 'Aman'}")
print(f"Tanpa kotak Kata Seya ({len(no_seya_list)}): {', '.join(no_seya_list) if no_seya_list else 'Aman'}")
print(f"Gambar pecah ({len(broken_img_list)}):")
for loc, imgs in broken_img_list:
    print(f"  * {loc}: {', '.join(imgs)}")
