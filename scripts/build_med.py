#!/usr/bin/env python3
import html
import json
import re
import shutil
from pathlib import Path

ROOT = Path("/Users/mastff/Documents/sayabacalagi/Webpage").resolve()
PUBLIC_DIR = ROOT / "public"
ASSETS_DIR = ROOT / "assets"
IGNORE_DIRS = {".git", ".obsidian", "scripts", "assets", "public", "node_modules", "__pycache__", "MEDIA"}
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
                    meta[k] = v if v else []
    return meta, body


def collect_images():
    img_map = {}
    out_img_dir = PUBLIC_DIR / "images"
    out_img_dir.mkdir(parents=True, exist_ok=True)
    for path in ROOT.rglob("*"):
        if any(part in {".git", ".obsidian", "scripts", "assets", "public", "node_modules", "__pycache__"} for part in path.parts):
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

    intro_lines = []
    for line in body.splitlines():
        if re.match(r"^\s*1\.\s+", line):
            break
        intro_lines.append(line)
    intro_text = " ".join(intro_lines)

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
    math_tokens = []

    def save_math(m):
        idx = len(math_tokens)
        math_tokens.append(m.group(0))
        return f"@@MATH{idx}@@"

    text = re.sub(r"\$\$.+?\$\$", save_math, text)
    text = re.sub(r"\$[^$\n]+?\$", save_math, text)

    def repl_obsidian_img(m):
        raw_target = m.group(1).split("|")[0].strip()
        fname = Path(raw_target).name.lower()
        fallback = re.sub(r"\s+", "_", Path(raw_target).name)
        src = img_map.get(fname, f"/images/{fallback}")
        alt_txt = html.escape(Path(raw_target).stem)
        return f"@@IMG_START@@{src}@@IMG_ALT@@{alt_txt}@@IMG_END@@"

    text = re.sub(r"!\[\[([^\]]+)\]\]", repl_obsidian_img, text)

    def repl_wikilink(m):
        inner = m.group(1)
        label = inner.split("|")[-1].strip()
        return f"<strong>{html.escape(label)}</strong>"

    text = re.sub(r"\[\[([^\]]+)\]\]", repl_wikilink, text)
    text = re.sub(r"\[\^(\d+)\]", r"<sup>[\1]</sup>", text)
    text = html.escape(text)

    text = re.sub(
        r"@@IMG_START@@(.*?)@@IMG_ALT@@(.*?)@@IMG_END@@",
        r'<img src="\1" alt="\2" loading="lazy" />',
        text,
    )
    text = re.sub(
        r"!\[([^\]]*)\]\(([^)]+)\)",
        r'<img src="\2" alt="\1" loading="lazy" />',
        text,
    )
    text = re.sub(r"\[([^\]]+)\]\(([^)]+)\)", r'<a href="\2" target="_blank" rel="noopener">\1</a>', text)
    text = re.sub(r"\*\*(.+?)\*\*", r"<strong>\1</strong>", text)
    text = re.sub(r"\*(.+?)\*", r"<em>\1</em>", text)
    text = re.sub(r"`([^`]+)`", r"<code>\1</code>", text)

    for idx, tok in enumerate(math_tokens):
        text = text.replace(f"@@MATH{idx}@@", tok)

    return text


