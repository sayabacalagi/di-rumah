---
title: Farmakokinetika dan Farmakodinamika
authors:
  - Anonim
section_editors:
  - "Katzung's Basic & Clinical Pharmacology (12th Ed, Ch. 1), Lippincott's Illustrated Reviews: Pharmacology (5th Ed, Ch. 1), & Pharmacology Made Incredibly Easy! (Ch. 1)"
quiz: Farmakokinetika dan Farmakodinamika Pre-postest
topic_last_updated: 2026-12-19
tags:
  - farmakologi
  - konsep-dasar
  - preklinik
---

> [!tldr] Ringkasan 30 Detik
> - **ADME** (Absorpsi, Distribusi, Metabolisme, Eliminasi) menentukan konsentrasi obat di plasma dan mula/durasi kerja.
> - Mayoritas obat masuk lewat **difusi pasif** (bentuk tidak terionisasi / larut lemak); rasio ionisasinya mengikuti **Henderson-Hasselbalch**.
> - **Eliminasi orde pertama** memiliki $t_{1/2}$ konstan dan mencapai *steady state* ($C_{ss}$) dalam **4–5 waktu paruh**, sedangkan **orde nol** rawan toksisitas karena enzim jenuh.

## Chapter 1: Kinetika
 
*Alur empat tahap farmakokinetika (ADME) yang menentukan mula kerja, intensitas, dan durasi efek obat[^1].*

![[2.2.png|Alur empat tahap farmakokinetika (ADME)|Fokus: hubungan absorpsi, distribusi, metabolisme, dan eliminasi terhadap kadar obat di sirkulasi sistemik]]

### Absorpsi & Bioavailabilitas
Absorpsi adalah perpindahan obat dari lokasi pemberian ke sirkulasi sistemik melalui empat mekanisme transpor membran: 

![[2.13.png]]

1. **Difusi pasif** (terbanyak, tanpa ATP, tidak dapat jenuh, mengikuti **Hukum Fick**)
2. **Difusi terfasilitasi** (butuh protein pembawa tanpa ATP, dapat jenuh)
3. **Transpor aktif** (butuh ATP, melawan gradien konsentrasi, selektif & kompetitif)
4. **Endositosis/eksositosis** (untuk molekul sangat besar seperti vitamin $\text{B}_{12}$ atau sekresi neurotransmiter)[^1][^2][^3].

> [!tip] Kata Seya  
> Hm... JADI mayoritas obat lewat difusi pasif. Kalau masi bingung, tanya tiga hal saja: butuh ATP? bisa jenuh? melawan gradien? Dari situ biasanya sudah kebeda.

$$\text{Fluks Difusi Pasif} = (C_1 - C_2) \times \frac{\text{Luas Permukaan} \times \text{Koefisien Permeabilitas}}{\text{Ketebalan Membran}}$$

Sebagian besar obat adalah **asam lemah** ($HA \rightleftharpoons H^+ + A^-$) atau **basa lemah** ($BH^+ \rightleftharpoons B + H^+$)[^1][^3]. Karena hanya bentuk **tidak bermuatan (netral)** yang larut lemak dan mudah menembus membran sel, perbandingan bentuk terprotonasi terhadap tidak terprotonasi ditentukan oleh **Persamaan Henderson-Hasselbalch**[^1][^3]:

$$\log \frac{[\text{Terprotonasi}]}{[\text{Tidak Terprotonasi}]} = pK_a - \text{pH}$$

![[2.3.png]]

* Bila $\text{pH} < pK_a$: bentuk terprotonasi ($HA$ dan $BH^+$) mendominasi → **asam lemah** mudah diserap pada lingkungan asam[^1][^3].
* Bila $\text{pH} > pK_a$: bentuk tidak terprotonasi ($A^-$ dan $B$) mendominasi → **basa lemah** mudah diserap pada lingkungan basa[^1][^3].

> [!tip] Kata Seya  
> Henderson-Hasselbalch intinya: **asam lemah diserap di asam, basa lemah di basa**.

Faktor penentu absorpsi lainnya mencakup:

1. Aliran darah
	1. Usus jauh lebih kaya darah daripada lambung
	2. Syok menurunkan absorpsi SC
2. Luas permukaan 
	1. Mikrovili usus ~1.000 kali lebih luas daripada lambung
3. Waktu kontak
	1. Diare menurunkan absorpsi
	2. Makanan berlemak memperlambat pengosongan lambung
