#!/usr/bin/env python3
import html
import json
import os
import re
import shutil
from pathlib import Path

ROOT = Path("/Users/mastff/Documents/sayabacalagi/Webpage").resolve()
PUBLIC_DIR = ROOT / "public"
ASSETS_DIR = ROOT / "assets"
IGNORE_DIRS = {".git", ".obsidian", "scripts", "assets", "public", "node_modules", "__pycache__"}

IMAGE_EXTS = {".png", ".jpg", ".jpeg", ".gif", ".webp", ".svg"}


def slugify(text: str) -> str:
    text = text.lower().strip()
    text = re.sub(r"[^a-z0-9\s-]", "", text)
    text = re.sub(r"[\s_-]+", "-", text).strip("-")
    return text or "item"


def parse_frontmatter(raw: str):
    meta = {}
    body = raw
    if raw.startswith("---\n"):
        parts = raw.split("\n---\n", 1)
        if len(parts) == 2:
            fm_lines = parts[0].splitlines()[1:]
            body = parts[1]
            curr_key = None
            for line in fm_lines:
                if re.match(r"^\s*-\s+", line) and curr_key:
                    val = re.sub(r"^\s*-\s+", "", line).strip().strip('"').strip("'")
                    meta.setdefault(curr_key, []).append(val)
                elif ":" in line:
                    k, v = line.split(":", 1)
                    k = k.strip()
                    v = v.strip().strip('"').strip("'")
                    curr_key = k
                    if v:
                        meta[k] = v
                    else:
                        meta[k] = []
    return meta, body


def collect_images():
    img_map = {}
    out_img_dir = PUBLIC_DIR / "images"
    out_img_dir.mkdir(parents=True, exist_ok=True)
    for path in ROOT.rglob("*"):
        if any(part in IGNORE_DIRS for part in path.parts):
            continue
        if path.is_file() and path.suffix.lower() in IMAGE_EXTS:
            safe_name = re.sub(r"\s+", "_", path.name)
            dest = out_img_dir / safe_name
            shutil.copy2(path, dest)
            img_map[path.name.lower()] = f"/images/{safe_name}"
    return img_map


def parse_quiz_file(path: Path):
    text = path.read_text(encoding="utf-8", errors="replace")
    _, body = parse_frontmatter(text)

    # Extract intro reference (e.g., "berdasarkan bab **Approach...**" or "Bab 318")
    intro_lines = []
    for line in body.splitlines():
        if re.match(r"^\s*1\.\s+", line):
            break
        intro_lines.append(line)
    intro_text = " ".join(intro_lines)

    # Split questions section vs Kunci Jawaban
    parts = re.split(r"\*\*Kunci Jawaban:?\*\*|Kunci Jawaban:?", body, maxsplit=1, flags=re.IGNORECASE)
    q_block = parts[0]
    ans_block = parts[1] if len(parts) > 1 else ""

    answers = {}
    for m in re.finditer(r"^\s*(\d+)\.\s*([A-Ea-e])\b", ans_block, flags=re.MULTILINE):
        answers[int(m.group(1))] = m.group(2).upper()

    questions = []
    curr_q = None
    for line in q_block.splitlines():
        s = line.strip()
        if not s:
            continue
        qm = re.match(r"^(\d+)\.\s+(.+)$", s)
        if qm:
            if curr_q and curr_q["options"]:
                questions.append(curr_q)
            qnum = int(qm.group(1))
            curr_q = {
                "num": qnum,
                "question": format_inline(qm.group(2), {}),
                "options": {},
                "answer": answers.get(qnum, "A"),
            }
            continue
        om = re.match(r"^([A-Ea-e])\.\s+(.+)$", s)
        if om and curr_q is not None:
            curr_q["options"][om.group(1).upper()] = format_inline(om.group(2), {})

    if curr_q and curr_q["options"]:
        questions.append(curr_q)

    return {
        "path": path,
        "stem": path.stem,
        "intro": intro_text,
        "questions": questions,
    }