def md_to_html(md_text: str, img_map: dict) -> str:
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

        if re.match(r"^\[\^\d+\]:", stripped):
            fn_items = []
            while i < n and re.match(r"^\[\^\d+\]:", lines[i].strip()):
                fn_line = re.sub(r"^\[\^(\d+)\]:\s*", r"<strong>[\1]</strong> ", lines[i].strip())
                fn_items.append(f"<p style='font-size:0.84rem;color:#5b6b82;margin:4px 0;'>{format_inline(fn_line, img_map)}</p>")
                i += 1
            out.extend(fn_items)
            continue

        hm = re.match(r"^(#{1,4})\s+(.+)$", stripped)
        if hm:
            lvl = len(hm.group(1))
            out.append(f"<h{lvl}>{format_inline(hm.group(2), img_map)}</h{lvl}>")
            i += 1
            continue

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

        if "|" in stripped and i + 1 < n and re.match(r"^\|?[\s:-]+\|[\s|:-]+$", lines[i + 1].strip()):
            header_cells = [c.strip() for c in stripped.strip("|").split("|")]
            i += 2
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

        if re.match(r"^[-*]\s+", stripped):
            items = []
            while i < n and re.match(r"^\s*[-*]\s+", lines[i]):
                item_txt = re.sub(r"^\s*[-*]\s+", "", lines[i])
                items.append(f"<li>{format_inline(item_txt, img_map)}</li>")
                i += 1
            out.append(f"<ul>{''.join(items)}</ul>")
            continue

        if re.match(r"^\d+\.\s+", stripped):
            items = []
            while i < n and re.match(r"^\s*\d+\.\s+", lines[i]):
                item_txt = re.sub(r"^\s*\d+\.\s+", "", lines[i])
                items.append(f"<li>{format_inline(item_txt, img_map)}</li>")
                i += 1
            out.append(f"<ol>{''.join(items)}</ol>")
            continue

        if re.match(r"^!\[\[[^\]]+\]\]$", stripped):
            out.append(f"<p>{format_inline(stripped, img_map)}</p>")
            i += 1
            continue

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
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>{html.escape(title)} — di-rumah</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/style.css?v=p8-20261207e" />
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css" />
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js"></script>
  <script defer src="https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/contrib/auto-render.min.js"
    onload="renderMathInElement(document.body, {{delimiters: [{{left: '$$', right: '$$', display: true}}, {{left: '$', right: '$', display: false}}]}});"></script>
</head>
<body>
  <header class="dr-header dr-subpage-header" role="banner">
    <div class="dr-container dr-header-inner">
      <a class="dr-brand" href="/" aria-label="Beranda di-rumah">
        <span class="dr-monogram" aria-hidden="true">d.</span>
        <span class="dr-wordmark">di-rumah<span class="dr-dot">.</span></span>
      </a>
      <nav id="dr-main-nav" class="dr-nav" aria-label="Navigasi utama">
        <a href="/#katalog-sistem">Materi</a>
        <a href="/#tentang-di-rumah">Tentang</a>
        <a href="/#request-materi">Usulan</a>
        <a href="/#sumpah-hipokrates">Sumpah</a>
      </nav>
      <div id="account-auth-bar" class="dr-header-right" aria-label="Akun peserta belajar"></div>
      <button id="dr-mobile-toggle" class="dr-mobile-toggle" type="button" aria-expanded="false" aria-controls="dr-main-nav" aria-label="Buka menu navigasi">
        <span></span><span></span>
      </button>
    </div>
  </header>
  <main class="container dr-subpage-main">
    <nav class="breadcrumb dr-subpage-breadcrumb" aria-label="Jejak halaman">{breadcrumb_html}</nav>
    {body_html}
  </main>
  <script src="/assets/app.js?v=p8-20261207e"></script>