4. Pompa efluks **P-glikoprotein (MDR1)** yang memompa obat kembali ke lumen usus atau keluar dari kapiler otak[^1][^2][^3].


![[2.4.png]]


> [!tip] Kata Seya  
> Jadi, P-gp itu seperti **"satpam" yang bekerja di banyak pos**—usus, otak, hati, ginjal, plasenta. Tugasnya **membuang zat asing**. 

**Bioavailabilitas ($F$)** adalah fraksi obat tidak berubah yang mencapai sirkulasi sistemik, dibandingkan terhadap rute IV ($F = 100\%$) melalui *Area Under the Curve* (AUC)[^1]:

$$\text{Bioavailabilitas } (F) = \frac{\text{AUC}_{\text{oral}}}{\text{AUC}_{\text{IV}}} \times 100\%$$

![[2.5.png]]

Bioavailabilitas oral sangat ditekan oleh **metabolisme lintas pertama (*first-pass hepatic metabolism*)** saat obat melewati vena porta menuju hati—contohnya >90% nitrogliserin hancur pada lintas pertama sehingga harus diberikan secara sublingual[^1][^2].

> [!tip] Kata Seya  
> Inti bioavailability cuma satu: **berapa fraksi obat yang benar-benar sampai ke sirkulasi sistemik**. IV = 100%. Oral bisa turun karena first-pass di hati.

> [!recall] Active Recall · Cek Ingatan
> Bagaimana cara cepat membedakan **difusi pasif**, **difusi terfasilitasi**, dan **transpor aktif**?
> - **Difusi pasif:** tanpa ATP, tidak jenuh, searah gradien.
> - **Difusi terfasilitasi:** butuh *carrier* (bisa jenuh), tanpa ATP, searah gradien.
> - **Transpor aktif:** butuh ATP, bisa jenuh, melawan gradien konsentrasi.

### Distribusi & Volume Distribusi ($V_d$)

![[2.6.png]]

Setelah masuk plasma, obat meninggalkan pembuluh darah secara reversibel menuju cairan interstisial dan sel jaringan. Distribusi ini dipengaruhi oleh:

- **Aliran darah** — otak, hati, dan ginjal paling cepat menerima obat.
- **Permeabilitas kapiler** — kapiler hati berfenestrasi lebar, sedangkan kapiler otak membentuk _tight junctions_ sebagai **sawar darah–otak / BBB**.
- **Hidrofobisitas** obat.
- **Ikatan protein plasma**[^1][^2].

**Albumin plasma** bertindak sebagai situs ikatan inert (_inert binding site_) atau reservoir. Hanya **fraksi obat bebas (tidak terikat)** yang aktif secara farmakologis dan dapat berdifusi[^1][^2][^3].

> [!tip] Kata Seya  
> Albumin itu seperti “parkiran sementara”, bukan tempat kerja obat. Kalau kamu paham bahwa hanya fraksi bebas yang bisa berdifusi dan mencapai jaringan.

Luas penyebaran obat diukur dengan **Volume Distribusi Semu ($V_d$)**[^1]:

$$V_d = \frac{\text{Dosis Obat dalam Tubuh}}{C_0}$$

> [!tip] Kata Seya  
> $V_d$​ itu **bukan volume tubuh yang sebenarnya**, melainkan volume semu. Angka besar bukan berarti obat benar-benar memenuhi seluruh tubuh; bisa jadi obat banyak masuk jaringan atau banyak terikat di luar plasma.  
> - **$V_d$ kecil** → Obat banyak di plasma
> - **$V_d$​ besar** → Obat banyak menyebar ke jaringan.

![[2.7.png]]

| Di mana obat banyak berada | Obat seperti apa?                                                            | Contoh             | Perkiraan $V_d$       |
| :------------------------- | :--------------------------------------------------------------------------- | :----------------- | :-------------------- |
| **Plasma saja**            | Molekul **besar** atau **banyak terikat protein plasma**                     | **Heparin**        | $\approx 4\text{ L}$  |
| **Cairan ekstraseluler**   | Molekul **kecil tapi hidrofilik**; bisa keluar kapiler, tapi sulit masuk sel | **Aminoglikosida** | $\approx 14\text{ L}$ |
| **Total air tubuh**        | Molekul **kecil dan hidrofobik**; bebas masuk sel                            | **Etanol**         | $\approx 42\text{ L}$ |

