---
title: "IKM, Epidemiologi & Biostatistik"
authors:
  - "Tim di-rumah"
topic_last_updated: "2026-12-09"
quiz: "Pre-Postest IKM, Epidemiologi & Biostatistik"
---

# IKM, Epidemiologi & Biostatistik

## Tujuan Pembelajaran

Setelah mempelajari modul ini, mahasiswa diharapkan mampu:
1. Membedakan **insidensi vs prevalensi**, desain studi (**kohort, kasus-kontrol, potong lintang**), ukuran asosiasi (**RR vs OR**), serta **ARR dan NNT**.
2. Menghitung dan menginterpretasikan **sensitivitas, spesifisitas, PPV, dan NPV** serta dampak perubahan prevalensi.
3. Menerapkan lima tingkat pencegahan (**Leavell & Clark**), mengenali **confounding bias**, serta memilih uji statistik (**t-test independen, Wilcoxon**, interpretasi **$p < 0{,}05$**, dan **median/IQR**).

Ringkasan *high-yield* modul **IKM, Epidemiologi & Biostatistik** disusun untuk persiapan blok Preklinik, stase Klinik/OSCE, hingga latihan kasus lanjutan.

## Konsep Dasar & Preklinik

- **Perbedaan mendasar antara **Insidensi** dan **Prevalensi** suatu penyakit di populasi adalah:** Insidensi mengukur jumlah kasus BARU dalam periode waktu tertentu, sedangkan Prevalensi mengukur seluruh kasus (baru + lama) pada satu titik/periode waktu tertentu
- **Desain penelitian observasional yang dimulai dengan mengelompokkan subjek berdasarkan **status paparan** (terpapar vs tidak terpapar), lalu diikuti ke depan (prospektif) untuk melihat munculnya penyakit adalah:** Studi kohort (*Cohort study*)
- **Ukuran asosiasi risiko utama yang dihitung pada **studi Kasus-Kontrol (*Case-Control*)** (karena tidak dapat menghitung insidensi secara langsung) adalah:** *Odds Ratio* (OR)
- **Dalam uji diagnostik (tabel 2×2), kemampuan suatu tes skrining untuk **mendeteksi dengan benar orang yang BENAR-BENAR SAKIT** ($\frac{TP}{TP + FN}$) disebut:** Sensitivitas (tes dengan sensitivitas sangat tinggi baik untuk menyingkirkan penyakit bila hasilnya negatif — *SnNOut*)
- **Sebaliknya, kemampuan suatu tes konfirmasi untuk **mendeteksi dengan benar orang yang BENAR-BENAR SEHAT** ($\frac{TN}{TN + FP}$) disebut:** Spesifisitas (tes dengan spesifisitas sangat tinggi baik untuk memastikan diagnosis bila hasilnya positif — *SpPIn*)
- **Dalam lima tingkat pencegahan penyakit menurut **Leavell dan Clark**, pemberian **imunisasi dasar lengkap** pada bayi sehat termasuk ke dalam kategori:** Pencegahan primer — *Specific Protection*
- **Skrining kanker serviks dengan **IVA test atau Pap smear** pada wanita usia subur asimtomatik termasuk ke dalam tingkat pencegahan:** Pencegahan sekunder (*Early Diagnosis and Prompt Treatment*)
- **Ukuran pemusatan data (*central tendency*) yang **paling tepat dan tidak mudah terpengaruh oleh nilai ekstrem (*outlier*)** pada data numerik berdistribusi **tidak normal (menceng/*skewed*)** adalah:** Median (didampingi *Interquartile Range* / IQR)
- **Dalam pengujian hipotesis statistik, kesalahan menolak hipotesis nol ($H_0$) padahal sesungguhnya $H_0$ **benar** (menyimpulkan ada perbedaan padahal sebenarnya tidak ada — *false positive*) disebut:** Kesalahan Tipe I ($\alpha$ / *Type I error*)
- **Jika nilai **$p < 0{,}05$** pada tingkat kemaknaan $\alpha = 5\%$ (atau interval kepercayaan 95% untuk RR/OR **tidak melewati angka 1**), interpretasi statistik yang benar adalah:** Terdapat perbedaan atau hubungan yang bermakna secara statistik (menolak $H_0$)

## Aplikasi Klinis, Kegawatdaruratan & Kasus Lanjutan

- **Seorang dokter puskesmas membandingkan **rerata kadar Hb (numerik, distribusi normal)** antara **2 kelompok independen** (ibu hamil yang rutin minum tablet tambah darah vs tidak rutin). Uji statistik parametrik yang paling tepat adalah:** Uji T tidak berpasangan (*Independent-samples t-test*)
- **Apabila dokter pada soal di atas membandingkan **kadar kolesterol sebelum dan sesudah** intervensi diet pada **kelompok pasien yang sama**, namun distribusi data selisihnya **tidak normal**, uji non-parametrik yang paling tepat digunakan adalah:** Uji *Wilcoxon Signed-Rank*
- **Dalam sebuah uji klinis acak terkontrol (RCT), angka kejadian stroke pada kelompok plasebo adalah **12%** dan pada kelompok obat baru adalah **8%**. Berapakah nilai ***Absolute Risk Reduction* (ARR)** dan ***Number Needed to Treat* (NNT)** obat tersebut:** ARR = 4%; NNT = 25 ($\text{ARR} = 0{,}12 - 0{,}08 = 0{,}04$; $\text{NNT} = 1 / 0{,}04 = 25$ pasien perlu diobati untuk mencegah 1 kejadian stroke)
- **Suatu penelitian kasus-kontrol meneliti hubungan antara konsumsi kopi dan kanker paru, namun peneliti lupa mengontrol variabel **merokok** (padahal peminum kopi berat lebih sering merokok, dan merokok adalah penyebab langsung kanker paru). Jenis bias metodologis yang memalsukan hubungan kausal ini disebut:** *Confounding bias* (bias perancu) — dikendalikan dengan randomisasi, restriksi, *matching*, stratifikasi, atau analisis regresi multivariat
- **Bagaimana pengaruh **peningkatan prevalensi penyakit** di suatu populasi terhadap **Sensitivitas, Spesifisitas, Nilai Prediksi Positif (PPV), dan Nilai Prediksi Negatif (NPV)** dari suatu alat uji diagnostik yang sama:** Sensitivitas dan Spesifisitas TIDAK berubah (sifat intrinsik alat), sedangkan PPV akan MENINGKAT dan NPV akan MENURUN

---

## Catatan Klinis Seya

> [!tip] Kata Seya
> **Strategi belajar cepat modul IKM, Epidemiologi & Biostatistik:** Kerjakan **Pretest** lebih dulu sebelum membaca daftar poin di atas untuk memetakan celah pemahamanmu, lalu ulangi **Posttest** setelah meninjau poin klinisnya!

> [!tip] Kata Seya
> **Fokus skor tinggi OSCE & UKMPPD:** Perhatikan selalu *red flags*, terapi lini pertama, dan kontraindikasi mutlak pada 5 poin terakhir di bagian Aplikasi Klinis di atas.
