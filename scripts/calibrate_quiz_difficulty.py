#!/usr/bin/env python3
"""
Kalibrasi komposisi & penanda tingkat kesulitan soal Pre/Posttest di bank soal Markdown.
Secara default berjalan dalam mode DRY-RUN; gunakan --apply untuk menulis perubahan.
"""
from __future__ import annotations

import argparse
import re
from pathlib import Path

ORGAN_DIRS = [
    "Endokrin",
    "Gastrointestinal",
    "Hematoimmuno",
    "Intergumen",
    "Kardiovaskular",
    "Nefro",
    "Neuro",
    "ObsGyn",
    "Pulmo",
]

QUESTION_BLOCK_RE = re.compile(
    r"(?ms)^(\d+)\.\s+(.+?)(?=^\d+\.\s+|\Z)"
)


def classify_difficulty(stem_and_body: str) -> str:
    lower = stem_and_body.lower()
    if any(k in lower for k in ["kasus", "pasien", "usia ", "tahun", "datang dengan", "tata laksana", "diagnosis banding"]):
        return "Sulit"
    if any(k in lower for k in ["mekanisme", "patofisiologi", "akibat", "meningkatkan", "menurunkan", "gangguan"]):
        return "Sedang"
    return "Mudah"


def find_quiz_files(root: Path) -> list[Path]:
    files: list[Path] = []
    for organ in ORGAN_DIRS:
        d = root / organ
        if not d.is_dir():
            continue
        for p in sorted(d.rglob("*.md")):
            if "pre-postest" in p.name.lower() or "pretest" in p.name.lower():
                files.append(p)
    return files


def main() -> None:
    parser = argparse.ArgumentParser(description="Kalibrasi tingkat kesulitan soal kuis.")
    parser.add_argument("--apply", action="store_true", help="Terapkan perubahan ke file .md")
    args = parser.parse_args()

    root = Path(__file__).resolve().parent.parent
    files = find_quiz_files(root)

    total_questions = 0
    counts = {"Mudah": 0, "Sedang": 0, "Sulit": 0}
    updated_files = 0

    for path in files:
        text = path.read_text(encoding="utf-8")
        blocks = list(QUESTION_BLOCK_RE.finditer(text))
        if not blocks:
            continue

        new_text = text
        file_changed = False

        for m in reversed(blocks):
            q_body = m.group(2)
            total_questions += 1
            if re.search(r"\[(Mudah|Sedang|Sulit)\]", q_body):
                for lbl in ("Mudah", "Sedang", "Sulit"):
                    if f"[{lbl}]" in q_body:
                        counts[lbl] += 1
                        break
                continue

            diff = classify_difficulty(q_body)
            counts[diff] += 1
            tagged_body = f"[{diff}] {q_body.lstrip()}"
            start, end = m.span(2)
            new_text = new_text[:start] + tagged_body + new_text[end:]
            file_changed = True

        if file_changed:
            updated_files += 1
            if args.apply:
                path.write_text(new_text, encoding="utf-8")

    mode_label = "APPLIED" if args.apply else "DRY-RUN"
    print(f"[{mode_label}] File kuis dipindai: {len(files)} | Diperbarui: {updated_files}")
    print(f"Total butir soal: {total_questions} -> {counts}")


if __name__ == "__main__":
    main()