> [!tip] Kata Seya
> Cara gampang mengingatnya: **makin kecil dan makin larut lemak → makin besar $V_d$**. Heparin kecil $V_d$ karena besar dan banyak terikat protein; etanol besar $V_d$ karena kecil dan larut lemak. Aminoglikosida di tengah karena kecil tetapi suka air[^1].

**Pola inti:**  
- $V_d$ kecil → obat banyak di plasma.  
- $V_d$ sedang → obat menyebar ke cairan ekstraseluler.  
- $V_d$ besar → obat menyebar ke seluruh air tubuh/jaringan.

### Metabolisme (Biotransformasi)

![[2.8.png]]

Ginjal sulit membuang obat **lipofilik** karena obat tersebut mudah direabsorpsi kembali di tubulus distal. Karena itu, hati mengubahnya menjadi **metabolit polar (larut air)** melalui dua fase[^1][^2].

#### Fase I — Oksidasi, Reduksi, Hidrolisis

Reaksi Fase I memunculkan gugus polar seperti $-\text{OH}$ dan $-\text{NH}_2$. Reaksi ini dapat **menginaktivasi** obat atau justru **mengaktifkan *prodrug***, misalnya:

- **Kodein** → diaktifkan oleh **CYP2D6**
- **Klopidogrel** → diaktifkan oleh **CYP2C19**[^1][^2]

Mayoritas reaksi Fase I dikatalisis oleh superfamili **Sitokrom P450 (CYP)**, dengan empat isoenzim terbesar:

- **CYP3A4/5** — 36%
- **CYP2D6** — 19%
- **CYP2C8/9** — 16%
- **CYP1A2** — 11%[^1]

![[2.9.png]]

> [!tip] Kata Seya
> **CYP adalah enzim utama metabolisme obat** dan **inducer mempercepat, inhibitor memperlambat**. Persentase isoenzim bisa dibaca sebagai gambaran bahwa CYP3A4/5 paling dominan.

| Jenis | Efek | Contoh |
| :--- | :--- | :--- |
| **CYP Inducers** | Mempercepat metabolisme → kadar obat lain **turun** / terapi gagal | Rifampin, fenobarbital, karbamazepin, fenitoin[^1] |
| **CYP Inhibitors** | Menghambat metabolisme → kadar obat lain **melonjak** / toksik | Eritromisin, ketokonazol, ritonavir, omeprazol, simetidin, **jus grapefruit**[^1][^2] |

> [!tip] Kata Seya
> Jangan ketuker saat ujian, lihat arah kadarnya: turun berarti induksi, naik berarti inhibisi.

### Fase II — Konjugasi

Bayangkan **Fase I** sudah membuat obat sedikit lebih polar. Kalau masih belum cukup, **Fase II** menempelkan gugus tambahan ke obat/metabolitnya.

**Konjugasi = “menempelkan gugus polar”** supaya obat makin **larut air** dan lebih mudah dibuang lewat ginjal/empedu.

> [!tip] Kata Seya
> Hm... “polar” itu simpelnya **suka air**, heii. Bukan berarti bermuatan listrik penuh, tapi distribusi elektronnya tidak merata sehingga ia **lebih mudah larut air dan susah menembus membran lemak**.

**Gugus yang sering ditempel:**

| Gugus                                 | Enzim           | Donor            | Contoh Obat                            |
| :------------------------------------ | :-------------- | :--------------- | :------------------------------------- |
| **Glukuronat** → glukuronidasi        | **UGT**         | UDPGA            | Parasetamol, morfin, NSAID             |
| **Sulfat** → sulfasi                  | **SULT**        | PAPS             | Siprofloksasin, doksorubisin           |
| **Asetat** → asetilasi                | **NAT**         | Asetil-CoA       | Isoniazid, hidralazin, sulfonamid      |
| **Asam amino** → konjugasi asam amino | Asiltransferase | Asam amino aktif | Asam salisilat, asam benzoat, valproat |

**Catatan singkat tiap jalur:**

- **Glukuronidasi** — jalur **paling utama dan serba bisa**; UGT punya banyak isoform dengan substrat luas.
- **Sulfasi** — enzim SULT; kapasitas terbatas (PAPS terbatas), mudah jenuh.
- **Asetilasi** — enzim **NAT2 yang polimorfik** (cepat/lambat asetilator); penting untuk isoniazid dan hidralazin.
- **Konjugasi asam amino** — khas untuk **obat asam karboksilat**; glisin paling sering dipakai.

