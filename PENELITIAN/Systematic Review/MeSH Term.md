---
title: MeSH Term
authors:
  - Anonim
section_editors:
  - National Library of Medicine (NLM) — MeSH & Panduan Systematic Searching EBM
quiz: MeSH Term Pre-postest
topic_last_updated: 2026-12-24
tags:
  - ebm
  - ebcr
  - systematic-searching
  - pubmed
  - mesh
---

> [!tldr] Ringkasan 30 Detik
> - **MeSH (*Medical Subject Headings*)** adalah kosakata terkendali (*controlled vocabulary*) milik NLM/PubMed yang mengelompokkan artikel berdasarkan konsep medis, bukan sekadar kecocokan kata literal.
> - Strategi pencarian sistematis yang kuat selalu menggabungkan **MeSH terms** (termasuk struktur hierarki/*explode*) dengan **free-text / Title-Abstract (`[tiab]`)** agar artikel terbaru yang belum terindeks MeSH tetap tertangkap.
> - Gunakan operator Boolean secara disiplin: **`OR`** untuk menggabungkan sinonim di dalam satu komponen PICO, lalu **`AND`** untuk menghubungkan antar-komponen PICO.

## Chapter 1: Konsep Dasar & Perbandingan MeSH vs *Keywords*

*Tesaurus kosakata terkendali milik National Library of Medicine yang menjadi tulang punggung pengindeksan dan penelusuran presisi artikel ilmiah di PubMed[^1].*

**MeSH (*Medical Subject Headings*)** adalah tesaurus kosakata terkendali (*controlled vocabulary thesaurus*) dari ***National Library of Medicine* (NLM)** yang digunakan untuk mengindeks artikel-artikel di **PubMed**[^1].

* **Laman Resmi MeSH:** https://www.ncbi.nlm.nih.gov/mesh/

![[6.8.png]]

### Perbandingan MeSH vs *Keywords*

| Aspek | MeSH | *Keywords* |
| :--- | :--- | :--- |
| **Jenis istilah** | Kata-kata *"controlled vocabulary"* yang telah ditentukan sebelumnya (*pre-defined*) | Kata-kata bahasa alami (*natural language*) yang menggambarkan topik Anda |
| **Peran dalam pencarian** | Digunakan untuk mendeskripsikan isi/konten item di dalam database | Baik digunakan untuk memulai pencarian (*good to start with*) |
| **Fleksibilitas** | Kurang fleksibel untuk dicari (*less flexible*) | Lebih fleksibel untuk dicari (*more flexible*) |
| **Syarat & kombinasi** | Harus mengetahui **istilah kosakata terkendali yang tepat** (*exact controlled vocabulary term*) | Dapat dikombinasikan bersama dengan **banyak cara** |
| **Area pencarian database** | Database hanya mencari subjek pada ***subject heading field*** | Database mencari kata kunci **di mana saja di dalam *record*** |
| **Pengendalian cakupan** | Menggunakan ***subheadings*** untuk memfokuskan pada satu aspek dari subjek yang lebih luas | Dapat menghasilkan **terlalu banyak** atau **terlalu sedikit** hasil |
| **Relevansi hasil** | Hasil biasanya **sangat relevan** dengan topik | Dapat menghasilkan **banyak hasil yang tidak relevan** |

> [!tip] Kata Seya
> **Analogi gampang bedain MeSH vs *Keywords*:**
> * ***Keywords*** itu seperti mengetik kata bebas di kotak pencarian—cepat buat pemanasan dan fleksibel, tapi karena database menyisir *seluruh* isi *record*, hasilnya sering kebanyakan yang meleset atau malah kelewatan sinonim.
> * **MeSH** itu seperti **label katalog resmi perpustakaan**: lebih kaku karena harus tahu istilah bakunya dulu (cek di `ncbi.nlm.nih.gov/mesh/`), tapi begitu ketemu dan dipadukan dengan ***subheadings*** (misalnya fokus khusus *diagnosis* atau *therapy*), hasil yang keluar langsung **tajam dan sangat relevan**!
>
> **Tips praktik EBM:** Gabungkan keduanya dengan operator **`OR`** (misal `"istilah baku"[MeSH] OR "sinonim bebas"`) supaya dapat **presisi MeSH** sekaligus menangkap artikel terbaru yang belum selesai diindeks MeSH!

**Jangkar Klinis MeSH:**  
- **Definisi & pengelola** → *Controlled vocabulary thesaurus* milik **National Library of Medicine (NLM)** untuk mengindeks artikel **PubMed**.  
- **Kekuatan MeSH** → Cari khusus di ***subject heading field***, mendukung ***subheadings*** untuk mempersempit aspek subjek luas, menghasilkan literatur yang **sangat relevan**.  
- **Kekuatan & batas *Keywords*** → Bahasa alami yang **fleksibel** dan **mudah untuk memulai**, tetapi mencari di seluruh *record* sehingga rawan terlalu banyak/sedikit hasil dan banyak artikel tidak relevan[^1].

---

> [!redflag] Red Flag Pencarian Literatur · Jebakan Search String
> - **Mengandalkan MeSH saja tanpa `[tiab]`** akan melewatkan artikel *in-process / ahead of print* terbaru di PubMed yang belum diberi indeks MeSH.
> - **Salah menempatkan tanda kurung `()` pada kombinasi `AND` dan `OR`** dapat mengubah logika pencarian secara drastis dan membuat hasil pencarian membengkak atau justru kosong.

> [!recall] Active Recall · Cek Ingatan
> Kapan kita menggunakan operator **`OR`** dan kapan menggunakan **`AND`** saat menyusun *search string* PubMed berbasis PICO?
> - Gunakan **`OR`** di dalam **satu konsep PICO** untuk memperluas pencarian dengan sinonim (MeSH + *free-text* `[tiab]`), dan gunakan **`AND`** untuk **menggabungkan antar-konsep PICO** (misalnya `(P)` `AND` `(I)` `AND` `(O)`) agar hasil spesifik.

> [!related] Lanjut & Tautan Terkait
> - Tinjau ulang **Kriteria Inklusi dan Eksklusi** untuk memastikan komponen PICO sudah sinkron dengan *search string*.
> - Lanjutkan ke **Pengantar Systematic Review** untuk tahap skrining judul-abstrak dan alur PRISMA.

## REFERENCES
[^1]: National Library of Medicine (NLM). *Medical Subject Headings (MeSH)*. National Center for Biotechnology Information (NCBI). Tersedia di: https://www.ncbi.nlm.nih.gov/mesh/.