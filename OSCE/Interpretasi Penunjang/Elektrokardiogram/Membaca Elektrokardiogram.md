---
title: Membaca Elektrokardiogram
authors:
  - Anonim
section_editors:
  - Panduan Sistematis Pembacaan EKG & Algoritma Irama ACLS
quiz: Membaca Elektrokardiogram Pre-postest
topic_last_updated: 2026-12-24
tags:
  - ekg
  - acls
  - kardiovaskular
  - interpretasi-penunjang
---

> [!tldr] Ringkasan 30 Detik
> - Baca EKG secara sistematis dengan urutan tetap: **Kalibrasi (25 mm/s, 10 mm/mV) → Irama (sinus/tidak) → Laju (*Rate*) → Aksis → Gelombang P → Interval PR → Kompleks QRS → Segmen ST & Gelombang T → Interval QT**.
> - Nilai normal acuan: **PR 0,12–0,20 detik** (3–5 kotak kecil), **QRS $< 0,12$ detik** (<3 kotak kecil), dan **QTc $< 440\text{ ms}$** (pria) / **$< 460\text{ ms}$** (wanita).
> - Selalu interpretasikan EKG bersama **klinis pasien** dan bandingkan dengan rekaman EKG sebelumnya bila tersedia.

## Chapter 1: Detail Pasien, Denyut Jantung & Sumbu Jantung

*Langkah sistematis awal sebelum membaca gelombang EKG: verifikasi identitas dan kalibrasi, penghitungan laju jantung teratur maupun tidak teratur, serta penentuan aksis listrik jantung[^1].*

### 1. Detail Pasien & Kalibrasi EKG

Sebelum memulai interpretasi EKG, periksa enam detail wajib berikut[^1]:

| Langkah | Deskripsi |
| :--- | :--- |
| **1** | Konfirmasi bahwa **nama** pasien sesuai dengan detail yang tertera pada EKG |
| **2** | Konfirmasi bahwa **tanggal lahir** pasien sesuai dengan detail yang tertera pada EKG |
| **3** | Periksa **tanggal** pelaksanaan EKG |
| **4** | Periksa **waktu** pelaksanaan EKG |
| **5** | Periksa kalibrasi EKG (**kecepatan kertas**, biasanya **$25\text{ mm/detik}$**) |
| **6** | Periksa kalibrasi EKG (**amplitudo**, biasanya **$10\text{ mm/1 mV}$**) |

> [!tip] Kata Seya
> **Jangan pernah langsung menebak diagnosis sebelum cek 6 hal di atas!** Kalau kecepatan kertas ternyata $50\text{ mm/detik}$ atau amplitudonya bukan $10\text{ mm/1 mV}$, denyut jantung bisa terbaca bradikardia palsu dan voltase LVH bisa meleset total!

### 2. Penilaian & Menghitung Denyut Jantung

#### Rentang Denyut Jantung Normal Orang Dewasa & Asal Irama

| Klasifikasi | Denyut per menit (dpm) | Deskripsi |
| :--- | :--- | :--- |
| **Bradikardia** | **$<60$** | Dapat normal saat tidur |
| **Normal** | **$60\text{–}100$** | Irama sinus normal |
| **Takikardia** | **$>100$** | Dapat normal saat berolahraga |

**Klasifikasi irama jantung berdasarkan asal:**

* **Irama sinus:** berasal dari **nodus sinoatrial (SA)**
* **Irama atrial:** berasal dari **atrium**
* **Irama ventrikel:** berasal dari **ventrikel**[^1]

#### A. Untuk Irama Jantung Teratur

1. Hitung jumlah **kotak besar** dalam satu **interval R–R**.
2. Bagi **$300$** dengan angka tersebut[^1]:

$$\text{Denyut Jantung (dpm)} = \frac{300}{\text{Jumlah Kotak Besar dalam 1 Interval R–R}}$$

**Contoh:** Terdapat **$4$ kotak besar** dalam satu interval R–R:

![[5.39.png]]

$$300 \div 4 = 75\text{ dpm}$$

#### B. Untuk Irama Jantung Tidak Teratur

