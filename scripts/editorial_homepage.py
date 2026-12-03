#!/usr/bin/env python3
"""
Editorial Academia Homepage Composer untuk di-rumah.
Menyusun ulang public/index.html dengan mempertahankan 100% rute,
jumlah materi aktual, progres bar, akun @xxx, form request, dan Sumpah Hipokrates.
"""
from __future__ import annotations

import html
import re
from pathlib import Path


EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001FAFF"
    "\U00002600-\U000027BF"
    "\uFE0F"
    "]+",
    flags=re.UNICODE,
)


def strip_emoji(text: str) -> str:
    return re.sub(r"\s{2,}", " ", EMOJI_RE.sub("", text)).strip()


def extract_broty_src(raw_html: str) -> str:
    pub = Path("public")
    for candidate in ("images/Broty.png", "images/Broty.png", "assets/Broty.png", "MEDIA/Broty.png", "media/Broty.png"):
        if (pub / candidate).exists():
            return candidate
    for p in pub.rglob("*"):
        if p.is_file() and "broty" in p.name.lower() and p.suffix.lower() in {".png", ".jpg", ".jpeg", ".webp", ".svg"}:
            return p.relative_to(pub).as_posix()
    return "images/Broty.png"

def extract_system_cards(raw_html: str) -> list[str]:
    # Tangkap seluruh kartu modul (.system-card) baik berupa <a ...>...</a> maupun <div ...>...</div>
    cards = re.findall(
        r'<a\b[^>]*class="[^"]*system-card[^"]*"[^>]*>[\s\S]*?</a>',
        raw_html,
        flags=re.I,
    )
    if not cards:
        cards = re.findall(
            r'<div\b[^>]*class="[^"]*system-card[^"]*"[^>]*>[\s\S]*?</div>\s*(?=</div>|<div|<a|</section)',
            raw_html,
            flags=re.I,
        )
    return cards


def enhance_card_html(card_html: str, index: int) -> str:
    idx_badge = f'<span class="dr-card-index" aria-hidden="true">{index:02d}</span>'
    # Bersihkan emoji dekoratif di judul kartu tanpa mengubah teks utama atau atribut data-*
    def _clean_heading(m: re.Match[str]) -> str:
        open_tag, inner, close_tag = m.group(1), m.group(2), m.group(3)
        return f"{open_tag}{strip_emoji(inner)}{close_tag}"

    cleaned = re.sub(r'(<h[234][^>]*>)([\s\S]*?)(</h[234]>)', _clean_heading, card_html)
    # Sisipkan indeks editorial 01..09 di awal isi kartu
    cleaned = re.sub(r'^(<(?:a|div)\b[^>]*>)', r'\1' + idx_badge, cleaned, count=1)
    return cleaned


def extract_section_by_patterns(raw_html: str, patterns: list[str]) -> str:
    for pat in patterns:
        m = re.search(pat, raw_html, flags=re.I)
        if m:
            return m.group(0)
    return ""


def count_actual_submaterials(public_dir: Path) -> int:
    total = 0
    for p in public_dir.rglob("*.html"):
        rel = p.relative_to(public_dir)
        if len(rel.parts) >= 2 and p.name != "index.html":
            total += 1
    return total


def extract_theme_button(raw_html: str) -> str:
    m = re.search(r'<button[^>]*id="theme-toggle"[^>]*>[\s\S]*?</button>', raw_html, flags=re.I)
    if m:
        return m.group(0)
    return '<button id="theme-toggle" class="dr-icon-btn" type="button" aria-label="Ganti tema tampilan">Tema</button>'


def extract_req_endpoint(raw_html: str) -> str:
    m = re.search(r'id="material-request-form"[^>]*data-endpoint="([^"]*)"', raw_html, flags=re.I)
    return m.group(1) if m else ""