Hasilnya umumnya **sangat polar dan inaktif** — efek obat hilang[^1].

> **Pengecualian:** ***morphine-6-glucuronide*** justru **lebih poten** daripada morfin[^1].

**Glukuronidasi** adalah jalur paling utama. Pada **neonatus**, enzim glukuronidasi belum matang. Jadi kalau diberi **kloramfenikol**, obat tidak cukup dibuang → menumpuk → ***gray baby syndrome***[^1].

### Kinetika Eliminasi & Saturasi Enzim
Setelah obat masuk dan dimetabolisme, pertanyaan berikutnya adalah: **seberapa cepat tubuh membuang obat per satuan waktu?**[^1] Jawabannya bergantung pada satu kondisi kunci—apakah **enzim metabolisme masih longgar (belum jenuh)** atau **sudah penuh (jenuh)**[^1]. Dalam farmakologi, hubungan antara kadar obat (substrat) dan kecepatan kerja enzim ini dijelaskan oleh model matematika **Michaelis–Menten**[^1].

1. **Saat Enzim Belum Jenuh → Kinetika Orde Pertama (*Linear*):**
   Pada sebagian besar obat dengan dosis terapi biasa, konsentrasi obat jauh di bawah kapasitas enzim ($[C] \ll K_m$), sehingga masih banyak sisi aktif enzim yang kosong[^1]. Akibatnya, makin tinggi kadar obat, makin cepat pula tubuh membuangnya—yang dibuang per satuan waktu adalah **fraksi tetap** (misalnya selalu berkurang 50% setiap satu waktu paruh $t_{1/2}$)[^1].
2. **Saat Enzim Sudah Jenuh → Kinetika Orde Nol (*Non-Linear*):**
   Pada obat tertentu yang diberikan dalam dosis besar, kadar obat jauh melampaui $K_m$ ($[C] \gg K_m$) sehingga seluruh sisi aktif enzim penuh dan bekerja mentok di kecepatan maksimal ($V_{\max}$)[^1]. Akibatnya, berapapun dosisnya ditambah, kecepatan pembuangan tidak bisa naik lagi—tubuh hanya membuang **jumlah tetap** per satuan waktu[^1].

| Parameter | Enzim Belum Jenuh (Orde Pertama) | Enzim Sudah Jenuh (Orde Nol) |
| :--- | :--- | :--- |
| **Kondisi sisi aktif enzim** | Masih ada ruang kosong | Semua sisi aktif sudah terisi penuh |
| **Kecepatan eliminasi** | Naik sebanding dengan kadar obat | Mentok di $V_{\max}$ (konstan, tidak bisa naik lagi) |
| **Yang dibuang per waktu** | **Fraksi tetap** (mis. 50% tiap $t_{1/2}$) | **Jumlah tetap** (mis. sekian mg/jam) |
| **Posisi Michaelis–Menten** | $[C] \ll K_m$ | $[C] \gg K_m$ |
| **Contoh klinis** | Sebagian besar obat dosis terapi | **Phenytoin, Etanol, Aspirin dosis tinggi**[^1] |

> [!tip] Kata Seya
> **Analogi Lift Biar Langsung Paham:**
> * **Belum jenuh (Orde 1)** = lift masih longgar → makin banyak orang antre, makin banyak yang langsung terangkut.
> * **Sudah jenuh (Orde 0)** = lift sudah penuh sesak → mau ditambah berapa orang pun, yang terangkut per trip tetap segitu-segitu saja ($V_{\max}$).
>
> **Kenapa ini bahaya di klinik?** Pada obat **orde nol**, menaikkan dosis sedikit saja bisa membuat obat langsung menumpuk dan memicu **toksisitas berat** karena tubuh tidak sanggup membuang lebih cepat[^1]. Ingat jembatan keledai **PEA**: **P**henytoin, **E**tanol, **A**spirin dosis tinggi!

![[2.10.png]]

### Eliminasi Ginjal & Prinsip *Ion Trapping*
Setelah hati mengubah obat menjadi lebih polar, **ginjal** menjadi pintu keluar utama melalui tiga tahap berurutan di nefron[^1]:

![[2.11.png]]