def format_inline(text: str, img_map: dict) -> str:
    # Protect LaTeX math ($...$ and $$...$$) before escaping HTML
    math_tokens = []

    def save_math(m):
        idx = len(math_tokens)
        math_tokens.append(m.group(0))
        return f"@@MATH{idx}@@"

    text = re.sub(r"\$\$.+?\$\$", save_math, text)
    text = re.sub(r"\$[^$\n]+?\$", save_math, text)

    # Handle Obsidian image embeds ![[file.png]] or ![[file.png|300]]
    def repl_obsidian_img(m):
        raw_target = m.group(1).split("|")[0].strip()
        fname = Path(raw_target).name.lower()
        fallback = re.sub(r"\s+", "_", Path(raw_target).name)
        src = img_map.get(fname, f"/images/{fallback}")
        return f'@@IMG_START@@{src}@@IMG_ALT@@{html.escape(Path(raw_target).stem)}@@IMG_END@@'

    text = re.sub(r"!\[\[([^\]]+)\]\]", repl_obsidian_img, text)

    # Handle Wikilinks [[Target]] or [[Target|Label]]
    def repl_wikilink(m):
        inner = m.group(1)
        label = inner.split("|")[-1].strip()
        return f"<strong>{html.escape(label)}</strong>"

    text = re.sub(r"\[\[([^\]]+)\]\]", repl_wikilink, text)

    # Remove footnote markers [^1] cleanly into superscript
    text = re.sub(r"\[\^(\d+)\]", r"<sup>[\1]</sup>", text)

    text = html.escape(text)

    # Restore image tags
    text = re.sub(
        r"@@IMG_START@@(.*?)@@IMG_ALT@@(.*?)@@IMG_END@@",
        r'<img src="\1" alt="\2" loading="lazy" />',
        text,
    )

    # Standard markdown images ![alt](url)
    text = re.sub(
        r"!\[([^\]]*)\]\(([^)]+)\)",
        r'<img src="\2" alt="\1" loading="lazy" />',
        text,
    )
    # Links [label](url)
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', text)
    # Bold & Italic & Code
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*(.+?)\*", r"<em>\1</em>", text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)

    for idx, tok in enumerate(math_tokens):
        text = text.replace(f"@@MATH{idx}@@", tok)

    return text