</body>
</html>"""


def match_quiz_to_lesson(lesson: dict, quizzes: list):
    if lesson["meta"].get("quiz"):
        target = lesson["meta"]["quiz"].lower().replace(".md", "")
        for q in quizzes:
            if q["stem"].lower() == target:
                return q

    m = re.search(r"==NILAI PRETEST\s+([^\n=]+)", lesson["raw"], flags=re.IGNORECASE)
    if m:
        target = m.group(1).strip().lower()
        for q in quizzes:
            if target in q["stem"].lower():
                return q

    sec_ed = " ".join(lesson["meta"].get("section_editors", [])) if isinstance(lesson["meta"].get("section_editors"), list) else str(lesson["meta"].get("section_editors", ""))
    ch_match = re.search(r"Chapter\s+(\d+)", sec_ed + " " + lesson["raw"][:400], flags=re.IGNORECASE)
    if ch_match:
        ch_num = ch_match.group(1)
        for q in quizzes:
            if re.search(rf"\b(?:Bab|Chapter)\s+{ch_num}\b", q["intro"], flags=re.IGNORECASE):
                return q

    title_clean = lesson["title"].split(":")[-1].strip().lower()
    if len(title_clean) >= 6:
        for q in quizzes:
            if title_clean in q["intro"].lower() or lesson["title"].lower() in q["intro"].lower():
                return q

    return None


def parse_home_landing_md():
    landing_file = ROOT / "Untuk Sjawatdh (Landing).md"
    data = {
        "preface": "",
        "acknowledgements": "",
        "oath": [],
    }
    if not landing_file.exists():
        return data

    raw = landing_file.read_text(encoding="utf-8", errors="replace")
    _, body = parse_frontmatter(raw)
    section = None
    for line in body.splitlines():
        s = line.strip()
        if not s:
            continue
        if s.startswith("## "):
            h = s[3:].lower()
            if "kata pengantar" in h or "preface" in h:
                section = "preface"
            elif "ucapan terima kasih" in h or "acknowledgement" in h:
                section = "acknowledgements"
            elif "sumpah" in h or "oath" in h:
                section = "oath"
            else:
                section = None
            continue

        if section == "preface":
            data["preface"] += (" " if data["preface"] else "") + s
        elif section == "acknowledgements":
            data["acknowledgements"] += (" " if data["acknowledgements"] else "") + s
        elif section == "oath" and s.startswith("- "):
            data["oath"].append(s[2:].strip())
    return data


def build():
    if PUBLIC_DIR.exists():
        shutil.rmtree(PUBLIC_DIR)
    PUBLIC_DIR.mkdir(parents=True)

    pub_assets = PUBLIC_DIR / "assets"
    pub_assets.mkdir(parents=True)
    shutil.copy2(ASSETS_DIR / "style.css", pub_assets / "style.css")
    shutil.copy2(ASSETS_DIR / "app.js", pub_assets / "app.js")
    broty_src = ROOT / "MEDIA" / "Broty.png"
    if not broty_src.exists():
        broty_src = ASSETS_DIR / "Broty.png"
    if broty_src.exists():
        (PUBLIC_DIR / "images").mkdir(parents=True, exist_ok=True)
        shutil.copy2(broty_src, PUBLIC_DIR / "images" / "Broty.png")

    img_map = collect_images()

    systems_ordered = []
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
            if "landing" in stem_lower or "clinical reference hub" in stem_lower:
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

        for lesson in lessons:
            matched_q = match_quiz_to_lesson(lesson, quizzes)
            if matched_q:
                lesson["quiz"] = matched_q["questions"]

        if lessons or landing_md:
            systems_ordered.append({
                "name": sys_name,
                "slug": sys_slug,
                "landing_md": landing_md,
                "lessons": lessons,
            })

    home_cards_html = []
    for sys in systems_ordered:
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

        landing_extra = ""
        if sys["landing_md"]:
            l_raw = sys["landing_md"].read_text(encoding="utf-8", errors="replace")
            _, l_body = parse_frontmatter(l_raw)
            landing_extra = f"""
            <details class="skdi-box">
              <summary>📋 Peta Kompetensi SKDI &amp; Catatan Pengantar {html.escape(sys['name'])}</summary>
              <div style="margin-top:14px;">{md_to_html(l_body, img_map)}</div>
            </details>
            """

        sys_body = f"""
