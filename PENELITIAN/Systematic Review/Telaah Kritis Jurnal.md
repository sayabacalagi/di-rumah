---
title: Telaah Kritis Jurnal
authors:
  - Anonim
section_editors:
  - Centre for Evidence-Based Medicine (CEBM) University of Oxford & Critical Appraisal Skills Programme (CASP)
quiz: Telaah Kritis Jurnal Pre-postest
topic_last_updated: 2026-12-24
tags:
  - ebm
  - ebcr
  - telaah-kritis
  - penelitian
  - biostatistika
---

> [!tldr] Ringkasan 30 Detik
> - Materi **Telaah Kritis Jurnal** (PENELITIAN · Systematic Review) mencakup fokus utama: **Chapter 1: Telaah Kritis — Studi Terapi (RAM)**, **Validitas Internal: Kerangka RAM**, **Seberapa Besar Efek Pengobatannya?**.
> - Gunakan struktur subbab secara berurutan untuk membangun alur klinis yang runtut sebelum berpindah ke evaluasi soal.

## Chapter 1: Telaah Kritis — Studi Terapi (RAM)

*Evaluasi sistematis uji klinis terandomisasi (RCT) berdasarkan validitas internal (**Randomisasi, Alokasi, Masking**), besaran serta ketepatan efek terapi (**RR, ARR, RRR, NNT, CI**), dan penerapannya pada pasien[^1].*

Sebelum menilai validitas studi terapi, identifikasi terlebih dahulu **pertanyaan penelitian (PICO)** yang diajukan: **Pasien**, **Intervensi**, **Perbandingan**, dan **Hasil**[^1].

### 1. Validitas Internal: Kerangka RAM

| Aspek | Pertanyaan Telaah | Apa yang Terbaik? | Di Mana Mencari Informasi? |
| :--- | :--- | :--- | :--- |
| **1a. Randomisasi (R)** | Apakah penunjukan pasien untuk pengobatan selalu dirandomisasi? | **Randomisasi komputer terpusat** sangat ideal (uji multipusat); uji lebih kecil dapat memakai **orang independen** (misalnya apotek RS) untuk mengawasi randomisasi | **Bagian Metode:** cara alokasi pasien ke kelompok dan apakah proses randomisasi bersifat **tertutup** (*concealed*) |
| **1b. Kesetaraan Awal (R)** | Apakah seluruh kelompok serupa pada awal uji coba? | Kelompok harus sebanding di awal (semakin mirip semakin baik), disertai indikasi apakah perbedaan antar kelompok signifikan secara statistik (**nilai $p$**) | **Bagian Hasil:** tabel ***Karakteristik Dasar*** (*Baseline Characteristics*) pembanding usia, faktor risiko, dll., atau paragraf pertama Hasil |
| **2a. Perlakuan Setara (A)** | Selain pengobatan yang diteliti, apakah kelompok diperlakukan sama? | Selain intervensi utama, pasien di semua kelompok diperlakukan sama (termasuk pengobatan atau tes tambahan) | **Bagian Metode** (jadwal tindak lanjut & perawatan tambahan yang diizinkan) dan **Bagian Hasil** (penggunaan sebenarnya) |
| **2b. Kelengkapan & *ITT* (A)** | Apakah semua pasien diperhitungkan dan dianalisis dalam kelompok randomisasinya? | ***Lost to follow-up*** seminimal mungkin (**sebaiknya $<20\%$**; bila kejadian hasil sedikit, *lost to follow-up* kecil pun dapat memicu bias) dan pasien dianalisis sesuai kelompok randomisasi awal (**analisis *intention-to-treat***) | **Bagian Hasil:** jumlah pasien yang dirandomisasi (tabel Karakteristik Dasar) vs jumlah yang benar-benar dianalisis, beserta jumlah dan alasan *lost to follow-up* |
| **3. *Masking* (M)** | Apakah pengukuran objektif, atau apakah pasien dan dokter tetap *"buta"* terhadap pengobatan? | Idealnya ***double-blinded*** (pasien maupun peneliti tidak mengetahui alokasi). Jika hasil **objektif** (mis. kematian), *blinding* tidak terlalu krusial; jika hasil **subjektif** (mis. gejala/fungsi), **sangat penting membutakan penilai hasil** | **Bagian Metode:** keterangan ***masking of treatment*** (plasebo berpenampilan sama / terapi palsu), cara pengukuran luaran, dan apakah penilai mengetahui terapi yang diberikan |