def md_to_html(md_text: str, img_map: dict) -> str:
    # Strip custom Obsidian pretest/posttest markers like ==NILAI PRETEST...== or ==POSTEST==
    lines = [
        ln for ln in md_text.splitlines()
        if not re.match(r"^\s*==(NILAI PRETEST|POSTEST).*$", ln.strip(), flags=re.IGNORECASE)
    ]

    out = []
    i = 0
    n = len(lines)

    while i < n:
        line = lines[i]
        stripped = line.strip()

        if not stripped:
            i += 1
            continue

        if stripped == "---":
            out.append("<hr />")
            i += 1
            continue

        # Footnote definition lines at bottom
        if re.match(r"^\[\^\d+\]:", stripped):
            fn_items = []
            while i < n and re.match(r"^\[\^\d+\]:", lines[i].strip()):
                fn_line = re.sub(r"^\[\^(\d+)\]:\s*", r"<strong>[\1]</strong> ", lines[i].strip())
                fn_items.append(f"<p style='font-size:0.84rem;color:#5b6b82;margin:4px 0;'>{format_inline(fn_line, img_map)}</p>")
                i += 1
            out.extend(fn_items)
            continue

        # Headings
        hm = re.match(r"^(#{1,4})\s+(.+)$", stripped)
        if hm:
            lvl = len(hm.group(1))
            out.append(f"<h{lvl}>{format_inline(hm.group(2), img_map)}</h{lvl}>")
            i += 1
            continue

        # Blockquotes & Obsidian Callouts (> [!tip] Kata Broty / > [!abstract])
        if stripped.startswith(">"):
            bq_lines = []
            while i < n and lines[i].strip().startswith(">"):
                bq_lines.append(re.sub(r"^>\s?", "", lines[i].strip()))
                i += 1

            first = bq_lines[0] if bq_lines else ""
            cm = re.match(r"^\[!([a-zA-Z0-9_-]+)\]\s*(.*)$", first)
            if cm:
                ctype = cm.group(1).lower()
                ctitle = cm.group(2).strip()
                inner_html = md_to_html("\n".join(bq_lines[1:]), img_map)
                if "broty" in ctitle.lower() or ctype == "broty":
                    label = ctitle if ctitle else "Kata Broty"
                    out.append(f"""
                    <div class="broty-card">
                      <div class="broty-avatar"></div>
                      <div class="broty-body">
                        <div class="broty-name">{html.escape(label)}</div>
                        {inner_html}
                      </div>
                    </div>
                    """)
                else:
                    title_html = f'<div class="callout-title">{format_inline(ctitle or ctype.title(), img_map)}</div>'
                    out.append(f'<div class="callout-abstract">{title_html}{inner_html}</div>')
            else:
                inner_html = md_to_html("\n".join(bq_lines), img_map)
                out.append(f"<blockquote>{inner_html}</blockquote>")
            continue

        # Markdown Tables
        if "|" in stripped and i + 1 < n and re.match(r"^\|?[\s:-]+\|[\s|:-]+$", lines[i + 1].strip()):
            header_cells = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2  # skip header + separator
            rows = []
            while i < n and "|" in lines[i].strip() and lines[i].strip():
                row_cells = [c.strip() for c in lines[i].strip().strip("|").split("|")]
                rows.append(row_cells)
                i += 1
            ths = "".join(f"<th>{format_inline(c, img_map)}</th>" for c in header_cells)
            trs = ""
            for r in rows:
                tds = "".join(f"<td>{format_inline(c, img_map)}</td>" for c in r)
                trs += f"<tr>{tds}</tr>"
            out.append(f'<div class="table-wrap"><table><thead><tr>{ths}</tr></thead><tbody>{trs}</tbody></table></div>')
            continue

        # Unordered List
        if re.match(r"^[-*]\s+", stripped):
            items = []
            while i < n and re.match(r"^\s*[-*]\s+", lines[i]):
                item_txt = re.sub(r"^\s*[-*]\s+", "", lines[i])
                items.append(f"<li>{format_inline(item_txt, img_map)}</li>")
                i += 1
            out.append(f"<ul>{''.join(items)}</ul>")
            continue

        # Ordered List
        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < n and re.match(r"^\s*\d+\.\s+", lines[i]):
                item_txt = re.sub(r"^\s*\d+\.\s+", "", lines[i])
                items.append(f"<li>{format_inline(item_txt, img_map)}</li>")
                i += 1
            out.append(f"<ol>{''.join(items)}</ol>")
            continue

        # Standalone Obsidian Image Embed
        if re.match(r"^!\[\[[^\]]+\]\]$", stripped):
            out.append(f"<p>{format_inline(stripped, img_map)}</p>")
            i += 1
            continue

        # Regular Paragraph
        para_lines = []
        while i < n and lines[i].strip() and not (
            lines[i].strip().startswith(("#", ">", "---"))
            or re.match(r"^\s*[-*]\s+", lines[i])
            or re.match(r"^\s*\d+\.\s+", lines[i])
            or ("|" in lines[i] and i + 1 < n and re.match(r"^\|?[\s:-]+\|[\s|:-]+$", lines[i + 1].strip()))
        ):
            para_lines.append(lines[i].strip())
            i += 1
        out.append(f"<p>{format_inline(' '.join(para_lines), img_map)}</p>")

    return "\n".join(out)


def page_shell(title: str, breadcrumb_html: str, body_html: str) -> str:
    return f"""<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>{html.escape(title)} — MedBroty</title>
  <link rel="stylesheet" href="/assets/style.css" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
    onload="renderMathInElement(document.body, {{delimiters: [{{left: '$$', right: '$$', display: true}}, {{left: '$', right: '$', display: false}}]}});"></script>
</head>
<body>
  <header class="topbar">
    <div class="topbar-inner">
      <a class="brand" href="/">
        <span>🩺 MedBroty</span>
        <span class="brand-badge">FK Study</span>
      </a>
      <nav class="breadcrumb">{breadcrumb_html}</nav>
    </div>
  </header>
  <main class="container">
    {body_html}
  </main>
  <script src="/assets/app.js"></script>
</body>
</html>"""