<div class="compact-hero">
          <div>
            <h1>Sistem {html.escape(sys['name'])}</h1>
            <p>Pilih submateri di bawah—cek baseline di Pretest, bedah materi bareng Broty, lalu kunci skor akhirmu di Posttest.</p>
          </div>
          <div class="hero-stats">
            <div class="hero-pill">
              <strong id="system-progress-summary">0/{len(sys['lessons'])}</strong>
              <span>Submateri Selesai</span>
            </div>
          </div>
        </div>
        {''.join(groups_html)}
        {landing_extra}
        """

        (sys_out_dir / "index.html").write_text(
            page_shell(
                sys["name"],
                f'<a href="/">Beranda</a> <span>/</span> <strong>{html.escape(sys["name"])}</strong>',
                sys_body,
            ),
            encoding="utf-8",
        )

        for ls in sys["lessons"]:
            article_html = md_to_html(ls["body"], img_map)
            quiz_json_str = json.dumps(ls["quiz"] or [], ensure_ascii=False)

            lesson_body = f"""
            <div id="lesson-app" data-slug="{ls['slug']}">
              <div class="stage-bar stage-bar-scroll" id="lesson-scroll-bar" role="progressbar" aria-label="Progres baca & evaluasi" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0">
        <div class="stage-bar-track">
          <div class="stage-bar-fill" id="lesson-scroll-fill"></div>
        </div>
      </div>
                <div id="step-ind-2" class="stage-step">2. Bedah Materi + Broty</div>
                <div id="step-ind-3" class="stage-step">3. Posttest • Skor Final</div>
              </div>

              <section id="stage-pretest" class="quiz-box" aria-labelledby="pretest-heading">
                <div class="quiz-header">
                  <div>
                    <h2 id="pretest-heading">📝 Pretest: {html.escape(ls['title'])}</h2>
                  </div>
                  <span class="lock-badge unlocked">1x ATTEMPT</span>
                </div>
                <div class="why-lock-note">
                </div>
                <div class="q-list"></div>
                <div class="quiz-toolbar">
                  <span class="quiz-counter">Terjawab: 0 / 0 soal</span>
                  <button class="btn btn-submit-quiz" type="button">Review &amp; Kunci Pretest</button>
                </div>
                <div class="inline-alert hidden" role="alert" tabindex="-1"></div>
                <div class="review-panel hidden"></div>
                <div class="score-result-banner hidden" aria-live="polite" tabindex="-1"></div>
              </section>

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
                  <footer class="article-meta-footer">
                    <div><strong>Penyusun / Reviewer:</strong> {html.escape(', '.join(ls['meta'].get('authors', ['Lazuardi Akbar, dr.'])) if isinstance(ls['meta'].get('authors'), list) else str(ls['meta'].get('authors', 'Lazuardi Akbar, dr.')))} • <strong>Pembaruan:</strong> {html.escape(str(ls['meta'].get('topic_last_updated', '2026-12')))}</div>
                    <div><strong>Disclaimer Medis:</strong> Catatan ini disusun untuk latihan belajar mandiri mahasiswa kedokteran (progres tersimpan lokal di browser) dan tidak menggantikan buku teks resmi maupun keputusan klinis pada pasien.</div>
                  </footer>
                </article>

                <div id="no-quiz-complete-wrap" class="quiz-box hidden" style="text-align:center;">
                  <p style="margin-top:0;">Submateri ini belum punya file bank soal <code>Pre-postest</code> di Obsidian.</p>
                  <button id="btn-mark-read" class="btn" type="button">Tandai Selesai Belajar ✓</button>
                </div>
              </section>

              <section id="stage-posttest" class="quiz-box hidden" aria-labelledby="posttest-heading">
                <div class="quiz-header">
                  <div>
                    <h2 id="posttest-heading">🎯 Posttest Akhir: {html.escape(ls['title'])}</h2>
                    <p style="margin:4px 0 0;font-size:0.85rem;color:var(--muted);">Urutan soal &amp; opsi diacak. Setelah dikunci, status ✓ Benar / ✗ Salah terbuka penuh.</p>
                  </div>
                  <span class="lock-badge unlocked">1x ATTEMPT</span>
                </div>
                <div class="q-list"></div>
                <div class="quiz-toolbar">
                  <span class="quiz-counter">Terjawab: 0 / 0 soal</span>
                  <button class="btn btn-submit-quiz" type="button">Review &amp; Kirim Posttest</button>
                </div>
                <div class="inline-alert hidden" role="alert" tabindex="-1"></div>
                <div class="review-panel hidden"></div>
                <div class="score-result-banner hidden" aria-live="polite" tabindex="-1"></div>
              </section>

              <script id="quiz-json" type="application/json">{quiz_json_str}</script>
            </div>
            """

            (sys_out_dir / f"{ls['file_slug']}.html").write_text(
                page_shell(
                    ls["title"],
                    f'<a href="/">Beranda</a> <span>/</span> <a href="/{sys["slug"]}/">{html.escape(sys["name"])}</a> <span>/</span> <strong>{html.escape(ls["stem"])}</strong>',
                    lesson_body,
                ),
                encoding="utf-8",
            )

    home_data = parse_home_landing_md()
    preface_html = format_inline(home_data["preface"], img_map)
    ack_html = format_inline(home_data["acknowledgements"], img_map)
    oath_items_html = "".join(f"<li>{format_inline(o, img_map)}</li>" for o in home_data["oath"])

    home_body = f"""
    <nav class="dirumah-nav" aria-label="Navigasi utama di-rumah">
      <a class="dirumah-nav-brand" href="/">
        <span class="brand-monogram" aria-hidden="true">d.</span>
        <span class="brand-wordmark">di-rumah</span>
      </a>
      <div class="dirumah-nav-links">
        <a href="#katalog-sistem">Materi</a>
        <a href="#tentang-di-rumah">Tentang</a>
        <a href="#req-heading">Request Materi</a>
        <a href="#account-auth-bar">Masuk</a>
      </div>
    </nav>
    <section id="account-auth-bar" class="auth-strip" aria-label="Akun peserta belajar">
      <div>
        <div id="auth-status-label" class="auth-status">Kamu sedang belajar sebagai tamu.</div>
        <div style="font-size:0.78rem;color:var(--muted);">Gunakan <strong>@nama</strong> + <strong>password</strong> untuk memisahkan progres pretest/posttest di perangkat ini.</div>
      </div>
      <div class="auth-form">
      </div>
      <div id="auth-msg" style="width:100%;font-size:0.8rem;" aria-live="polite"></div>
    </section>

    <div class="compact-hero">
      <div>
        <h1>🩺 di-rumah — Untuk Sejawat</h1>
        <p>Cek baseline lewat Pretest, bedah konsep bareng Broty, lalu kunci skor akhirmu di Posttest.</p>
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

    <div class="manifesto-grid">
      <section class="manifesto-card">
        <div class="manifesto-label">Kata Pengantar</div>
        <p>{preface_html}</p>
      </section>
      <section class="manifesto-card ack">
        <div class="manifesto-label">Ucapan Terima Kasih</div>
        <p>{ack_html}</p>
      </section>
    </div>

    <div class="section-bar-title">
      <span>Pilih Modul / Sistem Organ</span>
      <span style="font-weight:600;font-size:0.78rem;">Klik kotak untuk masuk ke daftar submateri</span>
    </div>
    <div class="system-grid">
      {''.join(home_cards_html)}
    </div>

    <section class="oath-box">
      <div class="oath-header">
        <h2>⚕️ Sumpah Dokter — Sumpah Hipokrates</h2>
        <span class="system-count">Sumpah Klasik Kedokteran</span>
      </div>
      <ul class="oath-list">
        {oath_items_html}
      </ul>
    </section>

    <section class="req-box" aria-labelledby="req-heading">
      <h2 id="req-heading">📩 Request Materi Baru (Publik)</h2>
      <p style="margin:0;font-size:0.86rem;color:var(--muted);">Ada topik atau sistem organ yang ingin dibahas? Tulis usulanmu di sini untuk masuk antrean materi di-rumah.</p>
      <form id="material-request-form" data-endpoint="">
        <div class="req-grid">
          <input id="req-module" class="auth-input" type="text" placeholder="Sistem / Modul (cth: Pediatri, Bedah, Kardiologi)" aria-label="Sistem atau modul yang diminta" />
          <input id="req-topic" class="auth-input" type="text" placeholder="Topik / judul materi yang diminta *" aria-label="Topik materi yang diminta" required />
        </div>
        <textarea id="req-note" class="req-textarea" placeholder="Catatan tambahan (opsional: referensi buku, fokus kasus, atau poin penting)..." aria-label="Catatan tambahan request materi"></textarea>
        <div class="btn-row" style="margin-top:10px;align-items:center;">
          <button class="btn btn-sm" type="submit">Kirim Request Materi</button>
          <span id="req-status-msg" style="font-size:0.82rem;" aria-live="polite"></span>
        </div>
      </form>
      <div id="material-request-list" class="req-list"></div>
    </section>
    <section class="info-card" id="tentang-di-rumah" aria-labelledby="tentang-heading">
      <h2 id="tentang-heading">Tentang di-rumah</h2>
      <p>Setiap dokter pernah menjadi seorang pembelajar.</p>
      <p><strong>di-rumah</strong> lahir dari hal-hal yang telah kita pelajari, catat, diskusikan, dan lalui bersama selama perjalanan pendidikan kedokteran.</p>
      <p>Tempat ini bukan pengganti buku teks, jurnal ilmiah, ataupun bimbingan klinis. Ia adalah ruang tambahan untuk memahami kembali ilmu yang kita pelajari, menguji pemahaman, dan berbagi pengetahuan dengan sesama sejawat.</p>
      <p>Kami percaya bahwa ilmu kedokteran tidak berhenti ketika pendidikan selesai. Ia tumbuh melalui rasa ingin tahu, kerendahan hati untuk terus belajar, dan kemauan untuk berbagi.</p>
      <p><strong>Belajar bersama. Bertumbuh sebagai sejawat.</strong></p>
    </section>
    """

    write_raport_page(PUBLIC_DIR)
    (PUBLIC_DIR / "index.html").write_text(
        page_shell("Beranda", "<strong>Untuk Sejawat • Daftar Modul</strong>", home_body),
        encoding="utf-8",
    )

    try:
        import sys as _sys
        _sys.path.insert(0, str(Path(__file__).resolve().parent))
        from editorial_homepage import apply_editorial_homepage
        apply_editorial_homepage(PUBLIC_DIR)
    except Exception as _exc:
        print(f'Peringatan editorial_homepage: {_exc}')

    print(f"Build sukses: {len(systems_ordered)} kotak modul aktif berhasil dikompilasi ke public/index.html")



def write_raport_page(public_dir: Path):
    raport_html = """<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
  <title>Raport Belajar — di-rumah</title>
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@500;600;700;800&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/assets/style.css?v=p8-20261207e" />
</head>
<body data-page="raport">
  <header class="dr-header" role="banner">
    <div class="dr-container dr-header-inner">
      <a class="dr-brand" href="/index.html" aria-label="Beranda di-rumah" style="display:inline-flex;align-items:center;gap:6px;text-decoration:none;"><span class="dr-monogram" aria-hidden="true">d.</span>
        <span class="dr-wordmark">di-rumah<span class="dr-dot">.</span></span><span class="dr-brand-wordmark">di-rumah.</span></a>
      <nav id="dr-main-nav" class="dr-nav" aria-label="Navigasi utama">
        <a href="/">Materi</a>
        <a href="/">Tentang</a>
        <a href="/">Usulan</a>
        <a href="/">Sumpah</a>
      </nav>
      <div id="account-auth-bar" class="auth-form dr-auth-form dr-inline-auth" aria-label="Akun peserta belajar">
        <a id="auth-status-label" href="/raport.html" class="dr-account-status hidden" title="Buka halaman raport"></a>
      </div>
    </div>
  </header>
  <main class="dr-container" id="raport-main" style="padding:24px 0 48px;">
    <div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
      <div>
        <h1 id="raport-title" style="margin:0;">Raport Belajar</h1>
        <p id="raport-subtitle" style="margin:4px 0 0;color:var(--muted);">Ringkasan progres & perbandingan skor Awal vs Akhir per submateri.</p>
      </div>
      <a class="btn btn-secondary btn-sm" href="/index.html">Kembali ke Beranda</a>
    </div>
    <section id="raport-summary" style="display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:12px;margin:20px 0;"></section>
    <section style="background:var(--surface, #fff);border:1px solid var(--border, #d8ddd6);border-radius:12px;padding:16px;">
      <h2 style="margin:0 0 12px;font-size:1.05rem;">Grafik Nilai Pretest vs Posttest</h2>
      <canvas id="raport-chart-canvas" width="900" height="340" style="width:100%;max-width:100%;height:auto;display:block;"></canvas>
    </section>
    <section id="raport-table-wrap" style="margin-top:20px;"></section>
  </main>
  <script src="/assets/app.js?v=p8-20261207e"></script>