1. Hitung jumlah **kompleks QRS** pada strip irama **$6$ detik** (**$30$ kotak besar**).
2. Kalikan angka tersebut dengan **$10$** untuk mendapatkan denyut per menit[^1]:

$$\text{Denyut Jantung (dpm)} = \text{Jumlah Kompleks dalam 6 Detik (30 Kotak Besar)} \times 10$$

**Contoh:** Terdapat **$13$ kompleks** dalam $6$ detik:

![[5.40.png]]

$$13 \times 10 = 130\text{ dpm}$$

> [!tip] Kata Seya
> **Aturan praktis hitung HR:** Kalau jarak antar-R rapi (**teratur**), langsung pakai rumus **$300 \div \text{kotak besar}$**. Begitu jarak antar-R acak-acakan (**tidak teratur**, misalnya pada AFib), rumus $300$ jadi tidak akurat—wajib pindah ke metode **strip $6$ detik ($30$ kotak besar) $\times 10$**!

### 3. Sumbu Jantung (*Axis*) EKG

Untuk menentukan sumbu jantung secara cepat, periksa defleksi QRS pada **sadapan I dan aVF**[^1]:

![[5.41.png]]

| Lead I | Lead aVF | QRS Deflection / Klasifikasi | Axis |
| :--- | :--- | :--- | :--- |
| **$+$** | **$+$** | **Normal** | **$-30^\circ$ to $+90^\circ$** |
| **$+$** | **$-$** | **LAD** (*Left Axis Deviation*) | **$-30^\circ$ to $-90^\circ$** |
| **$-$** | **$+$** | **RAD** (*Right Axis Deviation*) | **$+90^\circ$ to $+180^\circ$** |
| **$-$** | **$-$** | **Extreme Axis** | **$-90^\circ$ to $-180^\circ$** |

#### Penyebab *Left Axis Deviation* (LAD) vs *Right Axis Deviation* (RAD)

| *Left Axis Deviation* (LAD) | *Right Axis Deviation* (RAD) |
| :--- | :--- |
| Can be normal if the diaphragms are raised *(e.g. ascites, pregnancy)* | Normal in children or young thin adults |
| Left ventricular hypertrophy (LVH) | Right ventricular hypertrophy (RVH) |
| Left anterior hemiblock *(see notes on heart block)* | Often due to respiratory disease |
| Inferior myocardial infarction | Pulmonary embolism (PE) |
| Hyperkalaemia | Anterolateral myocardial infarction |
| Ventricular tachycardia (VT) | Left posterior hemiblock *(rare)* |
| Paced rhythm | Septal defect |