def match_quiz_to_lesson(lesson: dict, quizzes: list):
    # 1. Explicit frontmatter quiz filename
    if lesson["meta"].get("quiz"):
        target = lesson["meta"]["quiz"].lower().replace(".md", "")
        for q in quizzes:
            if q["stem"].lower() == target:
                return q

    # 2. Explicit ==NILAI PRETEST <quiz_stem> marker inside lesson raw text
    m = re.search(r"==NILAI PRETEST\s+([^\n=]+)", lesson["raw"], flags=re.IGNORECASE)
    if m:
        target = m.group(1).strip().lower()
        for q in quizzes:
            if target in q["stem"].lower():
                return q

    # 3. Match by Chapter number (e.g., Chapter 318 <-> Bab 318)
    sec_ed = " ".join(lesson["meta"].get("section_editors", [])) if isinstance(lesson["meta"].get("section_editors"), list) else str(lesson["meta"].get("section_editors", ""))
    ch_match = re.search(r"Chapter\s+(\d+)", sec_ed + " " + lesson["raw"][:400], flags=re.IGNORECASE)
    if ch_match:
        ch_num = ch_match.group(1)
        for q in quizzes:
            if re.search(rf"\b(?:Bab|Chapter)\s+{ch_num}\b", q["intro"], flags=re.IGNORECASE):
                return q

    # 4. Match by Title substring in quiz intro
    title_clean = lesson["title"].split(":")[-1].strip().lower()
    if len(title_clean) >= 6:
        for q in quizzes:
            if title_clean in q["intro"].lower() or lesson["title"].lower() in q["intro"].lower():
                return q

    return None


