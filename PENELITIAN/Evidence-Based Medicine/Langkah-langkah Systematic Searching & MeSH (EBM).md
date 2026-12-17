---
title: "Langkah-langkah Systematic Searching & MeSH (EBM)"
authors:
  - "Anonim"
section_editors:
  - "Standar Kompetensi Dokter Indonesia (SKDI)"
  - "Evidence-Based Medicine (EBM)"
literature_review_current_through: "2026-12"
topic_last_updated: "2026-12-17"
tags:
  - penelitian
  - ebm
  - systematic-searching
  - mesh
  - pubmed
  - boolean-operators
  - truncation
  - wildcard
  - sumber rujukan klinis-style
---

## INTRODUCTION
**Systematic search** adalah pencarian yang menyeluruh, objektif, dan dapat direproduksi dari berbagai sumber untuk mengidentifikasi sebanyak mungkin studi yang relevan (dalam batas sumber daya), dengan sensitivitas tinggi (seringkali dengan presisi yang sangat rendah) dan terdokumentasi dengan baik. Modul ini merangkum jenis *database*, praktik EBM, alur PubMed `ADVANCED` (Kolom A–D), teknik *truncation* & *wildcard*, *Boolean operators*, *query box*, serta *MeSH* (*Medical Subject Headings*) dibandingkan *Keywords*.

---

## SUMMARY AND RECOMMENDATIONS

> [!abstract] Ringkasan Langkah-langkah Systematic Searching & MeSH (EBM)
> * **Database, Praktik EBM & Alur PubMed:** *Database* terbagi menjadi umum (Cochrane CENTRAL, PubMed/MEDLINE, Embase, Scopus, Web of Science) dan spesifik subjek (AIDSLINE, CANCERLIT, PsycINFO, ERIC, Global Health). Dalam EBM, gunakan **minimal dua *database* elektronik yang berbeda** (misalnya PubMed, Cochrane, Web of Science, Ovid, Scopus), tambahkan *database* spesifik topik bila perlu, serta lakukan pencarian manual di jurnal spesifik sesuai pertanyaan klinis. Di PubMed (`https://pubmed.ncbi.nlm.nih.gov/`), buka **ADVANCED**: gunakan **Kolom A (*terms*)** untuk memilih kategori pencarian (judul, abstrak, penulis, tahun publikasi, dll.), **Kolom B (*search box*)** untuk kata kunci + *truncation*/*wildcard*, **Kolom C** untuk *Boolean operators* (`AND` menggabungkan konsep berbeda, `OR` menggabungkan istilah serupa dalam satu konsep, `NOT` mengecualikan istilah tertentu dengan hati-hati), dan **Kolom D (*query box*)** untuk melihat, menyimpan, dan memakai ulang sintaks serta hasil pencarian.
> * **Truncation, Wildcard & MeSH vs. Keywords:** *Truncation* memperluas akhiran/ejaan kata (contoh `child*` $\rightarrow$ *child, childs, children, childrens, childhood*; simbol `*, !, ?, #`), sedangkan *wildcard* mengganti satu huruf untuk variasi ejaan (contoh `wom!n` $\rightarrow$ *woman, women*; `colo?r` $\rightarrow$ *color, colour*; simbol `!, ?`). **MeSH** (`https://www.ncbi.nlm.nih.gov/mesh/`) adalah *controlled vocabulary thesaurus* dari National Library of Medicine untuk mengindeks artikel PubMed (kurang fleksibel, perlu istilah *controlled vocabulary* tepat, mencari pada *subject heading field*, memakai *subheading* untuk memfokuskan aspek topik luas, hasil biasanya sangat relevan), sedangkan **Keywords** adalah bahasa alami yang lebih fleksibel dikombinasikan (bagus untuk memulai, mencari di mana saja dalam *record*, bisa menghasilkan terlalu banyak/sedikit hasil atau banyak hasil tidak relevan).

---

## LANGKAH-LANGKAH SYSTEMATIC SEARCHING & MESH (EBM)

### 1. Perbandingan MeSH vs. Keywords dan Teknik Pencarian
| Aspek | MeSH (*Medical Subject Headings*) | Keywords (*Natural Language*) |
| :--- | :--- | :--- |
| **Sifat & Fleksibilitas** | *Controlled vocabulary thesaurus* NLM; kurang fleksibel, perlu istilah tepat | Bahasa alami; lebih fleksibel dikombinasikan, cocok untuk memulai |
| **Cakupan Pencarian** | Hanya pada *subject heading field*; memakai *subheading* untuk aspek spesifik topik luas | Mencari di mana saja dalam *record* |
| **Hasil Pencarian** | Biasanya sangat relevan dengan topik | Dapat menghasilkan terlalu banyak/sedikit hasil atau banyak hasil tidak relevan |

### 2. Komponen Utama Pencarian Sistematis
| Komponen | Rincian Utama |
| :--- | :--- |
| **Cakupan Database** | Minimal 2 *database* elektronik berbeda (umum & spesifik subjek) + pencarian manual jurnal spesifik |
| **PubMed ADVANCED (A–D)** | **Kolom A** (*terms*/kategori) $\rightarrow$ **Kolom B** (*search box*) $\rightarrow$ **Kolom C** (*Boolean*: `AND`, `OR`, `NOT`) $\rightarrow$ **Kolom D** (*query box*) |
| **Truncation & Wildcard** | *Truncation* (`*, !, ?, #`, mis. `child*`); *Wildcard* (`!, ?`, mis. `wom!n`, `colo?r`) |

> [!tip] Kata Seya
> **Rakit Konsep dengan `OR` Lalu Hubungkan dengan `AND`:** Satukan sinonim/istilah serupa dalam satu konsep memakai **`OR`** (termasuk istilah `[MeSH]`), hubungkan antarkonsep PICO memakai **`AND`**, simpan sintaksnya di **Query Box (Kolom D)**, dan gunakan minimal **2 *database* berbeda**!

---

## REFERENCES
[^1]: Kompilasi Modul EBM - `Langkah-langkah Systematic Searching` dan `MeSH (Medical Subject Headings)`.
