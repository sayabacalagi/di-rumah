---
title: "Pre-Postest: Biostatistik Klinis (Uji Diagnostik-Sensitivitas-NNT-Uji Hipotesis)"
authors: "Tim di-rumah"
updated: "2026-12"
legacy_title: "Biostatistik Klinis (Uji Diagnostik-Sensitivitas-NNT-Uji Hipotesis) — Pre-Postest"
---

# Pre-Postest: Biostatistik Klinis (Uji Diagnostik-Sensitivitas-NNT-Uji Hipotesis)

Evaluasi formatif (*pretest* dan *posttest*) untuk menguji pemahaman **Uji Diagnostik (SnNout, SpPin, PPV/NPV, Likelihood Ratio), NNT/NNH, dan Pemilihan Uji Hipotesis** secara berjenjang (Preklinik, Klinik/Koas, dan Lanjut/PPDS).

## Soal Latihan Berjenjang (10 Preklinik · 3 Klinik · 2 PPDS)

### Bagian 1: Dasar & Preklinik (Nomor 1–10)

1. **(Preklinik)** Dua parameter uji diagnostik yang **BERUBAH mengikuti PREVALENSI penyakit** di populasi (bila prevalensi NAIK, yang satu ikut NAIK dan yang satu TURUN!) dibandingkan dua parameter yang **TIDAK dipengaruhi prevalensi** adalah...
  - A. **PPV dan NPV berubah oleh Prevalensi** (Prevalensi ↑ → **PPV ↑, NPV ↓**!); sedangkan **Sensitivitas dan Spesifisitas** (serta *Likelihood Ratio*) adalah sifat intrinsik alat sehingga **TIDAK berubah oleh prevalensi!**
  - B. Sensitivitas dan Spesifisitas naik bila prevalensi naik
  - C. PPV turun bila prevalensi naik
  - D. Semua parameter berubah oleh prevalensi
  - E. Tidak ada parameter yang dipengaruhi prevalensi
  - **Kunci Jawaban: A** — Hafalan emas biostatistik: **Prevalensi ↑ → PPV ↑, NPV ↓** (Sensitivitas & Spesifisitas TETAP)!

2. **(Preklinik)** Hitunglah **ARR (*Absolute Risk Reduction*)** dan **NNT (*Number Needed to Treat*)** bila dalam sebuah RCT, angka kematian pada kelompok **Plasebo (CER) = 12%** dan pada kelompok **Obat Baru (EER) = 8%**!
  - A. ARR = 20%; NNT = 5
  - B. **ARR = $12\% - 8\% = 4\%$ ($0,04$)**; **NNT = $1 / 0,04 = 25$ pasien** (artinya kita perlu mengobati 25 pasien untuk mencegah 1 kematian!)!
  - C. ARR = 4%; NNT = 4
  - D. ARR = 33%; NNT = 3
  - E. ARR = 0,4%; NNT = 250
  - **Kunci Jawaban: B** — Rumus wajib UKMPPD: **ARR = CER − EER**; **NNT = 1 / ARR** (RRR = ARR / CER = 4%/12% = 33,3%)!

3. **(Preklinik)** Perbedaan prinsip **SnNout** vs **SpPin** dalam memilih alat tes **Skrining** vs tes **Konfirmasi** adalah...
  - A. Tes skrining harus Spesifisitas tinggi; konfirmasi harus Sensitivitas tinggi
  - B. Keduanya harus memiliki PPV 100%
  - C. **Tes Skrining butuh SENSITIVITAS TINGGI (SnNout: bila hasil Negatif → menyingkirkan penyakit!)**; **Tes Konfirmasi butuh SPESIFISITAS TINGGI (SpPin: bila hasil Positif → memastikan penyakit!)**!
  - D. Sensitivitas tinggi berarti tidak ada positif palsu
  - E. Spesifisitas tinggi berarti tidak ada negatif palsu
  - **Kunci Jawaban: C** — Contoh klasik: **D-Dimer** (Sensitivitas ~99% → SnNout *rule-out* PE); **Anti-dsDNA/Anti-Sm** (Spesifisitas ~98% → SpPin *rule-in* SLE)!

