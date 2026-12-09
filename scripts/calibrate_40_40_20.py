#!/usr/bin/env python3
"""
Kalibrasi tingkat kesulitan soal kuis ke target distribusi 40% Mudah / 40% Sedang / 20% Sulit
dan menyisipkan prefix [Mudah], [Sedang], atau [Sulit] di awal stem soal.
"""
from __future__ import annotations

import argparse
import math
import re
from pathlib import Path

SKIP_DIRS = {
    ".git", ".obsidian", ".backup_images_orig", ".notebook_bundle",
    "scripts", "assets", "public", "node_modules", "__pycache__",
    "MEDIA", "web", "supabase",
}

TAG_PREFIX_RE = re.compile(r"^\s*\[(?:Mudah|Sedang|Sulit)\]\s*", re.IGNORECASE)
Q_LINE_RE = re.compile(r"^(\s*\d+\.\s+)(.+)$")


def score_difficulty(text: str) -> int:
    """Skor heuristik kompleksitas soal: makin tinggi makin Sulit."""
    t = text.lower()
    score = 0
    if any(k in t for k in [
        "kasus", "pasien", "usia ", "tahun", "datang dengan", "keluhan utama",
        "tata laksana", "tatalaksana", "diagnosis banding", "komplikasi",
        "prioritas", "langkah pertama", "interpretasi", "analisa gas darah",
        "ekg", "pemeriksaan penunjang"
    ]):
        score += 3
    if any(k in t for k in [
        "mekanisme", "patofisiologi", "patogenesis", "akibat", "menyebabkan",
        "meningkatkan", "menurunkan", "gangguan", "perbedaan", "hubungan",
        "hormon", "reseptor", "enzim", "jalur"
    ]):
        score += 1
    if len(text) > 180:
        score += 1
    return score


def target_counts(n: int) -> dict[str, int]:
    """Hitung jumlah target [Mudah, Sedang, Sulit] dengan rasio 40/40/20."""
    if n <= 0:
        return {"Mudah": 0, "Sedang": 0, "Sulit": 0}
    easy = round(n * 0.40)
    medium = round(n * 0.40)
    hard = n - easy - medium
    if hard < 0:
        medium = max(0, medium + hard)
        hard = n - easy - medium
    # Jika jumlah soal >= 5 dan hard == 0, ambil 1 dari medium/easy agar ada porsi Sulit
    if n >= 5 and hard == 0:
        if medium >= 2:
            medium -= 1
            hard += 1
        elif easy >= 2:
            easy -= 1
            hard += 1
    return {"Mudah": easy, "Sedang": medium, "Sulit": hard}


def find_quiz_markdown_files(root: Path) -> list[Path]:
    matches: list[Path] = []
    for p in sorted(root.rglob("*.md")):
        if any(part in SKIP_DIRS or part.startswith(".") for part in p.parts):
            continue
        name = p.name.lower()
        if any(k in name for k in ["pre-postest", "pretest", "posttest", "kuis", "quiz", "soal"]):
            txt = p.read_text(encoding="utf-8", errors="ignore")
            if re.search(r"(?m)^\s*\d+\.\s+", txt) and re.search(r"(?m)^\s*[A-Ea-e]\.\s+", txt):
                matches.append(p)
    return matches


def calibrate_file(path: Path, apply: bool) -> tuple[bool, int, dict[str, int]]:
    raw = path.read_text(encoding="utf-8")
    lines = raw.replace("\r\n", "\n").split("\n")

    # Pisahkan bagian soal sebelum "Kunci Jawaban" jika ada
    split_idx = len(lines)
    for idx, line in enumerate(lines):
        if re.search(r"kunci\s+jawaban", line, re.IGNORECASE):
            split_idx = idx
            break

    q_indices: list[int] = []
    q_texts: list[str] = []
    in_question_zone = False

    for i in range(split_idx):
        m = Q_LINE_RE.match(lines[i])
        if m:
            stem_clean = TAG_PREFIX_RE.sub("", m.group(2)).strip()
            q_indices.append(i)
            q_texts.append(stem_clean)
            in_question_zone = True

    if not q_indices:
        return False, 0, {"Mudah": 0, "Sedang": 0, "Sulit": 0}

    n = len(q_indices)
    targets = target_counts(n)

    # Urutkan indeks soal berdasarkan kompleksitas (paling sederhana -> paling kompleks)
    ranked = sorted(range(n), key=lambda k: (score_difficulty(q_texts[k]), len(q_texts[k]), k))
    assigned_label: dict[int, str] = {}

    for pos, k in enumerate(ranked):
        if pos < targets["Mudah"]:
            assigned_label[k] = "Mudah"
        elif pos < targets["Mudah"] + targets["Sedang"]:
            assigned_label[k] = "Sedang"
        else:
            assigned_label[k] = "Sulit"

    changed = False
    actual = {"Mudah": 0, "Sedang": 0, "Sulit": 0}

    for k, line_idx in enumerate(q_indices):
        lbl = assigned_label[k]
        actual[lbl] += 1
        m = Q_LINE_RE.match(lines[line_idx])
        assert m is not None
        prefix, body = m.group(1), m.group(2)
        new_body = f"[{lbl}] {TAG_PREFIX_RE.sub('', body).strip()}"
        new_line = f"{prefix}{new_body}"
        if new_line != lines[line_idx]:
            lines[line_idx] = new_line
            changed = True

    if changed and apply:
        path.write_text("\n".join(lines), encoding="utf-8")

    return changed, n, actual


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--apply", action="store_true")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    files = find_quiz_markdown_files(root)
    total_q = 0
    changed_files = 0
    totals = {"Mudah": 0, "Sedang": 0, "Sulit": 0}

    for f in files:
        ch, n_q, act = calibrate_file(f, apply=args.apply)
        if ch:
            changed_files += 1
        total_q += n_q
        for k in totals:
            totals[k] += act[k]

    mode = "APPLIED" if args.apply else "DRY-RUN"
    pct = {
        k: (f"{(v / total_q * 100):.1f}%" if total_q else "0.0%")
        for k, v in totals.items()
    }
    print(f"[{mode}] File soal ditemukan: {len(files)} | Diubah: {changed_files} | Total soal: {total_q}")
    print(f"Distribusi: Mudah={totals['Mudah']} ({pct['Mudah']}), Sedang={totals['Sedang']} ({pct['Sedang']}), Sulit={totals['Sulit']} ({pct['Sulit']})")


if __name__ == "__main__":
    main()