def build():
    if PUBLIC_DIR.exists():
        shutil.rmtree(PUBLIC_DIR)
    PUBLIC_DIR.mkdir(parents=True)

    # Copy CSS & JS
    pub_assets = PUBLIC_DIR / "assets"
    pub_assets.mkdir(parents=True)
    shutil.copy2(ASSETS_DIR / "style.css", pub_assets / "style.css")
    shutil.copy2(ASSETS_DIR / "app.js", pub_assets / "app.js")

    img_map = collect_images()

    # Discover top-level subject folders (Endokrin, Gastrointestinal, etc.)
    systems = []
    for folder in sorted(ROOT.iterdir()):
        if not folder.is_dir() or folder.name in IGNORE_DIRS or folder.name.startswith("."):
            continue

        sys_name = folder.name
        sys_slug = slugify(sys_name)
        landing_md = None
        quizzes = []
        lessons = []

        for md_file in sorted(folder.rglob("*.md")):
            stem_lower = md_file.stem.lower()
            if "landing" in stem_lower:
                landing_md = md_file
            elif "pre-postest" in stem_lower or "pretest" in stem_lower:
                q_obj = parse_quiz_file(md_file)
                if q_obj["questions"]:
                    quizzes.append(q_obj)
            else:
                raw = md_file.read_text(encoding="utf-8", errors="replace")
                meta, body = parse_frontmatter(raw)
                title = meta.get("title") or md_file.stem
                rel_parent = md_file.parent.relative_to(folder).as_posix()
                group = "Materi Utama" if rel_parent == "." else rel_parent
                lesson_slug = f"{sys_slug}/{slugify(md_file.stem)}"
                lessons.append({
                    "path": md_file,
                    "stem": md_file.stem,
                    "slug": lesson_slug,
                    "file_slug": slugify(md_file.stem),
                    "title": title,
                    "group": group,
                    "meta": meta,
                    "raw": raw,
                    "body": body,
                    "quiz": None,
                })

        # Pair quizzes to lessons
        for lesson in lessons:
            matched_q = match_quiz_to_lesson(lesson, quizzes)
            if matched_q:
                lesson["quiz"] = matched_q["questions"]

        if lessons or landing_md:
            systems.append({
                "name": sys_name,
                "slug": sys_slug,
                "landing_md": landing_md,
                "lessons": lessons,
            })

    # Build individual subtopic pages & subject landing pages
    home_cards_html = []
    for sys in systems:
        sys_out_dir = PUBLIC_DIR / sys["slug"]
        sys_out_dir.mkdir(parents=True, exist_ok=True)

        lesson_slugs = [ls["slug"] for ls in sys["lessons"]]
        home_cards_html.append(f"""
        <a class="system-card" href="/{sys['slug']}/" data-system-slug="{sys['slug']}" data-lesson-slugs='{json.dumps(lesson_slugs)}'>
          <div class="system-card-top">
            <h2 class="system-title">{html.escape(sys['name'])}</h2>
            <span class="system-count">{len(sys['lessons'])} Submateri</span>
          </div>
          <div class="progress-wrap">
            <div class="progress-meta">
              <span class="progress-text">0/{len(sys['lessons'])} Submateri (0%)</span>
              <span class="progress-avg">Belum ada nilai</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill"></div>
            </div>
          </div>
        </a>
        """)

        # Group lessons by subfolder (Dasar, Pato, ACLS, etc.)
        groups = {}
        for ls in sys["lessons"]:
            groups.setdefault(ls["group"], []).append(ls)

        groups_html = []
        for grp_name, grp_lessons in groups.items():
            cards = []
            for ls in grp_lessons:
                q_count = len(ls["quiz"]) if ls["quiz"] else 0
                sub_info = f"{q_count} Soal Pre/Posttest" if q_count else "Catatan Materi + Broty"
                cards.append(f"""
                <a class="lesson-card" href="/{ls['slug']}" data-lesson-slug="{ls['slug']}">
                  <div>
                    <div class="lesson-card-title">{html.escape(ls['title'])}</div>
                    <div class="lesson-card-sub">{html.escape(ls['stem'])} • {sub_info}</div>
                  </div>
                  <div class="lesson-card-footer">
                    <span class="score-pill todo">Belum Dikerjakan</span>
                    <span class="lesson-status-text" style="font-weight:600;color:var(--primary);">Mulai Pretest →</span>
                  </div>
                </a>
                """)
            groups_html.append(f"""
            <div class="group-heading">{html.escape(grp_name)}</div>
            <div class="lesson-grid">{''.join(cards)}</div>
            """)

        # Optional SKDI / Landing notes inside collapsible box so subtopic selection stays clean
        landing_extra = ""
        if sys["landing_md"]:
            l_raw = sys["landing_md"].read_text(encoding="utf-8", errors="replace")
            _, l_body = parse_frontmatter(l_raw)
            landing_extra = f"""
            <details class="skdi-box">
              <summary>📋 Peta Kompetensi SKDI & Catatan Pengantar {html.escape(sys['name'])}</summary>
              <div style="margin-top:14px;">{md_to_html(l_body, img_map)}</div>
            </details>
            """

        sys_body = f"""
        <div class="compact-hero">
          <div>
            <h1>Sistem {html.escape(sys['name'])}</h1>
            <p>Pilih submateri di bawah. Kerjakan Pretest dulu (1x attempt), baca bareng Broty, lalu kunci nilai Posttest!</p>
          </div>
          <div class="hero-stats">
            <div class="hero-pill">
              <strong id="system-progress-summary">0/{len(sys['lessons'])}</strong>
              <span>Tuntas</span>
            </div>
          </div>
        </div>
        {''.join(groups_html)}
        {landing_extra}
        """

        (sys_out_dir / "index.html").write_text(
            page_shell(
                sys["name"],
                f'<a href="/">Home</a> <span>/</span> <strong>{html.escape(sys["name"])}</strong>',
                sys_body,
            ),
            encoding="utf-8",
        )

        # Build each subtopic page
        for ls in sys["lessons"]:
            article_html = md_to_html(ls["body"], img_map)
            quiz_json_str = json.dumps(ls["quiz"] or [], ensure_ascii=False)

            lesson_body = f"""
            <div id="lesson-app" data-slug="{ls['slug']}">
              <div class="stage-bar">
                <div id="step-ind-1" class="stage-step active">1. Pretest (1x • Kaku)</div>
                <div id="step-ind-2" class="stage-step">2. Materi + Broty</div>
                <div id="step-ind-3" class="stage-step">3. Posttest (1x • Nilai Final)</div>
              </div>

              <!-- FASE 1: PRETEST -->
              <section id="stage-pretest" class="quiz-box">
                <div class="quiz-header">
                  <div>
                    <h2>📝 Pretest: {html.escape(ls['title'])}</h2>
                    <p style="margin:4px 0 0;font-size:0.85rem;color:var(--muted);">Kerjakan semampunya tanpa nyontek! Nilai langsung keluar & terkunci (tidak bisa retake).</p>
                  </div>
                  <span class="lock-badge unlocked">1x KESEMPATAN</span>
                </div>
                <div class="q-list"></div>
                <button class="btn btn-submit-quiz" type="button">Kunci Jawaban Pretest & Buka Materi</button>
                <div class="score-result-banner hidden"></div>
              </section>

              <!-- FASE 2: MATERI + BROTY -->
              <section id="stage-material" class="hidden">
                <div id="broty-pretest-debrief" class="broty-card remediation">
                  <div class="broty-avatar"></div>
                  <div class="broty-body">
                    <div class="broty-name">🩺 Broty • Teman Belajar Kamu</div>
                    <div id="broty-debrief-content"></div>
                  </div>
                </div>

                <article class="article-card">
                  <h1>{html.escape(ls['title'])}</h1>
                  <div id="lesson-article-body">
                    {article_html}
                  </div>
                </article>

                <div id="no-quiz-complete-wrap" class="quiz-box hidden" style="text-align:center;">
                  <p style="margin-top:0;">Submateri ini belum punya file bank soal <code>Pre-postest</code> di Obsidian.</p>
                  <button id="btn-mark-read" class="btn" type="button">Tandai Selesai Belajar ✓</button>
                </div>
              </section>

              <!-- FASE 3: POSTTEST -->
              <section id="stage-posttest" class="quiz-box hidden">
                <div class="quiz-header">
                  <div>
                    <h2>🎯 Posttest Final: {html.escape(ls['title'])}</h2>
                    <p style="margin:4px 0 0;font-size:0.85rem;color:var(--muted);">Ujian akhir submateri. Setelah submit, nilai permanen dan pembahasan benar/salah langsung terbuka.</p>
                  </div>
                  <span class="lock-badge unlocked">1x KESEMPATAN</span>
                </div>
                <div class="q-list"></div>
                <button class="btn btn-submit-quiz" type="button">Submit Posttest & Lihat Pembahasan</button>
                <div class="score-result-banner hidden"></div>
              </section>

              <script id="quiz-json" type="application/json">{quiz_json_str}</script>
            </div>
            """

            (sys_out_dir / f"{ls['file_slug']}.html").write_text(
                page_shell(
                    ls["title"],
                    f'<a href="/">Home</a> <span>/</span> <a href="/{sys["slug"]}/">{html.escape(sys["name"])}</a> <span>/</span> <strong>{html.escape(ls["stem"])}</strong>',
                    lesson_body,
                ),
                encoding="utf-8",
            )

    # Build Home Landing Page (Compact Grid + Progress Bars)
    home_body = f"""
    <div class="compact-hero">
      <div>
        <h1>🩺 MedBroty — Modul Belajar Kedokteran</h1>
        <p>Pretest kaku 1x • Belajar bareng Broty (slang &amp; mnemonik) • Kunci nilai Posttest</p>
      </div>
      <div class="hero-stats">
        <div class="hero-pill">
          <strong id="hero-total-done">0/0</strong>
          <span>Submateri</span>
        </div>
        <div class="hero-pill">
          <strong id="hero-avg-score">-</strong>
          <span>Rata-rata Post</span>
        </div>
      </div>
    </div>
    <div class="system-grid">
      {''.join(home_cards_html)}
    </div>
    """

    (PUBLIC_DIR / "index.html").write_text(
        page_shell("Home", "<strong>Pilih Sistem Organ</strong>", home_body),
        encoding="utf-8",
    )

    print(f"Build selesai: {len(systems)} sistem organ berhasil dikompilasi ke {PUBLIC_DIR}")


if __name__ == "__main__":
    build()