</body>
</html>"""
    (public_dir / "raport.html").write_text(raport_html, encoding="utf-8")


# === SAFE WRAPPER: CLEAN NESTED <sup> ===
_orig_md_to_html = md_to_html
def md_to_html(*args, **kwargs):
    res = _orig_md_to_html(*args, **kwargs)
    res = re.sub(r'<sup>\s*\[(\d+)\]\s*<sup>\s*\[\1\]\s*</sup>', r'<sup>[\1]</sup>', res)
    res = re.sub(r'<sup>\s*(?:<sup>\s*)+', '<sup>', res)
    res = re.sub(r'</sup>\s*(?:</sup>\s*)+', '</sup>', res)
    res = re.sub(r'<sup>\s*\[(\d+)\](?!\s*</sup>)', r'<sup>[\1]</sup>', res)
    return res





# /* DR_CUSTOM_404_GEN */
def write_custom_404(public_dir: Path):
    html_404 = """<!DOCTYPE html>
<html lang="id" data-theme="light">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <meta name="robots" content="noindex, nofollow" />
  <meta name="color-scheme" content="light" />
  <title>Halaman Tidak Ditemukan — di-rumah</title>
  <link rel="stylesheet" href="/assets/style.css?v=p8-20261207e" />
</head>
<body>
  <main style="max-width:560px;margin:12vh auto;padding:32px 24px;text-align:center;">
    <p class="dr-eyebrow">404 — TIDAK DITEMUKAN</p>
    <h1 style="font-family:var(--font-display,Georgia,serif);font-size:2.1rem;margin:10px 0 14px;">Halaman ini tidak tersedia.</h1>
    <p style="color:var(--dr-ink-muted,#505A54);margin-bottom:24px;">Tautan yang kamu buka mungkin sudah berpindah atau salah ketik. Kembali ke beranda untuk menjelajahi katalog sistem organ.</p>
    <div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap;">
      <a href="/" class="btn dr-btn dr-btn-primary">Kembali ke Beranda</a>
      <a href="/#katalog-sistem" class="btn btn-secondary dr-btn dr-btn-secondary">Lihat Katalog Materi</a>
    </div>
  </main>