> [!tip] Kata Seya
> **Trik jempol (*Thumb Rule*) untuk Aksis:** Bayangkan **Lead I = jempol kiri** dan **aVF = jempol kanan**.
> * Dua-duanya ke atas ($+$, $+$) $\rightarrow$ **Normal**!
> * Jempol kiri naik, kanan turun ($+$, $-$) $\rightarrow$ saling menjauh (**L**eaving = **LAD**).
> * Jempol kiri turun, kanan naik ($-$, $+$) $\rightarrow$ saling bertemu (**R**eaching = **RAD**).
> * Dua-duanya ke bawah ($-$, $-$) $\rightarrow$ **Extreme Axis** (*no man's land*)!

## Chapter 2: Interpretasi PQRST & Irama ACLS Paling Umum

*Analisis sistematis setiap gelombang, segmen, dan interval PQRST dilanjutkan ringkasan pengenalan serta tatalaksana irama darurat ACLS[^1].*

### 1. Properti Gelombang, Interval & Segmen PQRST

![[5.42.png]]

| Komponen | Deskripsi & Makna Fisiologis |
| :--- | :--- |
| **Gelombang P** | Aktivitas listrik melalui atrium; **depolarisasi atrium**; mencerminkan kontraksi atrium |
| **Kompleks QRS** *(Q **PASTI NEGATIF**; R **PASTI POSITIF**)* | Aktivitas listrik melalui ventrikel; **depolarisasi ventrikel**; mencerminkan kontraksi ventrikel |
| **Gelombang T** | **Repolarisasi ventrikel**; awal relaksasi ventrikel |
| **Interval PR** | Awal gelombang P hingga awal QRS; mencerminkan **konduksi nodus AV** |
| **Segmen PR** | Akhir gelombang P hingga awal QRS; jeda waktu antara aktivasi atrium dan ventrikel |
| **Interval ST** | Awal gelombang S hingga awal gelombang T; fase awal, lambat dari repolarisasi ventrikel |
| **Segmen ST** | Akhir gelombang S (**titik J**) hingga awal gelombang T; repolarisasi ventrikel |
| **Interval QT** | Awal QRS hingga akhir gelombang T; periode antara depolarisasi dan repolarisasi ventrikel |
| **Interval TP** | Awal gelombang T hingga akhir gelombang P; **periode inaktivitas listrik** |
| **Interval RR** | Waktu antara dua gelombang R berurutan dari QRS |

> [!tip] Kata Seya
> **Bedakan *Segmen* vs *Interval*:** **Segmen** hanyalah garis datar di antara dua gelombang (tidak mencakup gelombangnya), sedangkan **Interval** mencakup minimal satu gelombang beserta garisnya. Ingat aturan morfologi kompleks QRS: defleksi negatif pertama **Q PASTI NEGATIF**, defleksi positif **R PASTI POSITIF**, dan awal segmen ST dimulai tepat dari **titik J** (akhir gelombang S)!

### 2. Irama ACLS Paling Umum

#### A. *Sinus Rhythms*

| Rhythm | Characteristics | Treatment |
| :--- | :--- | :--- |
| **Normal Sinus Rhythm (NSR)** | Normal P-wave; normal QRS complex; normal T-wave; HR: **$60\text{–}100$ BPM** *(at rest)* | **None** |
| **Sinus Bradycardia** | Normal P-wave; normal QRS complex; normal T-wave; HR: **$<60$ BPM** *(at rest)* | **Symptomatic:** **Atropine**, **Dopamine** *(infusion)*, **Epinephrine** *(infusion)* |
| **Sinus Tachycardia** | Normal P-wave; normal QRS complex; normal T-wave; HR: **$>100$ BPM** *(at rest)* | **Reverse underlying condition**, **beta-blockers** |

![[5.43.png]]
*Normal Sinus Rhythm (NSR)[^1].*

![[5.44.png]]
*Sinus Bradycardia[^1].*

![[5.45.png]]
*Sinus Tachycardia[^1].*

#### B. *AV Blocks*

| Rhythm | Characteristics | Treatment |
| :--- | :--- | :--- |
| **1st Degree Heart Block** | Prolonged PR interval; P-wave may be buried in preceding T-wave | **Transcutaneous pacing** *(if PR interval $>400\text{ ms}$)* |
| **2nd Degree AV Block Type I** | Progressive lengthening of PR interval; QRS complex dropped eventually | **Atropine**, **Dopamine**, **Transcutaneous pacing** |
| **2nd Degree AV Block Type II** | PR interval $>0{,}20$ seconds, consistent; drops a beat ($3:1$ or $4:1$ pattern) | **Transcutaneous pacing** |
| **3rd Degree AV Block** | No P-wave and QRS wave relationship; normal P–P intervals, unrelated to QRS | **Transcutaneous pacing** |

![[5.46.png]]
*1st Degree Heart Block[^1].*

![[5.47.png]]
*2nd Degree AV Block Type I[^1].*

![[5.48.png]]
*2nd Degree AV Block Type II[^1].*

![[5.49.png]]
*3rd Degree AV Block[^1].*

#### C. *Atrial Dysrhythmias*

| Rhythm | Characteristics | Treatment |
| :--- | :--- | :--- |
| **Supraventricular Tachycardia (SVT)** | Rapid atrial rhythm, narrow QRS; HR: **$150\text{–}250$ BPM** | **Vagal maneuvers**, **Adenosine**, **synchronized cardioversion** |
| **Atrial Fibrillation (aFib)** | No P-waves before QRS complex; highly irregular HR | **Beta-blockers**, **$\text{Ca}^{++}$ channel blockers**, **Digoxin**, **synchronized cardioversion** |
| **Atrial Flutter** | Saw-toothed flutter appearance; multiple P-waves per QRS complex | **Synchronized cardioversion**, **beta-blockers**, **$\text{Ca}^{++}$ channel blockers**, **Digoxin** |

![[5.50.png]]
*Supraventricular Tachycardia (SVT)[^1].*

![[5.51.png]]
*Atrial Fibrillation (aFib)[^1].*

![[5.52.png]]
*Atrial Flutter[^1].*

#### D. *Ventricular Dysrhythmias*

| Rhythm | Characteristics | Treatment |
| :--- | :--- | :--- |
| **Ventricular Tachycardia (vTach)** | Abnormal wide QRS complex; no P-waves; HR: **$>100$ BPM**; risk of deterioration to vFib | **Defibrillation** |
| **Pulseless Ventricular Fibrillation (vFib)** | Chaotic, disorganized wave pattern; no palpable pulse | **Defibrillation**, **epinephrine**, **amiodarone**, **lidocaine HCl** |

![[5.53.png]]
*Ventricular Tachycardia (vTach)[^1].*

![[5.54.png]]
*Pulseless Ventricular Fibrillation (vFib)[^1].*

> [!tip] Kata Seya
> **Bedakan tegas *Synchronized Cardioversion* vs *Defibrillation* di algoritma ACLS!**
> * Untuk takiaritmia yang masih punya QRS terorganisasi (**SVT, aFib, Atrial Flutter**), gunakan ***synchronized cardioversion*** (energi disinkronkan dengan puncak R).
> * Untuk **pulseless vFib** dan **vTach** yang mengancam henti jantung, lakukan ***defibrillation*** segera (ditambah **epinephrine, amiodarone, lidocaine HCl** pada pulseless vFib)!

**Jangkar Klinis Pembacaan EKG:**  
- **6 Cek Awal** → Nama, tanggal lahir, tanggal, waktu, kecepatan **$25\text{ mm/detik}$**, amplitudo **$10\text{ mm/1 mV}$**.  
- **Hitung HR** → Teratur ($300 \div \text{kotak besar R–R}$); Tidak teratur ($\text{jumlah kompleks 6 detik / 30 kotak besar} \times 10$).  
- **Aksis (I & aVF)** → $(+,+)$ Normal; $(+,-)$ LAD; $(-,+)$ RAD; $(-,-)$ Extreme Axis.  
- **Terapi ACLS Inti** → Sinus bradikardia simptomatik (**atropine/dopamine/epinephrine**); Blok AV tipe II & derajat 3 (**transcutaneous pacing**); SVT (**vagal, adenosine, synchronized cardioversion**); Pulseless vFib (**defibrillation, epinephrine, amiodarone, lidocaine HCl**)[^1].

---

> [!redflag] Red Flag Klinis · EKG Gawat Darurat
> - **STEMI:** elevasi segmen ST baru pada $\ge 2$ sadapan berdekatan (*contiguous leads*) — segera aktifkan jalur reperfusi (PCI primer / fibrinolisis).
> - **Aritmia mengancam nyawa:** **VF, VT tanpa nadi, asistol, PEA** (segera RJP/defibrilasi sesuai algoritma ACLS), **AV blok derajat III (total)**, serta **hiperkalemia berat** (gelombang T tinggi runcing → QRS melebar → *sine wave*).

> [!recall] Active Recall · Cek Ingatan
> Bagaimana cara cepat menentukan **irama sinus normal** pada strip EKG?
> - (1) Setiap gelombang **P diikuti kompleks QRS** dengan rasio 1:1, (2) gelombang **P positif di sadapan I, II, aVF dan negatif di aVR**, (3) interval **PR reguler (0,12–0,20 detik)**, serta (4) laju jantung **60–100 kali/menit**.

> [!related] Lanjut & Tautan Terkait
> - Hubungkan dengan **Pemeriksaan Toraks Anterior & Jantung** untuk korelasi auskultasi dan hemodinamik.
> - Tinjau **Antiemetik** terkait risiko pemanjangan interval QT (*torsades de pointes*).

## REFERENCES
[^1]: Catatan Klinis Pembacaan Sistematis EKG & Algoritma Irama ACLS.