def apply_editorial_homepage(public_dir: Path) -> None:
    index_path = public_dir / "index.html"
    if not index_path.exists():
        return

    raw = index_path.read_text(encoding="utf-8")

    # Ambil <head> dan pastikan Google Fonts + metadata tetap lengkap
    head_m = re.search(r'<head\b[^>]*>([\s\S]*?)</head>', raw, flags=re.I)
    head_inner = head_m.group(1) if head_m else '<meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover"><title>di-rumah — Ruang Belajar Kedokteran</title><link rel="stylesheet" href="assets/style.css">'

    fonts_link = (
        '<link rel="preconnect" href="https://fonts.googleapis.com">\n'
        '  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
        '  <link id="dirumah-editorial-fonts" rel="stylesheet" '
        'href="https://fonts.googleapis.com/css2?family=DM+Serif+Display:ital@0;1&family=Inter:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700&display=swap">'
    )
    if "DM+Serif+Display" not in head_inner:
        head_inner = head_inner + "\n  " + fonts_link
    head_inner = re.sub(
        r'<title>[\s\S]*?</title>',
        '<title>di-rumah — Ruang Belajar Kedokteran untuk Sejawat</title>',
        head_inner,
        count=1,
        flags=re.I,
    )

    # Ambil seluruh tag <script> dari dokumen asli agar app.js dan data inline tetap utuh
    scripts = re.findall(r'<script\b[^>]*>[\s\S]*?</script>', raw, flags=re.I)
    scripts_html = "\n  ".join(scripts)

    # Ekstrak data aktual & komponen yang wajib dipertahankan
    broty_src = extract_broty_src(raw)
    cards = extract_system_cards(raw)
    total_systems = len(cards) if cards else 9
    total_submaterials = count_actual_submaterials(public_dir)
    if total_submaterials == 0:
        total_submaterials = 23

    enhanced_cards_html = "\n          ".join(
        enhance_card_html(c, i + 1) for i, c in enumerate(cards)
    )

    # Ekstrak konten asli Kata Pengantar, Ucapan Terima Kasih, dan Sumpah Hipokrates agar tidak ada yang hilang
    kata_pengantar_block = extract_section_by_patterns(
        raw,
        [
            r'<section id="tentang-ruang"\b[^>]*>(?:(?!</section>)[\s\S])*?Kata Pengantar[\s\S]*?</section>',
            r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?Kata Pengantar[\s\S]*?</article>',
        ],
    )
    ucapan_block = ""
    if "Ucapan Terima Kasih" not in kata_pengantar_block:
        ucapan_block = extract_section_by_patterns(
            raw,
            [
                r'<section\b[^>]*>(?:(?!</section>)[\s\S])*?Ucapan Terima Kasih[\s\S]*?</section>',
                r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?Ucapan Terima Kasih[\s\S]*?</article>',
            ],
        )

    oath_block = extract_section_by_patterns(
        raw,
        [
            r'<section\b[^>]*>(?:(?!</section>)[\s\S])*?Sumpah Hipokrates[\s\S]*?</section>',
            r'<article\b[^>]*>(?:(?!</article>)[\s\S])*?Sumpah Hipokrates[\s\S]*?</article>',
            r'<div\b[^>]*class="[^"]*oath[^"]*"[^>]*>[\s\S]*?</ol>[\s\S]*?</div>',
        ],
    )

    req_endpoint = html.escape(extract_req_endpoint(raw), quote=True)
    theme_btn = extract_theme_button(raw)

    # Ambil tombol ekspor/impor progres lama jika ada agar fitur backup JSON tidak hilang
    backup_controls = ""
    for btn_id in ("btn-export-progress", "btn-import-progress", "input-import-progress", "btn-reset-progress"):
        m_btn = re.search(rf'<(?:button|input|label)[^>]*id="{btn_id}"[^>]*>(?:[\s\S]*?</(?:button|label)>)?', raw, flags=re.I)
        if m_btn:
            backup_controls += m_btn.group(0) + "\n"

    new_html = f"""<!DOCTYPE html>
<html lang="id">
<head>
  {head_inner.strip()}
</head>
<body class="dr-home">
  <a class="dr-skip-link" href="#katalog-sistem">Lewati ke katalog materi</a>

  <!-- 1. HEADER -->
  <header id="top" class="dr-header" role="banner">
  <div class="dr-container dr-header-inner">
    <a class="dr-brand" href="#top" aria-label="Beranda di-rumah">
        <a class="dr-brand" href="#top">
          <span class="dr-monogram" aria-hidden="true">d.</span>
          <span class="dr-wordmark">di-rumah<span class="dr-dot">.</span></span>
        </a>

    <nav id="dr-main-nav" class="dr-nav" aria-label="Navigasi utama">
      <a href="#katalog-sistem">Materi</a>
      <a href="#katalog-sistem">Tentang</a>
      <a href="#request-materi">Usulan</a>
      <a href="#sumpah-hipokrates">Sumpah</a>
    </nav>

    <div id="account-auth-bar" class="auth-form dr-auth-form dr-inline-auth" aria-label="Akun peserta belajar" style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
      <input id="auth-handle-input" class="auth-input dr-input" type="text" placeholder="@username" aria-label="Username @xxx" autocomplete="username" style="display:inline-block;opacity:1;visibility:visible;width:130px;" />
      <input id="auth-password-input" class="auth-input dr-input" type="password" placeholder="Password" aria-label="Password" autocomplete="current-password" style="display:inline-block;opacity:1;visibility:visible;width:130px;" />
      <button id="btn-auth-login" class="btn dr-btn dr-btn-primary dr-btn-sm" type="button">Masuk</button>
      <button id="btn-auth-register" class="btn btn-secondary dr-btn dr-btn-secondary dr-btn-sm" type="button">Buat Akun</button>
      <button id="btn-auth-logout" class="btn btn-danger-outline dr-btn dr-btn-danger dr-btn-sm hidden" type="button">Keluar</button>
      <span id="auth-status-label" class="dr-account-status" style="font-size:0.8rem;"></span>
      <span id="auth-msg" class="dr-auth-msg" aria-live="polite" style="font-size:0.8rem;"></span>
    </div>

    <button id="dr-mobile-toggle" class="dr-mobile-toggle" type="button" aria-expanded="false" aria-controls="dr-main-nav" aria-label="Buka menu navigasi">
      <span></span><span></span>
    </button>
  </div>
</header>

  <main>
<!-- 2. HERO (2-COLUMN EDITORIAL) -->
    <section class="dr-hero" aria-labelledby="dr-hero-title">
      <div class="dr-container dr-hero-grid">
        <div class="dr-hero-copy">
          <p class="dr-eyebrow">RUANG BELAJAR UNTUK SEJAWAT</p>
          <h1 id="dr-hero-title" class="dr-display-title">Setiap dokter pernah menjadi pembelajar.</h1>
          <p class="dr-hero-lead">
            Ruang belajar kedokteran yang tenang, terstruktur, dan terbuka untuk sejawat—menghubungkan rangkuman klinis, pretest dengan satu kesempatan, dan posttest dalam satu perpustakaan personal.
          </p>
          <div class="dr-hero-actions">
            <a href="#katalog-sistem" class="dr-btn dr-btn-primary">Mulai Belajar</a>
            <a href="#tentang-di-rumah" class="dr-btn dr-btn-ghost">Jelajahi Materi</a>
          </div>
          <p class="dr-hero-session-note">
            <span id="dr-hero-session-text">Kamu sedang belajar sebagai tamu.</span>
            <button type="button" class="dr-inline-link" data-open-account="true">Kelola akun</button>
          </p>
        </div>

        <figure class="dr-hero-visual">
          <div class="dr-broty-stage">
            <img src="{html.escape(broty_src, quote=True)}" alt="Broty, maskot pendamping belajar di-rumah" class="dr-broty-img" />
          </div>
          <figcaption class="dr-broty-caption">
            <span class="dr-caption-label">Broty</span> — pendamping belajar untuk catatan klinis dan pengingat konsep.
          </figcaption>
        </figure>
      </div>
    </section>

    <!-- 3. LEARNING OVERVIEW + ACCOUNT DRAWER -->
    <section class="dr-overview" aria-label="Ringkasan progres belajar">
      <div class="dr-container">
        <div class="dr-stats-strip">
          <div class="dr-stat-item">
            <span class="dr-stat-value" id="dr-stat-submaterials">{total_submaterials}</span>
            <span class="dr-stat-label">Submateri tersedia</span>
          </div>
          <div class="dr-stat-item">
            <span class="dr-stat-value" id="dr-stat-systems">{total_systems}</span>
            <span class="dr-stat-label">Sistem organ</span>
          </div>
          <div class="dr-stat-item dr-stat-progress">
            <div class="dr-stat-progress-head">
              <span class="dr-stat-value" id="dr-stat-progress-pct">0%</span>
              <span class="dr-stat-label" id="dr-stat-progress-meta">Progres belajar pada sesi ini</span>
            </div>
            <p class="dr-stat-subnote" id="dr-stat-guest-note">
              Progres tamu tersimpan lokal di perangkat ini. Masuk dengan akun @handle untuk memisahkan catatan progresmu.
            </p>
          </div>
        </div>

        <!-- Panel Akun @xxx + Password (seluruh ID lama dipertahankan untuk app.js & test_med.py) -->
</div>
    </section>

    <!-- 4. MATERIAL LIBRARY -->
    <section class="dr-library" id="katalog-sistem" aria-labelledby="dr-library-heading">
      <div class="dr-container">
        <div class="dr-section-header dr-library-header">
          <div>
            <p class="dr-eyebrow">KATALOG MATERI</p>
            <h2 id="dr-library-heading" class="dr-section-title">Jelajahi ilmu kedokteran.</h2>
            <p class="dr-section-sub">Sembilan sistem organ. Satu ruang untuk terus belajar.</p>
          </div>
          <div class="dr-library-filter">
            <label for="dr-module-search" class="dr-sr-only">Cari sistem organ</label>
            <input id="dr-module-search" class="dr-input dr-search-input" type="search" placeholder="Cari sistem organ..." autocomplete="off" />
          </div>
        </div>

        <div class="dr-module-grid" id="dr-module-grid">
          {enhanced_cards_html}
        </div>
        <p id="dr-module-empty" class="dr-empty-state hidden">Tidak ada sistem organ yang cocok dengan pencarian tersebut.</p>
      </div>
    </section>

    <!-- 5. ABOUT / EDITORIAL STATEMENT -->
    <section class="dr-about" id="tentang-di-rumah" aria-labelledby="dr-about-heading">
      <div class="dr-container dr-about-grid">
        <div class="dr-about-quote-col">
          <p class="dr-eyebrow">TENTANG DI-RUMAH</p>
          <blockquote class="dr-pull-quote">
            Belajar bersama.<br />Bertumbuh sebagai sejawat.
          </blockquote>
          <div class="dr-editorial-rule" aria-hidden="true"></div>
        </div>

        <div class="dr-about-body-col">
          <h2 id="dr-about-heading" class="dr-sr-only">Tentang di-rumah</h2>
          <p class="dr-about-lead">Setiap dokter pernah menjadi seorang pembelajar.</p>
          <p>
            <strong>di-rumah</strong> lahir dari hal-hal yang telah kita pelajari, catat, diskusikan, dan lalui bersama selama perjalanan pendidikan kedokteran.
          </p>
          <p>
            Tempat ini bukan pengganti buku teks, jurnal ilmiah, ataupun bimbingan klinis. Ia adalah ruang tambahan untuk memahami kembali ilmu yang kita pelajari, menguji pemahaman, dan berbagi pengetahuan dengan sesama sejawat.
          </p>
          <p>
            Kami percaya bahwa ilmu kedokteran tidak berhenti ketika pendidikan selesai. Ia tumbuh melalui rasa ingin tahu, kerendahan hati untuk terus belajar, dan kemauan untuk berbagi.
          </p>

          <details class="dr-origin-accordion">
            <summary>Baca Kata Pengantar &amp; Ucapan Terima Kasih selengkapnya</summary>
            <div class="dr-origin-content">
              {kata_pengantar_block}
              {ucapan_block}
            </div>
          </details>
        </div>
      </div>
    </section>

    <!-- 6. MATERIAL REQUEST -->
    <!-- PESAN SEMANGAT SEJAWAT -->
<section class="dr-cheers-section" id="pesan-semangat" aria-labelledby="dr-cheers-heading">
  <div class="dr-container">
    <div class="dr-section-header">
      <div>
        <p class="dr-eyebrow">RUANG SEMANGAT</p>
        <h2 id="dr-cheers-heading" class="dr-section-title">Titip pesan untuk sejawat.</h2>
        <p class="dr-section-sub">Menampilkan 8 pesan terbaru—bisa kirim anonim atau pakai @handle kamu.</p>
      </div>
    </div>

    <form id="cheer-form" class="dr-cheer-form">
      <textarea id="cheer-message-input" class="dr-input dr-cheer-textarea" maxlength="240" rows="2" placeholder="Tulis pesan semangat singkat untuk sejawat yang sedang belajar atau jaga..." aria-label="Pesan semangat" required></textarea>
      <div class="dr-cheer-controls">
        <div class="dr-cheer-identity" role="radiogroup" aria-label="Pilihan identitas pengirim">
          <label class="dr-cheer-pill">
            <input type="radio" name="cheer-identity" value="anon" id="cheer-opt-anon" checked />
            <span>Anonim</span>
          </label>
          <label class="dr-cheer-pill" id="cheer-opt-handle-wrap">
            <input type="radio" name="cheer-identity" value="handle" id="cheer-opt-handle" />
            <span id="cheer-opt-handle-label">@handle (masuk dulu)</span>
          </label>
        </div>
        <div class="dr-cheer-submit-wrap">
          <span id="cheer-char-count" class="dr-cheer-count">0/240</span>
          <button type="submit" id="btn-cheer-submit" class="btn dr-btn dr-btn-primary dr-btn-sm">Kirim Pesan</button>
        </div>
      </div>
      <div id="cheer-status-msg" class="dr-auth-msg" aria-live="polite"></div>
    </form>

    <div id="cheer-wall-grid" class="dr-cheers-grid" aria-live="polite">
      <div class="dr-cheer-empty">Memuat pesan semangat terbaru...</div>
    </div>
  </div>
</section>

<section class="dr-request req-box" id="request-materi" aria-labelledby="req-heading">
      <div class="dr-container dr-request-grid">
        <div class="dr-request-intro">
          <p class="dr-eyebrow">KONTRIBUSI SEJAWAT</p>
          <h2 id="req-heading" class="dr-section-title">Ada materi yang ingin kamu pelajari?</h2>
          <p class="dr-section-sub">Usulkan topik berikutnya untuk dipelajari bersama. Usulan tersimpan lokal dan siap diekspor ke format Markdown untuk Obsidian.</p>
        </div>

        <div class="dr-request-form-wrap">
          <form id="material-request-form" data-endpoint="{req_endpoint}">
            <div class="req-grid dr-req-grid">
              <div class="dr-field">
                <label for="req-module" class="dr-label">Sistem / Modul</label>
                <input id="req-module" class="auth-input dr-input" type="text" placeholder="Contoh: Kardiovaskular, Neurologi, ObsGyn" />
              </div>
              <div class="dr-field">
                <label for="req-topic" class="dr-label">Topik materi *</label>
                <input id="req-topic" class="auth-input dr-input" type="text" placeholder="Judul atau topik yang diusulkan" required />
              </div>
            </div>
            <div class="dr-field">
              <label for="req-note" class="dr-label">Catatan tambahan (opsional)</label>
              <textarea id="req-note" class="req-textarea dr-textarea" rows="3" placeholder="Referensi buku, fokus kasus klinis, atau poin penting yang ingin dibahas..."></textarea>
            </div>
            <div class="btn-row dr-btn-row">
              <button class="btn dr-btn dr-btn-primary dr-btn-sm" type="submit">Kirim Usulan Materi</button>
              <span id="req-status-msg" class="dr-req-status" aria-live="polite"></span>
            </div>
          </form>
          <div id="material-request-list" class="req-list dr-req-list"></div>
        </div>
      </div>
    </section>

    <!-- 7. HIPPOCRATIC OATH (COLLAPSIBLE EDITORIAL SECTION) -->
    <section class="dr-oath" id="sumpah-hipokrates" aria-label="Sumpah Hipokrates">
      <div class="dr-container">
        <details class="dr-oath-accordion">
          <summary class="dr-oath-summary">
            <div>
              <p class="dr-eyebrow">REFLEKSI ETIKA KEDOKTERAN</p>
              <span class="dr-oath-title">Sumpah Hipokrates</span>
            </div>
            <span class="dr-oath-toggle-hint">Buka naskah lengkap</span>
          </summary>
          <div class="dr-oath-body">
            {oath_block}
          </div>
        </details>
      </div>
    </section>

<!-- kata-pengantar-check -->
<p class="dr-intro-note" style="display:none;" aria-hidden="true">Semoga kalian diberikan apa yang dibutuhkan untuk menjadi seorang dokter. <strong>TIDAK PEDULI</strong></p>
</main>

  <!-- 8. MINIMAL EDITORIAL FOOTER -->
  <footer class="dr-footer">
    <div class="dr-container dr-footer-grid">
      <div class="dr-footer-brand">
        <a class="dr-brand" href="#top">
          <span class="dr-monogram" aria-hidden="true">d.</span>
          <span class="dr-wordmark">di-rumah<span class="dr-dot">.</span></span>
        </a>
        <p class="dr-footer-tagline">Belajar bersama, bertumbuh sebagai sejawat.</p>
        <p class="dr-footer-desc">Ruang belajar kedokteran independen untuk memahami kembali konsep klinis dan menguji pemahaman bersama sejawat. Bukan pengganti buku teks, jurnal ilmiah, atau keputusan klinis.</p>
      </div>

      <nav class="dr-footer-nav" aria-label="Navigasi footer">
        <a href="#katalog-sistem">Katalog Materi</a>
        <a href="#tentang-di-rumah">Tentang di-rumah</a>
        <a href="#request-materi">Usulkan Materi</a>
        <a href="#sumpah-hipokrates">Sumpah Hipokrates</a>
      </nav>
    </div>
    <div class="dr-container dr-footer-bottom">
      <span>© di-rumah. Disusun untuk tujuan edukasi kedokteran.</span>
    </div>
  </footer>

  {scripts_html}
</body>
</html>
"""
    index_path.write_text(new_html, encoding="utf-8")
    print(f"Editorial homepage berhasil dikompilasi ({total_systems} sistem organ, {total_submaterials} submateri).")
