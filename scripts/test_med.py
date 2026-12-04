#!/usr/bin/env python3
import json
import re
import sys
from pathlib import Path

ROOT = Path("/Users/mastff/Documents/sayabacalagi/Webpage").resolve()
PUBLIC_DIR = ROOT / "public"
errors = []


def check(cond: bool, msg: str):
    if cond:
        print(f"  [PASS] {msg}")
    else:
        print(f"  [FAIL] {msg}")
        errors.append(msg)


print("=== 1. TEST HALAMAN UTAMA (KATA PENGANTAR, UCAPAN TERIMA KASIH, KOTAK MODUL, SUMPAH) ===")
index_html = (PUBLIC_DIR / "index.html").read_text(encoding="utf-8")
check("Kata Pengantar" in index_html, "Label 'Kata Pengantar' tampil di halaman utama")
check("Semoga kalian diberikan apa yang dibutuhkan untuk menjadi seorang dokter" in index_html, "Isi Kata Pengantar lengkap")
check("TIDAK PEDULI" in index_html, "Penekanan teks Kata Pengantar tampil")
check("Ucapan Terima Kasih" in index_html, "Label 'Ucapan Terima Kasih' tampil di halaman utama")
check("bukan untuk menggantikan buku paket" in index_html, "Isi Ucapan Terima Kasih lengkap")
check("Sumpah Dokter — Sumpah Hipokrates" in index_html, "Judul Sumpah Hipokrates berbahasa Indonesia tampil")
check("Aku bersumpah demi Apollo sang tabib" in index_html, "Isi Sumpah Hipokrates berbahasa Indonesia tampil")
check(index_html.count("<li>") >= 7, "Seluruh 7 butir Sumpah Hipokrates ter-render")
check("GO TO" not in index_html and "coming-soon" not in index_html, "Daftar teks GO TO & kotak kosong sudah dihapus")

module_cards = re.findall(r'<a class="system-card" href="(/[^"]+)"', index_html)
progress_tracks = re.findall(r'class="progress-track"', index_html)
check(len(module_cards) >= 9, f"Seluruh {len(module_cards)} kotak modul aktif ter-render sebagai kartu klik")
check(len(progress_tracks) == len(module_cards), f"Setiap kotak memiliki progress bar ({len(progress_tracks)} bar)")

print("\n=== 2. TEST HALAMAN SUBMATERI & BANK SOAL PRETEST/POSTTEST ===")
lesson_files = sorted(p for p in PUBLIC_DIR.rglob("*.html") if p.name not in ("index.html", "raport.html", "auth.html", "404.html"))
check(len(lesson_files) > 0, f"Ditemukan {len(lesson_files)} halaman submateri HTML")

quizzes_verified = 0
for lf in lesson_files:
    txt = lf.read_text(encoding="utf-8")
    m = re.search(r'<script id="quiz-json" type="application/json">(.*?)</script>', txt, flags=re.DOTALL)
    if not m:
        errors.append(f"Script quiz-json hilang di {lf.relative_to(PUBLIC_DIR)}")
        continue
    qdata = json.loads(m.group(1))
    if qdata:
        quizzes_verified += 1
        valid_q = all(len(q.get("options", {})) >= 4 and q.get("answer") in q.get("options", {}) for q in qdata)
        check(valid_q, f"{lf.relative_to(PUBLIC_DIR)}: {len(qdata)} soal + kunci jawaban valid")

check(quizzes_verified >= 10, f"Total {quizzes_verified} submateri memiliki paket soal Pre/Posttest aktif")

print("\n=== 3. TEST BROKEN LINKS & BROKEN IMAGES ===")
all_html = sorted(PUBLIC_DIR.rglob("*.html"))
broken_links = []
broken_imgs = []

for html_file in all_html:
    content = html_file.read_text(encoding="utf-8")
    for href in re.findall(r'href="(/[^"]*)"', content):
        href = href.split("#")[0].split("?")[0]
        if href == "/":
            target = PUBLIC_DIR / "index.html"
        elif href.endswith("/"):
            target = PUBLIC_DIR / href.strip("/") / "index.html"
        else:
            target = PUBLIC_DIR / f"{href.strip('/')}.html"
            if not target.exists():
                target = PUBLIC_DIR / href.strip("/")
        if not target.exists():
            broken_links.append(f"{html_file.relative_to(PUBLIC_DIR)} -> {href}")

    for src in re.findall(r'src="(/images/[^"]*)"', content):
        img_target = PUBLIC_DIR / src.strip("/")
        if not img_target.exists():
            broken_imgs.append(f"{html_file.relative_to(PUBLIC_DIR)} -> {src}")

check(len(broken_links) == 0, f"Zero broken internal links (ditemukan: {len(broken_links)})")
check(len(broken_imgs) == 0, f"Zero broken images (ditemukan: {len(broken_imgs)})")

print("\n=== 4. TEST ENGINE ANTI-RETAKE & BROTY JS ===")
app_js = (PUBLIC_DIR / "assets/app.js").read_text(encoding="utf-8")
check("TIDAK BISA DIULANG" in app_js, "Kunci permanen anti-retake berbahasa Indonesia aktif")
check("broty-spotlight" in app_js, "Fitur sorotan Broty untuk soal pretest salah aktif")
check("seededShuffle" in app_js, "Pengacakan urutan soal Posttest aktif")


print("\n=== 5. TEST PERBAIKAN AUDIT P0 ===")
app_js_v2 = (PUBLIC_DIR / "assets/app.js").read_text(encoding="utf-8")
check("safeJsonParse" in app_js_v2, "Guard safeJsonParse aktif di app.js")
check("fieldset" in app_js_v2 and "legend" in app_js_v2, "Aksesibilitas fieldset/legend aktif di kuis")
check("✓ Benar" in app_js_v2 and "✗ Salah" in app_js_v2, "Indikator benar/salah non-warna (teks + ikon) aktif")
check("confirm(" not in app_js_v2 and "alert(" not in app_js_v2, "Zero alert()/confirm() mentah — diganti panel review inline")
check("schemaVersion: 2" in app_js_v2, "Skema state v2 + timestamp + migrasi aktif")

adeno_html = (PUBLIC_DIR / "endokrin/adenohipofisis.html").read_text(encoding="utf-8")
check("kiasma optikum" in adeno_html.lower() and "pit-1" in adeno_html.lower(), "Adenohipofisis sekarang memiliki paket soal asli (bukan duplikat)")
check("Nama Anda, dr." not in adeno_html, "Zero placeholder 'Nama Anda, dr.' di halaman Adenohipofisis")
check('aria-live="polite"' in adeno_html, "Atribut aria-live aktif pada banner skor")
check("Disclaimer Medis:" in adeno_html, "Disclaimer medis & penulis tampil di footer artikel")


print("\n=== 7. TEST AKUN @XXX + PASSWORD & FORM REQUEST MATERI ===")
idx_v4 = (PUBLIC_DIR / "index.html").read_text(encoding="utf-8")
check((PUBLIC_DIR / "auth.html").exists() and "/auth.html" in idx_v4, "Halaman autentikasi dedikasi /auth.html & tautan masuk tersedia")
check("material-request-form" in idx_v4 and "req-topic" in idx_v4, "Form request materi publik tersedia di landing page")

if errors:
    print(f"\nGAGAL: Terdapat {len(errors)} error.")
    sys.exit(1)
else:
    print("\nSEMUA TEST LOKAL LULUS 100%!")