</body>
</html>
"""
    (public_dir / "404.html").write_text(html_404, encoding="utf-8")

def finalize_seo_and_perf(public_dir: Path, base_url: str = "https://di-rumah.vercel.app"):
    import datetime, html as _html, re as _re
    today = datetime.date.today().isoformat()
    urls = []

    for hf in sorted(public_dir.rglob("*.html")):
        rel = hf.relative_to(public_dir).as_posix()
        txt = hf.read_text(encoding="utf-8", errors="ignore")

        if rel == "index.html":
            canon = f"{base_url}/"
            desc = "di-rumah adalah ruang belajar kedokteran terstruktur dengan rangkuman klinis berbasis sistem organ, pretest, posttest, dan pendamping Broty."
        elif rel == "raport.html":
            canon = f"{base_url}/raport"
            desc = "Raport belajar pribadi peserta di-rumah."
        elif rel.endswith("/index.html"):
            seg = rel[:-len("index.html")]
            canon = f"{base_url}/{seg}"
            sys_label = seg.strip("/").replace("-", " ")
            desc = f"Katalog submateri klinis dan latihan pretest-posttest sistem {sys_label} di-rumah."
        else:
            clean = rel[:-5] if rel.endswith(".html") else rel
            canon = f"{base_url}/{clean}"
            m_h1 = _re.search(r"<h1[^>]*>(.*?)</h1>", txt, flags=_re.S | _re.I)
            h1_clean = _re.sub(r"<[^>]+>", "", m_h1.group(1)).strip() if m_h1 else clean.split("/")[-1]
            desc = f"Materi kedokteran {h1_clean} lengkap dengan rangkuman klinis, pretest, posttest, dan pembahasan di-rumah."

        m_title = _re.search(r"<title[^>]*>(.*?)</title>", txt, flags=_re.S | _re.I)
        page_title = m_title.group(1).strip() if m_title else "di-rumah"

        inject = []
        if 'name="description"' not in txt:
            inject.append(f'  <meta name="description" content="{_html.escape(desc, quote=True)}" />')
        if 'rel="canonical"' not in txt:
            inject.append(f'  <link rel="canonical" href="{canon}" />')
        if 'property="og:title"' not in txt:
            inject.append('  <meta property="og:type" content="website" />')
            inject.append(f'  <meta property="og:title" content="{_html.escape(page_title, quote=True)}" />')
            inject.append(f'  <meta property="og:description" content="{_html.escape(desc, quote=True)}" />')
            inject.append(f'  <meta property="og:url" content="{canon}" />')
        if rel == "raport.html" and 'name="robots"' not in txt:
            inject.append('  <meta name="robots" content="noindex, nofollow" />')

        if 'id="dr-apple-dark-init"' not in txt:
            inject.append('  <meta name="color-scheme" content="light dark" />')
            inject.append('  <meta name="theme-color" content="#F4F1EA" media="(prefers-color-scheme: light)" />')
            inject.append('  <meta name="theme-color" content="#121715" media="(prefers-color-scheme: dark)" />')
            inject.append('  <script id="dr-apple-dark-init">(function(){try{var s=localStorage.getItem("dirumah_theme_v1")||localStorage.getItem("theme")||"";var d=(s==="dark"||s==="light")?(s==="dark"):(window.matchMedia&&window.matchMedia("(prefers-color-scheme: dark)").matches);var r=document.documentElement;r.setAttribute("data-theme",d?"dark":"light");r.style.colorScheme=d?"dark":"light";r.style.backgroundColor=d?"#121715":"#F4F1EA";}catch(e){}})();</script>')
        if inject and "</head>" in txt:
            txt = txt.replace("</head>", "\n".join(inject) + "\n</head>", 1)

        if rel == "index.html" and 'class="dr-broty-img"' in txt and 'fetchpriority=' not in txt:
            txt = txt.replace('class="dr-broty-img"', 'class="dr-broty-img" fetchpriority="high" decoding="async"', 1)

        hf.write_text(txt, encoding="utf-8")
        if rel not in ("raport.html", "auth.html", "404.html"):
            urls.append(canon)

    robots_txt = f"User-agent: *\nAllow: /\nDisallow: /raport\nDisallow: /raport.html\nDisallow: /auth\nDisallow: /auth.html\n\nSitemap: {base_url}/sitemap.xml\n"
    (public_dir / "robots.txt").write_text(robots_txt, encoding="utf-8")

    url_nodes = "\n".join(f"  <url><loc>{u}</loc><lastmod>{today}</lastmod></url>" for u in urls)
    sitemap_xml = (
        '<?xml version="1.0" encoding="UTF-8"?>\n'
        '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
        f"{url_nodes}\n"
        "</urlset>\n"
    )
    (public_dir / "sitemap.xml").write_text(sitemap_xml, encoding="utf-8")
    print(f"SEO & Perf finalized: {len(urls)} URL di sitemap.xml + robots.txt.")


# === SAFE WRAPPER: UNESCAPE & CLEAN CITATION <sup> ===
_orig_md_to_html_sup = md_to_html
def md_to_html(*args, **kwargs):
    res = _orig_md_to_html_sup(*args, **kwargs)
    # 1. Kembalikan tag <sup> yang ter-escape (&lt;sup&gt;...&lt;/sup&gt;) menjadi <sup> asli
    res = re.sub(
        r'&lt;sup&gt;\s*([^&lt;&gt;]{1,24}?)\s*&lt;/sup&gt;',
        r'<sup class="dr-cite">\1</sup>',
        res,
        flags=re.IGNORECASE,
    )
    # 2. Bersihkan <sup> bertumpuk/ganda jika ada
    res = re.sub(r'<sup[^>]*>\s*(?:<sup[^>]*>\s*)+', '<sup class="dr-cite">', res, flags=re.I)
    res = re.sub(r'</sup>\s*(?:</sup>\s*)+', '</sup>', res, flags=re.I)
    return res

if __name__ == "__main__":
    build()

    write_custom_404(PUBLIC_DIR)
    finalize_seo_and_perf(PUBLIC_DIR)

# Phase 8: salin dedicated auth.html ke public/auth.html
if Path("auth.html").exists():
    Path("public").mkdir(parents=True, exist_ok=True)
    Path("public/auth.html").write_text(Path("auth.html").read_text(encoding="utf-8"), encoding="utf-8")
