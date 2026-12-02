#!/usr/bin/env bash
set -euo pipefail
cd /Users/mastff/Documents/sayabacalagi/Webpage
python3 scripts/build_med.py
git add .
if git diff --cached --quiet; then
  echo "Tidak ada perubahan baru untuk di-push."
  exit 0
fi
git commit -m "update materi & soal ($(date '+%Y-%m-%d %H:%M'))"
git push origin main
echo "Berhasil push ke GitHub! Vercel akan otomatis live dalam ~20 detik."