> [!tip] Kata Seya
> **Hafalkan singkatan RAM untuk validitas studi terapi:** **R**andomisasi (terpusat/tertutup + *baseline* setara), **A**lokasi & tindak lanjut (perlakuan sama + *lost to follow-up* $<20\%$ + ***intention-to-treat***), dan **M**asking (***double-blind*** terutama untuk luaran subjektif). Ingat prinsip ***intention-to-treat***: *"once randomized, always analyzed"*—pasien tetap dianalisis di kelompok awalnya agar efek randomisasi tidak rusak!

### 2. Seberapa Besar Efek Pengobatannya?

Hasil uji terapi sering disajikan sebagai **luaran dikotomis** (terjadi atau tidak terjadi), misalnya **kambuhnya kanker, serangan jantung, atau kematian**[^1].

**Contoh Kasus:** Dalam sebuah penelitian selama $2$ tahun, tingkat kematian tercatat:

* ***Control group* (CER):** $15\%$ ($0{,}15$)
* ***Treatment group* (EER):** $10\%$ ($0{,}10$)

| Metrik | Rumus | Contoh Perhitungan | Interpretasi |
| :--- | :--- | :--- | :--- |
| ***Relative Risk* (RR)** | $\dfrac{\text{Risiko hasil pada treatment group}}{\text{Risiko hasil pada control group}}$ | $\dfrac{0{,}10}{0{,}15} = 0{,}67$ | $\text{RR} < 1$: menurunkan risiko; $\text{RR} = 1$: tidak ada perbedaan; $\text{RR} > 1$: meningkatkan risiko |
| ***Absolute Risk Reduction* (ARR)** | $\text{Risiko control group} - \text{Risiko treatment group}$ | $0{,}15 - 0{,}10 = 0{,}05$ ($5\%$) | Perbedaan absolut tingkat kejadian antara kedua kelompok |
| ***Relative Risk Reduction* (RRR)** | $\dfrac{\text{ARR}}{\text{Risiko control group}}$ atau $1 - \text{RR}$ | $\dfrac{0{,}05}{0{,}15} = 0{,}33$ ($33\%$) atau $1 - 0{,}67 = 33\%$ | Penurunan relatif tingkat hasil pada kelompok terapi dibanding kontrol |
| ***Number Needed to Treat* (NNT)** | $\dfrac{1}{\text{ARR}}$ | $\dfrac{1}{0{,}05} = 20$ | Jumlah pasien yang perlu diobati untuk **mencegah $1$ hasil buruk** |

$$\text{NNT} = \frac{1}{\text{ARR}} = \frac{1}{0{,}05} = 20\text{ pasien}$$

### 3. Ketepatan Estimasi (*Confidence Interval*) & Penerapan Eksternal

Karena risiko sebenarnya pada populasi tidak diketahui, uji coba memberikan **estimasi titik** yang ketepatannya diukur dengan ***Confidence Interval* (CI)**[^1]:

* Semakin **sempit CI**, semakin yakin kita bahwa estimasi titik mencerminkan nilai populasi yang sebenarnya.
* **Signifikansi statistik pada tingkat $0{,}05$:**
  * Jika **nilai tidak berpengaruh** (mis. $\text{RR} = 1$ atau $\text{ARR} = 0$) berada **di luar CI 95%** $\rightarrow$ hasil **signifikan secara statistik**.
  * Jika **nilai tidak berpengaruh tercakup di dalam CI 95%** $\rightarrow$ hasil **tidak signifikan secara statistik**[^1].