4. **(Preklinik)** Perbedaan antara **Kesalahan Tipe I ($\alpha$)**, **Kesalahan Tipe II ($\beta$)**, dan **Kekuatan Statistik (*Power* = $1 - \beta$)** dalam uji hipotesis adalah...
  - A. Tipe I = negatif palsu; Tipe II = positif palsu
  - B. Power = $1 - \alpha$
  - C. Menaikkan ukuran sampel menurunkan *Power*
  - D. **Error Tipe I ($\alpha$)** = **Positif Palsu** (menyimpulkan ada perbedaan padahal sebenarnya TIDAK ada); **Error Tipe II ($\beta$)** = **Negatif Palsu** (gagal menemukan perbedaan padahal sebenarnya ADA); ***Power* ($1 - \beta$)** ditingkatkan paling efektif dengan **MENAMBAH UKURAN SAMPEL ($n$)!**
  - E. Nilai $p = 0,04$ berarti error tipe II terjadi
  - **Kunci Jawaban: D** — Menambah jumlah sampel ($n$) menaikkan ***Power* ($1 - \beta$)** dan mempersempit *Confidence Interval*!

5. **(Preklinik)** Pasangan **Uji Statistik Parametrik** yang tepat untuk membandingkan: **(1) Rerata tekanan darah 2 kelompok independen** (Obat A vs Plasebo), **(2) Rerata tekanan darah 1 kelompok sebelum vs sesudah obat**, **(3) Rerata ≥ 3 kelompok independen**, dan **(4) Proporsi/kategorikal 2×2** secara berturut-turut adalah...
  - A. Chi-Square; ANOVA; Paired T-test; Unpaired T-test
  - B. ANOVA; Chi-Square; Pearson; Spearman
  - C. Paired T-test; Unpaired T-test; Chi-Square; ANOVA
  - D. Mann-Whitney untuk semua data normal
  - E. **(1) *Independent (Unpaired) T-test***, **(2) *Paired T-test***, **(3) *One-Way ANOVA***, dan **(4) *Chi-Square* (atau *Fisher's Exact* bila ada sel ekspektasi < 5)**!
  - **Kunci Jawaban: E** — Jika data numerik **TIDAK berdistribusi normal**, ganti ke Non-Parametrik: *Independent T* → **Mann-Whitney U**; *Paired T* → **Wilcoxon**; *ANOVA* → **Kruskal-Wallis**!

6. **(Preklinik)** Dampak menggeser **titik potong (*cutoff*)** suatu tes diagnostik (mis. menurunkan ambang batas GDP skrining DM dari 126 ke 100 mg/dL!) terhadap Sensitivitas dan Spesifisitas adalah...
  - A. Sensitivitas turun dan Spesifisitas naik
  - B. **Sensitivitas NAIK (lebih sedikit negatif palsu, semua penderita terjaring!), NAMUN Spesifisitas TURUN (lebih banyak positif palsu!)**!
  - C. Keduanya naik ke 100%
  - D. Keduanya turun ke 0%
  - E. Tidak ada perubahan
  - **Kunci Jawaban: B** — Selalu ada *trade-off* antara Sensitivitas dan Spesifisitas saat menggeser *cutoff* (digambarkan oleh **Kurva ROC** — makin luas **AUC mendekati 1,0**, makin akurat tes!).

7. **(Preklinik)** Pada distribusi data yang **MIRING KE KANAN (*Positively / Right-Skewed* — mis. lama rawat inap atau pendapatan dengan beberapa *outlier* sangat tinggi!)**, urutan nilai **Mean (Rerata), Median, dan Modus** serta ukuran pemusatan terbaiknya adalah...
  - A. **Mean > Median > Modus** — dan karena Mean tertarik ke kanan oleh *outlier*, ukuran pemusatan terbaik pada data miring adalah **MEDIAN (dengan IQR)**!
  - B. Modus > Median > Mean
  - C. Mean = Median = Modus selalu
  - D. Mean selalu paling kecil
  - E. Gunakan Mean + SD pada data sangat miring
  - **Kunci Jawaban: A** — Data distribusi normal → laporkan **Mean ± SD**; Data tidak normal/miring → laporkan **Median (IQR)**!

8. **(Preklinik)** Pada sebuah uji diagnostik baru terhadap 100 pasien sakit dan 100 orang sehat: ditemukan **TP = 90, FN = 10, FP = 20, TN = 80**. Berapakah **Sensitivitas** dan **Spesifisitas** alat tersebut?
  - A. Sensitivitas 80%; Spesifisitas 90%
  - B. Sensitivitas 90%; Spesifisitas 90%
  - C. **Sensitivitas = $90 / (90 + 10) = 90\%$**; **Spesifisitas = $80 / (20 + 80) = 80\%$**!
  - D. Sensitivitas 82%; Spesifisitas 89%
  - E. Sensitivitas 50%; Spesifisitas 50%
  - **Kunci Jawaban: C** — Sensitivitas = $TP/(TP+FN) = 90/100$; Spesifisitas = $TN/(TN+FP) = 80/100$.

9. **(Preklinik)** Uji statistik korelasi untuk menilai hubungan antara **2 variabel NUMERIK kontinu** (mis. korelasi antara BMI dan Tekanan Darah Sistolik) pada data **berdistribusi normal** vs **tidak normal** secara berturut-turut adalah...
  - A. Chi-Square; dan Fisher's Exact
  - B. ANOVA; dan Kruskal-Wallis
  - C. Independent T-test; dan Mann-Whitney
  - D. **Korelasi *Pearson* ($r$)** (normal/parametrik) dan **Korelasi *Spearman* ($\rho$)** (tidak normal/ordinal)! Nilai $r$ berkisar -1 hingga +1!
  - E. McNemar; dan Wilcoxon
  - **Kunci Jawaban: D** — 2 variabel numerik → **Pearson** (normal) / **Spearman** (tidak normal/ordinal).

10. **(Preklinik)** Arti dari **Aturan Empiris Distribusi Normal (Kurva Lonceng *Gaussian*)** mengenai persentase data yang terletak dalam rentang **Mean ± 1 SD**, **Mean ± 2 SD**, dan **Mean ± 3 SD** adalah...
  - A. 50%, 75%, dan 90%
  - B. 60%, 80%, dan 95%
  - C. 70%, 90%, dan 99%
  - D. 25%, 50%, dan 75%
  - E. **68% (dalam ± 1 SD), 95% (dalam ± 2 SD), dan 99,7% (dalam ± 3 SD)**!
  - **Kunci Jawaban: E** — Hafalan kurva normal: **68 – 95 – 99,7%**!

### Bagian 2: Klinik / Koas (Nomor 11–13)

11. **(Klinik)** Sebuah tes rapid baru memiliki Sensitivitas 90% dan Spesifisitas 90%. Tes ini digunakan di dua tempat: **(A) Klinik HIV khusus (prevalensi 50%)** dan **(B) Donor darah umum (prevalensi 0,1%)**. Bagaimana perbandingan **PPV (Nilai Prediktif Positif)** di kedua tempat tersebut?
  - A. PPV sama persis 90% di kedua tempat
  - B. **PPV jauh LEBIH TINGGI di Klinik HIV (prevalensi 50% → PPV 90%)** dan **jauh LEBIH RENDAH di Donor Darah Umum (prevalensi 0,1% → mayoritas hasil positif adalah Positif Palsu!)**!
  - C. PPV lebih tinggi di Donor Darah Umum
  - D. Sensitivitas berubah jadi 10% di Donor Darah
  - E. NPV menjadi 10% di Donor Darah
  - **Kunci Jawaban: B** — Prevalensi tinggi → PPV tinggi; Prevalensi amat rendah → PPV rendah (banyak positif palsu)!

12. **(Klinik)** Seorang peneliti ingin membandingkan **kadar kolesterol LDL (numerik, distribusi TIDAK normal)** antara **3 kelompok diet** (Diet Keto, Diet Mediterania, & Diet Kontrol). Uji hipotesis paling tepat adalah...
  - A. **Uji *Kruskal-Wallis*** (non-parametrik untuk ≥ 3 kelompok independen!)
  - B. Uji *One-Way ANOVA* (hanya bila distribusi normal!)
  - C. Uji *Chi-Square*
  - D. Uji *Paired T-test*
  - E. Uji *Wilcoxon*
  - **Kunci Jawaban: A** — ≥3 kelompok independen + data numerik tidak normal = **Kruskal-Wallis**!

13. **(Klinik)** Dalam uji obat antiaritmia baru, kejadian efek samping fibrosis paru pada kelompok obat adalah **5%** dan pada kelompok plasebo adalah **1%**. Berapakah ***Number Needed to Harm* (NNH)** obat tersebut?
  - A. NNH = 5
  - B. NNH = 10
  - C. NNH = 100
  - D. **ARI = $5\% - 1\% = 4\%$ ($0,04$) → NNH = $1 / 0,04 = 25$ pasien** (setiap 25 pasien yang diobati, 1 mengalami fibrosis paru!)!
  - E. NNH = 4
  - **Kunci Jawaban: D** — NNH = $1 / \text{ARI}$ (makin BESAR NNH, makin aman obatnya; makin KECIL NNT, makin efektif obatnya!).

### Bagian 3: Lanjut / PPDS (Nomor 14–15)

14. **(PPDS)** Uji statistik multivariat yang paling tepat digunakan ketika variabel luaran (*dependent variable*) berbentuk **(1) Biner Ya/Tidak (mis. Meninggal vs Hidup)**, **(2) Numerik Kontinu (mis. nilai TD)**, dan **(3) Data Kesintasan *Time-to-Event* tersensor (mis. waktu hingga kambuh kanker — menghasilkan *Hazard Ratio* [HR]!)** secara berturut-turut adalah...
  - A. Regresi Linear; Regresi Logistik; dan Chi-Square
  - B. ANOVA; Mann-Whitney; dan Spearman
  - C. **(1) Regresi Logistik (*Logistic Regression* — menghasilkan Adjusted OR)**, **(2) Regresi Linear (*Linear Regression*)**, dan **(3) Regresi *Cox Proportional Hazards* (menghasilkan *Hazard Ratio* [HR] — bersama kurva *Kaplan-Meier* & uji *Log-Rank*!)**
  - D. Chi-Square untuk ketiganya
  - E. Kruskal-Wallis untuk ketiganya
  - **Kunci Jawaban: C** — Biner = Regresi Logistik; Numerik = Regresi Linear; *Time-to-Event* = **Cox Regression (HR) & Kaplan-Meier**!

15. **(PPDS)** Pada **Kurva ROC (*Receiver Operating Characteristic*)** yang memetakan **Sensitivitas (sumbu Y)** melawan **1 − Spesifisitas (sumbu X)**, berapakah nilai ***Area Under the Curve* (AUC)** dari sebuah tes diagnostik yang kemampuannya **sama buruknya dengan lempar koin (tidak berguna sama sekali)** vs tes sempurna?
  - A. AUC = 0,0 (lempar koin); AUC = 0,5 (sempurna)
  - B. AUC = 0,25 (lempar koin); AUC = 1,0 (sempurna)
  - C. AUC = 1,0 (lempar koin); AUC = 0,5 (sempurna)
  - D. AUC = 0,75 (lempar koin)
  - E. **AUC = 0,50 (garis diagonal — sama dengan lempar koin acak!)** vs **AUC = 1,0 (tes sempurna 100%!)**
  - **Kunci Jawaban: E** — AUC = 0,5 (tak berguna); 0,7–0,8 (cukup); 0,8–0,9 (baik); >0,9 (sangat baik/istimewa).

## Referensi

[^1]: Dahlan MS. Statistik untuk Kedokteran dan Kesehatan (Indonesia) & Gordis Epidemiology.
