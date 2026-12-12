---
title: "Pertanyaan Riset, EBM, Desain Studi, Biostatistik & Skripsi"
authors: "Tim di-rumah"
updated: "2026-12"
---

# Pertanyaan Riset, EBM, Desain Studi, Biostatistik & Skripsi

**Evidence-Based Medicine (EBM)** memadukan bukti ilmiah terbaik, keahlian klinis dokter, dan nilai/preferensi pasien untuk menjawab pertanyaan klinis secara sistematis—mulai dari merumuskan **PICO**, memilih **desain studi** dan **uji biostatistik** yang tepat, melakukan **telaah kritis (*critical appraisal*)**, hingga menyusun **skripsi/karya tulis ilmiah** yang valid.[^1]

---

## Lapisan 1: PICO, Desain Studi & Uji Biostatistik

### 1. Kerangka PICO & Hierarki Bukti
Rumuskan pertanyaan klinis dengan **P** (*Population/Patient*), **I** (*Intervention/Indicator*), **C** (*Comparator*), dan **O** (*Outcome*). Hierarki bukti klinis umumnya menempatkan *Systematic Review & Meta-Analysis of RCTs* serta *Randomized Controlled Trial (RCT)* di puncak untuk pertanyaan terapi/intervensi, sementara studi *cohort*, *case-control*, dan *cross-sectional* sangat relevan untuk prognosis, etiologi/risiko, dan prevalens.

### 2. Perbandingan Desain Studi Observasional & Intervensi
| Desain Studi | Arah Waktu | Unit Awal Pemilihan Subjek | Ukuran Efek Utama | Keunggulan & Keterbatasan Khas |
| :--- | :--- | :--- | :--- | :--- |
| **Cross-Sectional** | Satu titik waktu (*snapshot*) | Populasi/sampel pada satu waktu | **Prevalence Ratio / OR** | Cepat & murah untuk prevalens; sulit memastikan sekuens temporal sebab-akibat |
| **Case-Control** | Retrospektif | Berdasarkan **status penyakit** (Kasus vs Kontrol) | **Odds Ratio (OR)** | Efisien untuk penyakit jarang/latensi panjang; rentan *recall bias* & seleksi kontrol |
| **Cohort** | Prospektif / Retrospektif | Berdasarkan **status paparan** (Terpajan vs Tidak) | **Relative Risk (RR)**, insidens | Dapat menghitung insidens & RR; *cohort* prospektif mahal & rawan *loss to follow-up* |
| **RCT** | Prospektif (eksperimental) | Randomisasi alokasi intervensi | **RR / ARR / RRR / NNT** | Mengontrol *confounding* terukur & tak terukur; biaya/etik lebih ketat |

### 3. Pemilihan Uji Hipotesis Biostatistik Dasar
* **Numerik 2 kelompok berpasangan** (misalnya *pretest* vs *posttest* pada orang yang sama): *Paired t-test* (distribusi normal) atau *Wilcoxon signed-rank test* (tidak normal).
* **Numerik 2 kelompok tidak berpasangan:** *Independent t-test* (normal + varians setara) atau *Mann–Whitney U test* (tidak normal).
* **Numerik $\ge 3$ kelompok tidak berpasangan:** *One-way ANOVA* (normal) atau *Kruskal–Wallis test* (tidak normal).
* **Kategorik vs Kategorik:** *Chi-square* (bila sel memenuhi syarat expected count) atau *Fisher's exact test* (tabel $2	imes 2$ dengan expected count kecil).

> [!tip] Kata Seya
> Trik cepat memilih uji statistik di soal metodologi/skripsi: lihat jenis variabel **Y (dependen)** dan **X (independen)** serta apakah **berpasangan** atau **tidak berpasangan**. Kalau data numerik melenceng jauh (*skewed*) atau $n$ kecil dan tidak normal, langsung pilih padanan **non-parametrik** (*Mann–Whitney*, *Wilcoxon*, *Kruskal–Wallis*)!

---

## Lapisan 2: Telaah Kritis, Bias, *Confounding* & *Red Flags* Skripsi

* **Telaah Kritis (*Critical Appraisal*):** Evaluasi **(1) Validitas internal** (apakah studi bebas dari bias seleksi, bias informasi/*measurement*, dan *confounding*?), **(2) Hasil/pentingnya klinis** (berapa besar efek dan *confidence interval* 95%, apakah bermakna secara klinis bukan sekadar $p < 0{,}05$?), dan **(3) Aplikabilitas eksternal** (apakah cocok diterapkan pada pasien di tempat praktik kita?).
* ***Confounding* vs *Effect Modification*:**
  * *Confounder* adalah variabel ketiga yang berhubungan dengan paparan dan secara independen memengaruhi *outcome* (bukan perantara dalam jalur kausal); dapat dikontrol saat desain (randomisasi, restriksi, *matching*) atau analisis (stratifikasi/multivariat).
  * *Effect modifier* mengubah besar efek paparan di tiap strata (dilaporkan terpisah per strata, tidak "diratakan").
* **Tanda Bahaya (*Red Flags*) Skripsi & Riset:** Menggunakan desain *case-control* untuk menghitung *Relative Risk* langsung, menyimpulkan kausalitas kuat dari studi *cross-sectional* tunggal, mengabaikan *loss to follow-up* tinggi, atau melakukan *p-hacking* / manipulasi data.

> [!tip] Kata Seya
> Jangan terpukau pada **$p < 0{,}05$** saja! Selalu cek **ukuran efek dan 95% CI**: jika 95% CI untuk RR atau OR **melewati angka 1,0** (misalnya 0,72–1,45), hasilnya tidak signifikan secara statistik; jika 95% CI untuk perbedaan rata-rata **melewati 0**, juga tidak signifikan.

---

## Referensi
[^1]: Guyatt G, Rennie D, Meade MO, Cook DJ. *Users' Guides to the Medical Literature: A Manual for Evidence-Based Clinical Practice*. McGraw Hill.
[^2]: Sastroasmoro S, Ismael S. *Dasar-Dasar Metodologi Penelitian Klinis*. Edisi ke-5. Sagung Seto.
