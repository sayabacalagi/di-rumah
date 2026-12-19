---
title: "Audit, Sinkronisasi Konten & Verifikasi Akhir Repositori"
authors: "Tim di-rumah"
updated: "2026-12"
---

# Audit, Sinkronisasi Konten & Verifikasi Akhir Repositori

Dokumen panduan operasional untuk menjaga integritas konten Markdown, aset gambar, indeks konten web (`web/src/generated/content-index.json`), serta alur *build* dan *deploy* repositori **`di-rumah`**.

---

## Lapisan 1: Alur Kerja Konten & Aset

* **Sumber Konten:** Berkas `.md` per sistem di root repositori (kecuali `web/`, `node_modules/`, `.git/`, `.obsidian/`), dibaca oleh `web/scripts/obsidian-builder.ts` saat menjalankan `npm run build:content`.
* **Aset Gambar:** Gambar yang dirujuk materi berada di `web/public/images/` dan `web/public/images/notion/`; hindari spasi/karakter khusus berlebih atau nama generik yang bertabrakan.
* **Struktur Materi:** Gunakan *frontmatter* YAML ringkas (`title`, `authors`, `updated`), ringkasan & uraian **Lapisan 1** (ilmu dasar, patofisiologi, keterampilan klinis) dan **Lapisan 2** (diagnosis, *red flags*, tatalaksana, pedoman), serta catatan `> [!tip] Kata Seya`.

---

## Lapisan 2: Checklist Verifikasi & *Deploy*

* **Sebelum *Deploy*:**
  1. Jalankan `npm run build:content` di `web/` dan pastikan tidak ada error *parser*.
  2. Jalankan `npx tsc --noEmit` dan `npm run build` di `web/` untuk memastikan *typecheck* dan *production build* lulus.
  3. Periksa *working tree* Git (`git status -s`), lalu lakukan `git add -A`, `git commit`, `git push origin HEAD`, dan `npm run cf:deploy` dari `web/`.
* **Tanda Bahaya (*Red Flags*) Rilis:** Tautan gambar rusak (`404`), *frontmatter* rusak yang mengacaukan judul/slug, atau *type/build error* di `web/`.