**Tiga pertanyaan validitas / penerapan eksternal sebelum merawat pasien:**

1. Apakah pasien saya sangat berbeda dengan pasien dalam penelitian ini sehingga hasilnya tidak dapat diterapkan?
2. Apakah pengobatan ini layak dilakukan di lingkungan saya?
3. Apakah potensi manfaat pengobatan lebih besar daripada potensi kerugian pengobatan bagi pasien saya?[^1]

> [!tip] Kata Seya
> **Jangan mudah terkesima oleh angka RRR!** Pada contoh di atas, RRR terdengar besar (**$33\%$**), tetapi penurunan risiko absolutnya (**ARR**) sebenarnya **$5\%$**, yang berarti dokter perlu mengobati **$20$ pasien (NNT $= 20$)** selama $2$ tahun untuk mencegah $1$ kematian. Makanya di klinik, **ARR dan NNT** jauh lebih jujur menggambarkan dampak nyata ke pasien!

## Chapter 2: Telaah Kritis — Studi Diagnostik

*Penilaian validitas studi uji diagnostik terhadap standar emas serta penghitungan metrik akurasi (**Sensitivitas, Spesifisitas**) dan kinerja populasi (**PPV, NPV**) melalui tabel $2 \times 2$[^1].*

### 1. Validitas Uji Diagnostik