1. **Filtrasi glomerulus:** Hanya **fraksi obat bebas** (tidak terikat protein plasma) yang bisa melewati saringan glomerulus masuk ke filtrat[^1].
2. **Sekresi aktif tubulus proksimal:** Sisa obat dipompa aktif masuk ke lumen tubulus lewat sistem pembawa anion/kation yang dapat saling berkompetisi (contoh: **probenesid**)[^1].
3. **Reabsorpsi pasif tubulus distal:** Di ujung tubulus, obat yang masih bersifat **lipofilik / tidak bermuatan (netral)** bisa bocor kembali ke darah[^1].

Dari tahap ke-3 inilah lahir strategi penyelamat nyawa pada kasus overdosis yang disebut ***ion trapping*** (penjebakan ion)[^1][^3]. Caranya sederhana: **ubah pH urin** agar obat di dalam tubulus berubah menjadi bentuk **bermuatan (terionisasi)** sehingga tidak bisa direabsorpsi balik dan terpaksa terbuang lewat urin[^1][^3].

| Kasus Overdosis | Tindakan Manipulasi pH Urin | Mekanisme *Ion Trapping* | Contoh Obat |
| :--- | :--- | :--- | :--- |
| **Asam lemah** | Berikan **Natrium bikarbonat** (*alkalinisasi urin*) | Di urin basa, asam lemah terionisasi menjadi $A^-$ (bermuatan) → gagal direabsorpsi → cepat keluar | Fenobarbital, aspirin[^1][^3] |
| **Basa lemah** | Berikan **Amonium klorida ($\text{NH}_4\text{Cl}$)** (*asidifikasi urin*) | Di urin asam, basa lemah terprotonasi menjadi $BH^+$ (bermuatan) → gagal direabsorpsi → cepat keluar | Amfetamin, metamfetamin[^1][^3] |

![[2.14.png]]
*Mekanisme ion trapping pada overdosis metamfetamin: bentuk netralnya bisa bolak-balik menembus sel nefron, tetapi begitu masuk urin yang asam ($\text{pH } 6{,}0$), ia langsung "terjebak" menjadi bentuk bermuatan ($\text{R-NH}_3^+$) dan terbuang lewat urin[^3].*

> [!tip] Kata Seya
> **Kunci *Ion Trapping*:** Obat yang **bermuatan** tidak bisa menembus membran lemak, jadi ia terjebak di urin dan terbuang.
> * **Overdosis Asam lemah** → buat urin **Basa**.
> * **Overdosis Basa lemah** → buat urin **Asam**.

### Optimasi Dosis & *Steady State* ($C_{ss}$)
Sekarang kita sudah paham bagaimana obat masuk, menyebar, dan keluar. Lalu, bagaimana dokter menghitung dosis agar kadar obat tetap aman di zona terapeutik? Bayangkan tubuh manusia seperti sebuah **tangki air**:
* **$V_d$ (Volume Distribusi)** = seberapa besar ukuran tangki (luas penyebaran obat ke jaringan).
* **$CL$ (Klirens)** = seberapa kencang pompa pembuangan (kecepatan tubuh membersihkan obat).
* **$t_{1/2}$ (Waktu Paruh)** = berapa lama waktu yang dibutuhkan hingga kadar obat turun setengahnya.
* **$F$ (Bioavailabilitas)** = fraksi obat yang benar-benar masuk ke sirkulasi (rute IV = $100\%$).

Dari keempat variabel itu, lahirlah **tiga rumus inti** untuk merancang dosis[^1]:

$$t_{1/2} = \frac{0{,}693 \times V_d}{CL}$$

$$\text{Dosis Muatan (Loading Dose)} = \frac{V_d \times C_{ss\text{ target}}}{F}$$

$$\text{Laju Dosis Rumatan (Maintenance Dose)} = \frac{C_{ss\text{ target}} \times CL}{F}$$

![[2.16.png]]

