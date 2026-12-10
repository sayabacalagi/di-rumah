---
title: Audit, Sinkronisasi Konten & Verifikasi Akhir Repositori
stage: Panduan & Workflow
---

# Ringkasan Visual: Audit & Verifikasi Akhir Repositori

## Alur Audit & Sinkronisasi Repositori (`~/Dev/di-rumah`)
* **Langkah 1 — Inventaris Folder & File Markdown:** Pastikan setiap modul berada di direktori sistem/kategori yang sesuai dengan metadata (`title`, `stage`) yang rapi dan konsisten.
* **Langkah 2 — Konsistensi Struktur Visual:** Periksa keberadaan alur bernomor/berpoin, tabel pembandingan/ringkasan, serta catatan **Broty** pada setiap draf ringkasan.
* **Langkah 3 — Build Konten & Kompilasi TypeScript:** Jalankan `npm run build:content` dan `npx tsc --noEmit` di `~/Dev/di-rumah/web` untuk memastikan seluruh konten terindeks dan tidak ada galat tipe.
* **Langkah 4 — Pengecekan Rute, Tautan & Status Git:** Pastikan tidak ada tautan/aset rusak, progres atau data pengguna tidak tertimpa, dan perubahan siap ditinjau sebelum *commit* atau *push*.

## Ringkasan Titik Pemeriksaan Repositori
| Area Pemeriksaan | Fokus Utama | Indikator Lolos |
| :--- | :--- | :--- |
| **Struktur & Metadata `.md`** | Lokasi folder, judul & `stage` tiap berkas | Semua draf tersimpan rapi dan terbaca sistem konten |
| **Keterbacaan & Gaya Visual** | Poin ringkas, tabel & catatan **Broty** | Mudah dipindai tanpa paragraf menumpuk |
| **Build & Tipe (`web/`)** | `npm run build:content` & `npx tsc --noEmit` | Build sukses dan kompilasi TypeScript tanpa *error* |

> **Catatan Broty:** Selalu jalankan `npm run build:content` dan `npx tsc --noEmit` setelah menambah atau mengubah draf `.md`—ini cara paling cepat menangkap kesalahan format atau tipe sebelum melangkah lebih jauh.