| Pertanyaan Telaah | Apa yang Terbaik? | Di Mana Mencari Informasi? |
| :--- | :--- | :--- |
| **1a. Spektrum pasien representatif?** | Pemeriksaan pada **spektrum pasien luas** (sakit ringan hingga berat, fase dini maupun akhir). Seleksi secara **random** atau **admisi *consecutive*** untuk meminimalkan **bias seleksi** | **Bagian Metode:** cara perekrutan (*enrollment*), metode seleksi (random/*consecutive*), sumber pasien, dan kesesuaian dengan populasi target tes |
| **1b. Standar referensi dilakukan tanpa melihat hasil tes indeks?** | Idealnya tes indeks dan standar referensi dilakukan pada **seluruh pasien**. Jika standar referensi invasif/mahal, dapat dipertimbangkan hanya pada tes indeks positif dengan alternatif ***follow-up* jangka panjang** untuk mengonfirmasi hasil negatif | **Bagian Metode:** apakah standar referensi diterapkan pada semua pasien atau sebagian, serta ada tidaknya standar referensi alternatif (*follow-up*) bagi hasil tes negatif |
| **1c. Perbandingan independen dan buta?** | Dua hal kunci: **(1)** Standar referensi sesuai dan mendekati *"kebenaran"* (terkadang berupa kombinasi tes); **(2)** Kedua tes dilakukan secara **independen dan buta** (penafsir satu tes tidak boleh tahu hasil tes lainnya) | **Bagian Metode:** deskripsi standar referensi yang dipakai, siapa pelaksana kedua tes, dan apakah dilakukan secara independen serta buta |

### 2. Karakteristik Hasil Tes Diagnostik & Tabel $2 \times 2$

Dua jenis hasil utama dalam studi diagnostik[^1]:

1. **Keakuratan tes:** tercermin dalam **Sensitivitas (Sn)** dan **Spesifisitas (Sp)**.
2. **Kinerja tes dalam populasi yang diuji:** tercermin dalam **Nilai Prediktif (PPV & NPV)** (*probabilitas post-test*).

**Contoh Kasus:** Studi pada **$1.000$ orang tua** dengan dugaan demensia (prevalensi demensia **$25\%$** $\rightarrow$ **$250$** dengan demensia, **$750$** tanpa demensia). Sebanyak **$240$** orang positif pada tes indeks dan standar referensi ($TP = 240$), serta **$600$** orang negatif pada kedua tes ($TN = 600$). Maka diperoleh $FN = 10$ dan $FP = 150$[^1].

![[6.9.png]]

| Pengukuran | Definisi | Rumus | Contoh | Interpretasi |
| :--- | :--- | :--- | :--- | :--- |
| ***Sensitivity* (Sn)** | Proporsi orang **dengan kondisi** yang memiliki hasil tes **positif** | $\text{Sn} = \dfrac{TP}{TP + FN}$ | $\dfrac{240}{250} = 0{,}96$ | Tes yang sangat sensitif **tidak akan melewatkan banyak orang** dengan kondisi tersebut |
| ***Specificity* (Sp)** | Proporsi orang **tanpa kondisi** yang memiliki hasil tes **negatif** | $\text{Sp} = \dfrac{TN}{TN + FP}$ | $\dfrac{600}{750} = 0{,}80$ | Tes yang sangat spesifik **tidak akan salah mengidentifikasi** banyak orang sebagai memiliki kondisi tersebut |
| ***Positive Predictive Value* (PPV)** | Proporsi orang dengan **tes positif** yang **benar-benar memiliki kondisi** | $\text{PPV} = \dfrac{TP}{TP + FP}$ | $\dfrac{240}{390} = 0{,}62$ | Dari orang yang hasil tesnya positif, berapa persen yang benar-benar sakit |
| ***Negative Predictive Value* (NPV)** | Proporsi orang dengan **tes negatif** yang **benar-benar tidak memiliki kondisi** | $\text{NPV} = \dfrac{TN}{TN + FN}$ | $\dfrac{600}{610} = 0{,}98$ | Dari orang yang hasil tesnya negatif, berapa persen yang benar-benar tidak sakit |

> **Keterangan:** $TP$ = *True Positive*, $TN$ = *True Negative*, $FP$ = *False Positive*, $FN$ = *False Negative*.

### 3. Replikasi Metode Pengujian

* **Pertanyaan:** Apakah metode untuk melakukan pengujian dijelaskan secara cukup rinci untuk memungkinkan **replikasi** dan **interpretasi hasil**?
* **Di mana mencari:** **Bagian Metode** harus menjelaskan prosedur tes secara rinci[^1].

> [!tip] Kata Seya
> **Trik baca tabel $2 \times 2$ biar tidak terbalik:**
> * **Sensitivitas & Spesifisitas** dibaca **VERTIKAL** (kolom penyakit: $TP/(TP+FN)$ dan $TN/(TN+FP)$) — mencerminkan sifat intrinsik alat tes.
> * **PPV & NPV** dibaca **HORIZONTAL** (baris hasil tes: $TP/(TP+FP)$ dan $TN/(TN+FN)$) — sangat dipengaruhi oleh **prevalensi penyakit** di populasi yang diuji!

## Chapter 3: Telaah Kritis — Studi Prognostik

*Penilaian validitas studi perjalanan penyakit melalui kohort awal (*inception cohort*), kelengkapan tindak lanjut, pembacaan kurva kelangsungan hidup, dan presisi estimasi seiring waktu[^1].*

### 1. Empat Pilar Validitas Studi Prognostik

| Pertanyaan Telaah | Apa yang Terbaik? | Di Mana Mencari Informasi? |
| :--- | :--- | :--- |
| **1. Apakah sampel representatif?** | Pasien terdaftar pada **waktu awal yang seragam** dalam penyakit (biasanya saat penyakit pertama kali bermanifestasi) — disebut ***kohort awal* (*inception cohort*)** — serta mewakili populasi yang mendasarinya | **Bagian Metode:** tahap penyakit saat pasien masuk studi dan informasi perekrutan pasien |
| **2. Apakah tindak lanjut cukup lama dan lengkap?** | Periode *follow-up* cukup panjang untuk mendeteksi hasil yang diinginkan; semua pasien diikuti dari awal hingga hasil muncul atau terjadi kematian | **Bagian *Results* (Hasil):** median atau rerata periode *follow-up*, serta jumlah dan alasan pasien tidak tersedia untuk tindak lanjut |
| **3. Apakah kriteria hasil objektif atau *blind*?** | Tersedia definisi jelas untuk semua hasil; sangat ideal bila hasil yang kurang objektif dinilai secara ***blind*** | **Bagian Metode:** definisi jelas atau kriteria eksplisit untuk setiap hasil |
| **4. Apakah penyesuaian faktor prognostik penting dilakukan?** | Penelitian menyesuaikan faktor prognostik yang diketahui dalam analisis agar hasil tidak terdistorsi | **Bagian Hasil:** identifikasi faktor prognostik dan keterangan apakah faktor tersebut telah disesuaikan dalam analisis |

### 2. Memahami Hasil, Kurva Kelangsungan Hidup & Ketepatan Estimasi

* **Pelaporan hasil dari waktu ke waktu:** Menyatakan prognosis sekadar sebagai *rate* atau rasio tunggal dapat menyembunyikan perbedaan penting. **Kurva kelangsungan hidup** (*survival curve*) digunakan untuk memperkirakan kelangsungan hidup suatu kohort dari waktu ke waktu[^1].

![[6.10.png]]

* **Ketepatan estimasi (95% CI):** Semakin **sempit CI**, semakin berguna estimasinya. Ketepatan bergantung pada **jumlah observasi** yang mendasarinya:
  * **Estimasi di awal kurva** biasanya **lebih tepat** karena mencakup **lebih banyak pasien**.
  * **Estimasi di akhir kurva** **kurang tepat** karena didasarkan pada sedikit orang akibat **kematian, *drop out*, atau masuk terlambat** ke penelitian.
  * Estimasi kelangsungan hidup di akhir periode *follow-up* relatif tidak tepat dan dapat dipengaruhi oleh hanya beberapa orang[^1].

### 3. Penerapan Bukti Prognostik pada Pasien

Dua pertanyaan kunci sebelum menerapkan bukti studi prognostik[^1]:

1. Apakah pasien saya sangat berbeda dengan pasien dalam penelitian sehingga hasilnya tidak dapat diterapkan?
2. Akankah bukti ini membuat **dampak klinis yang penting** pada kesimpulan saya tentang apa yang harus ditawarkan untuk pasien saya?

> [!tip] Kata Seya
> **Waspadai ujung kanan kurva *survival*!** Saat membaca kurva Kaplan–Meier, perubahan tajam atau garis turun di bagian paling kanan (akhir *follow-up*) sering kali berasal dari **sisa pasien yang sudah sangat sedikit** (akibat *drop out* atau masuk terlambat), sehingga **CI-nya melebar dan estimasinya jauh kurang presisi** dibanding bagian awal kurva!

## Chapter 4: Telaah Kritis — Studi Etiologi (*CASP Checklist* Kasus–Kontrol)

*Daftar periksa 11 pertanyaan dari **Critical Appraisal Skills Programme (CASP)** untuk menelaah validitas, besaran asosiasi (*Odds Ratio*), kausalitas (*Bradford Hill*), dan aplikabilitas lokal studi kasus–kontrol[^2].*

Formulir telaah kritis ini dirancang oleh ***Critical Appraisal Skills Programme* (CASP)**, bagian dari *Oxford Centre for Triple Value Healthcare Ltd* ([www.casp-uk.net](http://www.casp-uk.net/)), sebagai alat pendidikan lokakarya tanpa sistem penilaian angka[^2].

* **Tiga isu utama:** Apakah hasil studi valid? (**Bagian A**); Apa hasil penelitian? (**Bagian B**); Apakah hasil penelitian membantu secara lokal? (**Bagian C**).
* **Cara pakai:** **Pertanyaan penyaringan** di awal (tiga pertanyaan pertama) dapat dijawab cepat; jika jawaban pertanyaan penyaringan adalah **"Ya"**, lanjutkan ke pertanyaan berikutnya. Sebagian besar pertanyaan dijawab dengan **Ya / Tidak / Tidak Dapat Mengatakan** disertai catatan alasan[^2].

### 1. Bagian A: Apakah Hasil Studi Valid? (Pertanyaan 1–6b)

| No. | Pertanyaan CASP | Petunjuk Penilaian Kunci |
| :--- | :--- | :--- |
| **1** | **Apakah penelitian membahas masalah yang terfokus dengan jelas?** | Fokus mencakup: **populasi** yang diteliti; apakah mendeteksi **efek menguntungkan atau berbahaya**; serta **faktor risiko** yang dipelajari |
| **2** | **Apakah penulis menggunakan metode yang tepat untuk menjawab pertanyaan?** | Pertimbangkan apakah **studi kasus–kontrol** adalah cara yang tepat dalam keadaan tersebut dan benar-benar menjawab pertanyaan penelitian |
| **3** | **Apakah kasus dipilih dengan cara yang dapat diterima?** | Cari **bias seleksi**: definisi kasus tepat; mewakili populasi (geografis/temporal); sistem andal untuk memilih semua kasus; **insiden atau prevalen**; keistimewaan kasus; kerangka waktu relevan dengan penyakit/paparan; jumlah kasus cukup; ada **perhitungan daya (*power*)** |
| **4** | **Apakah kontrol dipilih dengan cara yang dapat diterima?** | Cari **bias seleksi / generalisasi**: kontrol mewakili populasi (geografis/temporal); ada keistimewaan kontrol; apakah **tingkat non-respons tinggi** dan berbeda sifatnya; apakah **cocok (*matched*), berbasis populasi, atau acak**; jumlah kontrol cukup |
| **5** | **Apakah paparan diukur secara akurat untuk meminimalkan bias?** | Cari **bias pengukuran, pengingatan (*recall*), atau klasifikasi**: definisi & pengukuran akurat; subjektif vs objektif; **sudah divalidasi**; metode pengukuran serupa pada kasus dan kontrol; penyetelan (*blinding*) bila memungkinkan; **hubungan temporal benar** (paparan mendahului hasil) |
| **6a** | **Selain dari intervensi eksperimental, apakah kelompok diperlakukan sama?** *(Identifikasi perancu penting yang mungkin terlewat)* | Sebutkan faktor pengganggu penting yang mungkin terlewat penulis: **genetik**, **lingkungan**, dan **sosial ekonomi** |
| **6b** | **Apakah penulis memperhitungkan faktor pengganggu potensial dalam desain dan/atau analisis?** | Cari pembatasan dalam desain serta teknik analisis seperti **pemodelan, analisis stratifikasi, regresi, atau analisis sensitivitas** untuk mengoreksi, mengontrol, atau menyesuaikan faktor pengganggu |

### 2. Bagian B: Apa Hasil Penelitian? (Pertanyaan 7–9)

| No. | Pertanyaan CASP | Petunjuk Penilaian Kunci |
| :--- | :--- | :--- |
| **7** | **Seberapa besar efek pengobatan / paparan?** | Perhatikan hasil dasar; kesesuaian analisis dengan desain; kekuatan hubungan antara eksposur dan hasil (**rasio odds / OR**); apakah hasil disesuaikan untuk faktor pengganggu; apakah penyesuaian membuat **perbedaan besar pada OR** |
| **8** | **Seberapa tepat perkiraan efek?** | Perhatikan ukuran **nilai $p$**, ukuran **interval kepercayaan (CI)**, apakah semua variabel penting dipertimbangkan, dan bagaimana efek **subjek yang menolak berpartisipasi** dievaluasi |
| **9** | **Apakah Anda percaya dengan hasil penelitian ini?** *(Ya / Tidak)* | Efek besar sulit diabaikan; mungkinkah akibat **kesempatan (*chance*), bias, atau faktor pengganggu**; apakah cacat desain/metode membuat hasil tidak andal; evaluasi dengan **kriteria *Bradford Hill*** (**urutan waktu, gradien respons–dosis, kekuatan, plausibilitas biologis**) |

### 3. Bagian C: Akankah Hasil Penelitian Membantu Secara Lokal? (Pertanyaan 10–11)

| No. | Pertanyaan CASP | Petunjuk Penilaian Kunci |
| :--- | :--- | :--- |
| **10** | **Dapatkah hasil penelitian diterapkan pada populasi lokal?** | Pertimbangkan apakah subjek studi atau pengaturan lokal sangat berbeda sehingga menimbulkan kekhawatiran, serta apakah **manfaat dan kerugian lokal** dapat diukur secara kuantitatif |
| **11** | **Apakah hasil penelitian ini sesuai dengan bukti lain yang tersedia?** | Bandingkan konsistensi temuan dengan seluruh bukti lain dari **RCT, Tinjauan Sistematis, Studi Kohort, dan Studi Kasus–Kontrol** |

> [!tip] Kata Seya
> **Tiga jebakan terbesar pada studi kasus–kontrol (Etiologi):**
> 1. ***Selection bias*** saat memilih kasus dan kontrol (pastikan kontrol berasal dari populasi sumber yang sama!).
> 2. ***Recall bias*** pada pengukuran paparan retrospektif (pasien sakit cenderung lebih ingat paparannya dibanding kontrol sehat).
> 3. ***Confounding*** (genetik, lingkungan, sosial ekonomi) — pastikan penulis mengontrolnya lewat stratifikasi/regresi dan evaluasi kausalitasnya memakai **kriteria *Bradford Hill***!

**Jangkar Klinis Telaah Kritis (4 Domain):**  
- **Terapi (RCT):** Validitas **RAM** (randomisasi tertutup + *baseline*, perlakuan sama + *lost to follow-up* $<20\%$ + *ITT*, *double-blind*); hitung **RR, ARR, RRR, NNT $= 1/\text{ARR}$**; cek 95% CI.  
- **Diagnostik:** Spektrum luas (*random/consecutive*), standar referensi tanpa melihat tes indeks (*follow-up* bila invasif), **independen & buta**; hitung **Sn, Sp, PPV, NPV** dari tabel $2 \times 2$.  
- **Prognostik:** **Kohort awal (*inception cohort*)**, *follow-up* cukup lama & lengkap, kriteria objektif/*blind*, penyesuaian faktor prognostik; baca **kurva *survival*** (awal kurva lebih presisi daripada akhir kurva).  
- **Etiologi (CASP 11 Pertanyaan):** Fokus, metode, pemilihan kasus & kontrol, akurasi paparan (hubungan temporal), kontrol perancu (genetik/lingkungan/sosial ekonomi via stratifikasi/regresi), **OR & CI**, **kriteria *Bradford Hill***, serta konsistensi bukti lokal[^1][^2].

---

> [!recall] Active Recall · Cek Ingatan
> Tanpa melihat catatan di atas, coba jelaskan ulang benang merah antara **Chapter 1: Telaah Kritis — Studi Terapi (RAM)** dan **Validitas Internal: Kerangka RAM** pada topik **Telaah Kritis Jurnal**!
> - Pastikan kamu bisa menguraikan poin kunci pada **Chapter 1: Telaah Kritis — Studi Terapi (RAM)**, menghubungkannya dengan **Validitas Internal: Kerangka RAM**, serta mengecek kembali detail penting pada tabel/daftar di bagian atas sebelum lanjut ke kuis.

> [!related] Lanjut & Tautan Terkait
> - Jelajahi topik pendamping lainnya di modul **PENELITIAN · Systematic Review** untuk melengkapi pemahaman lintas bab.
> - Uji retensi materimu lewat **Telaah Kritis Jurnal Pre-postest** di akhir sesi belajar.

## REFERENCES
[^1]: Centre for Evidence-Based Medicine (CEBM), University of Oxford. *Critical Appraisal Tools: Randomized Controlled Trials (Therapy), Diagnostic Accuracy Studies, and Prognostic Studies*. Tersedia di: https://www.cebm.ox.ac.uk/resources/ebm-tools/critical-appraisal-tools.
[^2]: Critical Appraisal Skills Programme (CASP). *CASP Case Control Study Checklist (11 Questions)*. Oxford Centre for Triple Value Healthcare Ltd. Tersedia di: https://www.casp-uk.net/.