> [!tip] Kata Seya
> **Biar Nggak Sekadar Hafal Rumus, Ingat Fungsi Klinisnya:**
> * **Loading dose ditentukan oleh $V_d$** → *"Seberapa besar tangki yang harus langsung diisi penuh?"* (penting pada kondisi gawat darurat, obesitas/edema, atau pertimbangan dialisis).
> * **Maintenance dose ditentukan oleh $CL$** → *"Seberapa cepat obat terbuang sehingga harus diganti?"* (penting saat menyesuaikan dosis pada pasien gangguan ginjal/hati).
> * **Interval dosis & waktu *steady state* ditentukan oleh $t_{1/2}$** → *"Berapa lama obat bertahan di tubuh?"* (menentukan waktu menuju $C_{ss}$ dan waktu tunggu/*washout*).

#### Mengatur Regimen Menuju *Steady State* ($C_{ss}$)
Pada terapi berulang, obat akan terus terakumulasi hingga mencapai titik keseimbangan yang disebut ***steady state* ($C_{ss}$)**—yakni saat **laju obat masuk sama persis dengan laju obat keluar** (*rate in = rate out*)[^1]. Untuk mencapainya, dokter dapat memilih infus kontinu atau pemberian berulang dengan interval tetap (*fixed-dose/fixed-time*)[^1]:

![[2.12.png]]

| Regimen & Kurva | Bentuk Kurva Kadar Plasma | Kelebihan & Konsekuensi Klinis |
| :--- | :--- | :--- |
| **Grafik A — Infus IV Kontinu (Kurva A)** | Naik mulus lalu mendatar stabil di $C_{ss}$ | Tanpa fluktuasi puncak–lembah; ideal di ruang rawat intensif atau untuk obat berindeks terapeutik sempit[^1]. |
| **Grafik A — Injeksi IV 2×/hari (Kurva B)** | Osilasi tajam dengan amplitudo kecil | Puncak lebih aman (risiko toksik lebih rendah) dan lembah lebih terjaga dibanding 1×/hari[^1]. |
| **Grafik A — Injeksi IV 1×/hari (Kurva C)** | Osilasi tajam dengan amplitudo besar | Lebih praktis, tetapi puncak tinggi rawan efek samping dan lembah rendah rawan gagal terapi[^1]. |
| **Grafik B — Oral Berulang** | Osilasi lebih landai menuju $C_{ss}$ | Paling nyaman untuk rawat jalan; bentuk kurva dipengaruhi laju absorpsi saluran cerna sekaligus laju eliminasi[^1]. |

> [!tip] Kata Seya
> **Kenapa dosis harian sering dibagi (misal 2× atau 3× sehari) padahal total dosisnya sama?**
> Bukan supaya *steady state* lebih cepat tercapai—waktu menuju $C_{ss}$ tetap hanya ditentukan oleh $t_{1/2}$! Pembagian dosis bertujuan **memperkecil ayunan puncak–lembah** agar kadar obat tidak melonjak ke zona toksik saat puncak dan tidak jatuh ke bawah batas efektif saat lembah[^1].

![[2.15.png]]

Dua jebakan ujian yang paling sering keluar di akhir bab kinetika[^1]:
* **Infus dipercepat $\neq$ *steady state* lebih cepat:** $C_{ss}$ selalu tercapai dalam **$4\text{–}5 \times t_{1/2}$** ($90\%$ dalam $3{,}3 \times t_{1/2}$). Menggandakan kecepatan infus hanya **menggandakan ketinggian kadar $C_{ss}$**, bukan mempercepat waktunya[^1].
* **Ingat PEA untuk Orde Nol:** **P**henytoin, **E**tanol, dan **A**spirin dosis tinggi mengalami kejenuhan enzim sehingga rawan toksisitas mendadak[^1].

## Chapter 2: Dinamika

Obat **tidak pernah menciptakan fungsi sel yang benar-benar baru**. Obat hanya **memodifikasi laju fungsi seluler** yang sudah ada dengan mengikat **reseptor** dan memicu mekanisme efektor[^2][^3].

![[2.18.png]]

Dalam **model dua keadaan konformasi**, reseptor berada dalam kesetimbangan antara bentuk **inaktif ($R_i$)** dan **aktif ($R_a$)**. Sebagian kecil reseptor tetap aktif secara spontan — disebut **aktivitas konstitutif**[^3].

![[2.17.png]]

| Tipe Ligan / Obat | Afinitas Reseptor | Aktivitas Intrinsik | Efek Klinis & Contoh |
| :--- | :--- | :--- | :--- |
| **Agonis penuh** | Sangat tinggi ke $R_a$ | Penuh (maksimal) | Menggeser hampir semua reseptor ke $R_a$; respons 100%[^2][^3] |
| **Agonis parsial** | Sedang ke $R_a$ & $R_i$ | Rendah (submaksimal) | Tidak mencapai respons maksimal meski dosis tinggi; bisa bertindak seperti antagonis bila ada agonis penuh (contoh: **pindolol**)[^3] |
| **Antagonis kompetitif** | Sama ke $R_a$ & $R_i$ (reversibel) | Nol | Menghalangi agonis secara reversibel; **dapat diatasi** dengan menaikkan dosis agonis (contoh: **atropin**)[^2][^3] |
| **Antagonis non-kompetitif** | Sangat kuat / ireversibel / alosterik | Nol | Memblokade agonis dan **tidak dapat diatasi** dengan menambah dosis agonis[^2][^3] |
| **Agonis terbalik** | Sangat tinggi ke $R_i$ | Negatif | Menurunkan aktivitas konstitutif; efek berlawanan dari agonis (contoh: pada reseptor $\text{GABA}_A$)[^3] |
| **Modulator alosterik** | Situs terpisah (alosterik) | Memodulasi agonis | Memperkuat (*activator*) atau menghambat (*inhibitor*) kerja agonis tanpa merebut situs aktif utama[^3] |


> [!tip] Kata Seya
> Tenang, tabel ini tidak perlu dihafal sebagai enam baris kering. Pegang **tiga sumbu**:
> 1. **Afinitas** — seberapa kuat obat menempel.
> 2. **Aktivitas intrinsik** — setelah menempel, seberapa besar efek yang dipicu.
> 3. **Reversibilitas** — apakah antagonis bisa “digeser” dengan menaikkan dosis agonis.
>
> Kalau tiga sumbu ini kebayang, agonis penuh/parsial dan antagonis kompetitif/non-kompetitif akan lebih mudah dibedakan.

![[2.1.png]]

Pada **kurva dosis–respons**, bedakan dua parameter yang sering tertukar:

- **Potensi (*potency*)** — seberapa **kecil dosis** yang dibutuhkan untuk mencapai efek tertentu.
- **Efikasi (*efficacy*)** — **puncak efek maksimal** yang mampu dihasilkan obat[^2].

> [!tip] Kata Seya
>  - **Potensi = “butuh berapa banyak obat?”**
>  - **Efikasi = “seberapa tinggi efeknya?”**. 
>  - Kurva bergeser ke kiri biasanya soal potensi; puncak kurva soal efikasi.

Batas keamanan obat dinyatakan dengan **Indeks Terapeutik (*margin of safety*)**, yaitu jarak antara dosis efektif pada 50% populasi dan dosis toksik/letal. Obat dengan **indeks terapeutik sempit** seperti **digoksin, warfarin, dan siklosporin** wajib dipantau kadar plasmanya secara ketat[^1][^2].

> [!tip] Kata Seya
> Indeks terapeutik sempit bukan untuk dihafal sebagai daftar, tapi untuk dipahami konsekuensinya: **jarak antara “mujarab” dan “toksik” tipis**, sehingga dosis harus hati-hati dan kadar obat perlu dipantau. Ingat contoh **digoksin, warfarin, siklosporin** sebagai trio yang sering muncul.

**Jangkar preklinik:**  
- Obat = **modulator fungsi sel**, bukan pencipta fungsi baru.  
- Reseptor punya **$R_i$ dan $R_a$**; agonis menggeser ke $R_a$, agonis terbalik ke $R_i$.  
- **Potensi = dosis**, **efikasi = puncak efek**.  
- **TI sempit = pantau kadar obat**[^1][^2][^3].

---

> [!related] Lanjut & Tautan Terkait
> - Lanjutkan ke **Pengantar Farmakologi** untuk fondasi reseptor & kurva dosis-respons.
> - Terapkan konsep ADME pada **Antihipertensive** (pilihan golongan RAAS, CCB, & diuretik).
> - Uji pemahaman lewat **Posttest Farmakokinetika dan Farmakodinamika** di akhir sesi.

## REFERENCES
[^1]: Harvey RA, Clark MA, Finkel R, Rey JA, Whalen K. *Lippincott's Illustrated Reviews: Pharmacology*. 5th ed. Philadelphia: Wolters Kluwer / Lippincott Williams & Wilkins; 2012:1–24.
[^2]: *Pharmacology Made Incredibly Easy!*. Incredibly Easy Series. Philadelphia: Wolters Kluwer / Lippincott Williams & Wilkins; Chapter 1: Fundamentals of Nursing Pharmacology:17–45.
[^3]: Katzung BG, Masters SB, Trevor AJ. *Basic & Clinical Pharmacology*. 12th ed. New York: McGraw-Hill Medical; 2012:1–13.