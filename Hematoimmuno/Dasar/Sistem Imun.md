---
title: "Introduction to the Immune System"
authors:
  - "Lazuardi Akbar, dr."
section_editors:
  - "Harrison's Principles of Internal Medicine, 20th Ed (Chapter 342)"
literature_review_current_through: "2026-11"
topic_last_updated: "2026-11-30"
tags:
  - hematoimunologi
  - penyakit-dalam
  - harrisons-20th
  - imunologi-dasar
  - uptodate-style
---
## INTRODUCTION
Sistem imun manusia bekerja melalui dua lini pertahanan yang saling terintegrasi untuk mengenali serta mengeliminasi patogen, sel terinfeksi virus, maupun sel ganas tanpa merusak jaringan tubuh sendiri (*self-tolerance*): **sistem imun bawaan (*innate immune system*)** yang merespons cepat dan nonspesifik tanpa memori imunologis, serta **sistem imun adaptif (*adaptive immune system*)** yang diperantarai oleh limfosit T dan B dengan spesifisitas antigen tinggi serta **memori imunologis** setelah paparan awal (*immunologic priming*).

---

## SUMMARY AND RECOMMENDATIONS

> [!abstract] Ringkasan Poin Klinis & Imunologis Utama (Gaya UpToDate)
> * **Jembatan Imunitas Bawaan & Adaptif (*Dendritic Cells*):** **Sel dendritik (DC)** merupakan *antigen-presenting cell* (APC) paling poten. Aktivasi *Pattern Recognition Receptors* (PRRs) seperti **Toll-like receptors (TLRs)** pada DC meningkatkan ekspresi MHC kelas II serta molekul ko-stimulator **B7-1 (CD80)** dan **B7-2 (CD86)**, sekaligus menentukan arah diferensiasi sel T helper melalui profil sitokin (misalnya **IL-12** dari DC mieloid memicu respons **$\text{T}_\text{H}1$**, sedangkan **IFN-$\alpha$** dari DC plasmasitoid mengarahkan respons **$\text{T}_\text{H}2$**).
> * **Syarat Aktivasi vs. Anergi Sel T:** Pengenalan peptida-MHC oleh kompleks **TCR–CD3** saja tidak cukup untuk mengaktivasi sel T naif; diperlukan sinyal kedua melalui ikatan **CD28** (pada sel T) dengan **CD80/CD86** (pada APC). Ketiadaan sinyal CD28 atau aktivasi reseptor inhibitorik **CTLA-4 (CD152)** dan **PD-1 (CD279)** memicu **anergi** atau *T cell exhaustion*—menjadi target utama imunoterapi *checkpoint inhibitor* pada keganasan dan infeksi kronis.
> * **Persentasi Antigen MHC Kelas I vs. II:** Antigen endogen sitosolik (misalnya virus) diproses oleh proteasom dan ditranspor via protein **TAP** menuju retikulum endoplasma untuk disajikan oleh **MHC kelas I** kepada **sel T sitotoksik $\text{CD8}^+$**. Antigen eksogen yang difagositosis/diendositosis diproses dalam vesikel terasidifikasi dan disajikan oleh **MHC kelas II** kepada **sel T helper $\text{CD4}^+$**.
> * **Aktivasi Komplemen & Kerentanan Infeksi:** Ketiga jalur inisiasi komplemen (jalur klasik via kompleks imun **C1q**, jalur lektin via **MBL–MASP**, dan jalur alternatif via **C3 langsung**) bermuara pada pembelahan C3 dan pembentukan **Membrane Attack Complex (C5b–C9)**. Defisiensi komponen komplemen awal (**C1, C2, C4**) memicu sindrom kompleks imun menyerupai SLE, sedangkan defisiensi komponen terminal (**C5–C9**) atau properdin memicu kerentanan infeksi ***Neisseria* berulang**.
> * **Korelasi Klinis Defek Imun:** Defek imunitas seluler (sel T) memicu infeksi virus, mikobakteria, dan jamur; defisiensi antibodi (sel B) memicu infeksi bakteri berkapsul berulang (*S. pneumoniae*, *H. influenzae*); disfungsi fagosit memicu infeksi kulit berulang (*Staphylococcus aureus*).

---

## THE INNATE IMMUNE SYSTEM

Sistem imun bawaan mencakup sawar epitel, peptida antimikroba ($\alpha$- dan $\beta$-defensin, katelin, granulisin, protein surfaktan kolektin), sel efektor (makrofag, sel dendritik, sel NK, sel NK-T, neutrofil, eosinofil, basofil, sel mast), sistem komplemen, dan sitokin.

### 1. Pattern Recognition Receptors (PRRs) & Inflamasom
PRR mengenali pola molekuler patogen yang terkonservasi (*pathogen-associated molecular patterns* / **PAMPs**) maupun sinyal bahaya endogen (*danger signals*):

| Famili PRR | Reseptor Spesifik | Lokasi Seluler | Ligan Utama & Asal | Jalur Sinyal / Respons Utama |
| :--- | :--- | :--- | :--- | :--- |
| **Toll-like Receptors (TLRs)** | **TLR1/2** & **TLR2/6** | Membran plasma | Lipoprotein triasil & diasil (bakteri) | Sinyal via **MYD88 / TIRAP** $\rightarrow$ NF-$\kappa$B, MAPK |
| **TLRs** | **TLR3** | Endolisosom | **dsRNA** (virus) | Satu-satunya TLR independen-MYD88; sinyal via **TRIF $\rightarrow$ IRF3 $\rightarrow$ IFN-$\beta$** |
| **TLRs** | **TLR4** | Membran plasma | **Lipopolisakarida (LPS)** bakteri Gram-negatif (bersama **CD14**) | Sinyal ganda via **MYD88** (sitokin inflamasi) dan **TRIF/TRAM** (IFN-$\beta$) |
| **TLRs** | **TLR5** & **TLR11** | Membran plasma | Flagelin bakteri (TLR5); profilin protozoa (TLR11) | Sinyal via **MYD88** $\rightarrow$ NF-$\kappa$B |
| **TLRs** | **TLR7/8** & **TLR9** | Endolisosom | **ssRNA** (TLR7/8); **CpG-DNA** tak termetilasi (TLR9) | Sinyal via **MYD88** $\rightarrow$ IFN-$\alpha$ & IL-12 |
| **RIG-like Receptors (RLRs)** | **RIG-I**, **MDA5** | Sitoplasma | dsRNA virus pendek/5'-trifosfat (RIG-I) & panjang (MDA5) | Induksi interferon tipe I (antivirus) |
| **NOD-like Receptors (NLRs)** | **NOD1**, **NOD2**, **NLRP3** | Sitoplasma | Peptidoglikan bakteri (iE-DAP, MDP); kristal asam urat/CPPD | Aktivasi NF-$\kappa$B; **NLRP3** membentuk **inflamasom** yang mengaktifkan kaspase-1 dan **IL-1$\beta$** |
| **C-type Lectin Receptors (CLRs)** | **Dectin-1/2**, **DC-SIGN** | Membran plasma | $\beta$-glukan jamur (Dectin); HIV, HCV, *M. tuberculosis* (DC-SIGN) | Dectin memicu respons antijamur; DC-SIGN menekan IL-12 ($\text{T}_\text{H}2$/Treg) |

> [!tip] Kata Broty ꒰(˶• ᴗ •˶)꒱
> **Penyakit Autoinflamasi & Inflamasom:** Mutasi aktivasi pada gen komponen inflamasom **NLRP3 (NALP3)** menyebabkan sindrom demam periodik herediter (*cryopyrin-associated periodic syndromes* seperti FCAS, Muckle-Wells, dan NOMID/CINCA), sedangkan kristal asam urat (gout) dan CPPD (pseudogout) juga mengaktivasi inflamasom NLRP3. Sebagian besar kondisi ini berespons dramatis terhadap **anakinra** (antagonis reseptor IL-1 rekombinan).

### 2. Sel Efektor Imunitas Bawaan
* **Monosit–Makrofag:** Mengekspresikan reseptor LPS (**CD14**), reseptor Fc IgG (**CD16a, CD32a, CD64**), dan reseptor komplemen. Memfagositosis mikroba, memproduksi sitokin proinflamasi (**IL-1, TNF-$\alpha$, IL-6, IL-12**), serta bertindak sebagai APC. Makrofag yang terinfeksi patogen intraseluler mengalami apoptosis dan difagositosis oleh DC untuk *cross-presentation* antigen ke sel T.
* **Sel Dendritik (DC):**
  * *DC Mieloid (interstisial & sel Langerhans):* Penghasil utama **IL-12**, memicu diferensiasi sel **$\text{T}_\text{H}1$** dan sel T sitotoksik $\text{CD8}^+$.
  * *DC Plasmasitoid:* Penghasil poten **IFN-$\alpha$** (interferon tipe I) saat infeksi virus, yang mengaktifkan sel NK dan memicu respons **$\text{T}_\text{H}2$**.
* **Large Granular Lymphocytes / Natural Killer (NK) Cells:** Mencakup 5–15% limfosit darah tepi (**$\text{CD16}^+ \text{CD56}^+$**, tanpa TCR maupun Ig permukaan). Memerantarai **ADCC** (*antibody-dependent cellular cytotoxicity* melalui ikatan CD16 dengan bagian Fc IgG) serta sitotoksisitas langsung tanpa restriksi MHC terhadap sel terinfeksi virus atau sel tumor.
  * *Keseimbangan Sinyal Aktivasi vs. Inhibisi:* Reseptor inhibitorik **KIR** (*killer cell immunoglobulin-like receptors* berekor panjang dengan motif **ITIM**) mengenali molekul **HLA kelas I** pada sel normal sehingga mencegah lisis sel sehat. Jika sel target menurunkan ekspresi HLA kelas I (akibat infeksi virus atau transformasi ganas) dan mengekspresikan ligan aktivasi (dikenali oleh **NCRs**: NKp30, NKp44, NKp46), sel NK akan melisiskan sel target tersebut.
* **Sel NK-T:** Mengekspresikan CD3 dan rantai TCR-$\alpha$ invarian; mengenali **antigen lipid bakteri intraseluler** (seperti *Mycobacterium tuberculosis* dan *Listeria monocytogenes*) yang disajikan oleh molekul **CD1d** (bukan MHC kelas I/II) dan segera mensekresikan IL-4 serta IFN-$\gamma$.
* **Granulosit (Neutrofil, Eosinofil, Basofil & Sel Mast):**
  * *Neutrofil:* Mengekspresikan CD16a dan CD35 (reseptor C3b); melepaskan granul azurofilik (mieloperoksidase, elastase, lisozim) dan granul spesifik (laktoferin, kolagenase) serta membentuk radikal superoksida ($\text{O}_2^-$).
  * *Eosinofil:* Efektor sitotoksik terhadap parasit helminth (melepaskan *major basic protein*, *eosinophil cationic protein*, dan neurotoksin) yang diregulasi oleh IL-4 dan IL-5.
  * *Basofil & Sel Mast:* Mengekspresikan reseptor afinitas tinggi untuk Fc IgE (**$\text{Fc}\varepsilon\text{RI}$**) serta reseptor anafilatoksin (**C3a, C5a**); *cross-linking* IgE oleh alergen memicu degranulasi histamin, leukotrien ($\text{LTC}_4, \text{LTD}_4, \text{LTE}_4$ / SRS-A), PAF, dan faktor kemotaktik.

### 3. Sistem Komplemen
Kaskade enzim serin protease plasma yang terdiri dari tiga jalur aktivasi awal yang seluruhnya menyatu pada pembelahan **C3** dan jalur terminal bersama:
1. **Jalur Klasik:** Diaktivasi oleh ikatan **C1q–C1r–C1s** pada kompleks imun antigen–antibodi (**IgM, IgG1, IgG2, IgG3**), membelah C4 dan C2 menjadi C3 konvertase klasik ($\text{C4b2a}$).
2. **Jalur Mannose-Binding Lectin (MBL):** Diaktivasi oleh gugus manosa pada permukaan mikroba melalui kompleks **MBL–MASP1–MASP2** yang membelah C4 dan C2.
3. **Jalur Alternatif:** Independen-antibodi; diaktivasi oleh ikatan langsung hidrolisat **$\text{C3}(\text{H}_2\text{O})$**, faktor B, dan faktor D pada permukaan mikroba atau sel tumor (juga diaktivasi oleh IgA pada nefropati IgA).
4. **Jalur Terminal & Fungsi Biologis:** Pembelahan C3 menghasilkan **C3b** (opsonin utama untuk fagositosis) dan **C3a** (anafilatoksin). Aktivasi berlanjut ke C5 (menghasilkan **C5a**, anafilatoksin dan kemoatraktan neutrofil terkuat) serta **C5b–C6–C7–C8–poli-C9** yang membentuk **Membrane Attack Complex (MAC)** untuk melisiskan sel target.

---

## CYTOKINES & CHEMOKINES

Sitokin bekerja secara **autokrin**, **parakrin**, maupun **endokrin** dengan sifat redundansi dan pleiotropisme.

### Subunit Reseptor Sitokin Bersama & Jalur JAK/STAT
* **Famili Reseptor Hematopoietin (Tipe I):** Memiliki motif kaya sistein di terminal-N dan sekuens **WSXWS** di terminal-C, serta berbagi subunit transduksi sinyal:
  * **Subunit gp130:** Digunakan bersama oleh reseptor **IL-6, IL-11, IL-12, dan LIF**.
  * **Subunit $\beta$ bersama (150 kDa):** Digunakan oleh reseptor **IL-3, IL-5, dan GM-CSF**.
  * **Rantai gamma bersama ($\gamma_c$):** Digunakan oleh reseptor **IL-2, IL-4, IL-7, IL-9, dan IL-15**. Mutasi gen $\gamma_c$ (pada kromosom X) menyebabkan **X-linked Severe Combined Immunodeficiency (X-SCID)**; mutasi enzim **JAK3** (kromosom 19) menghasilkan fenotipe SCID identik pada anak laki-laki maupun perempuan.
* **Jalur Transduksi JAK–STAT:** Pengikatan sitokin memicu transfosforilasi kinase **JAK** (JAK1, JAK2, JAK3, Tyk2) $\rightarrow$ fosforilasi residu tirosin reseptor $\rightarrow$ pengikatan faktor transkripsi **STAT** (melalui domain SH2) yang terfosforilasi, berdimerisasi, dan bertranslokasi ke nukleus untuk mengaktifkan transkripsi gen.
* **Reseptor Kemokin (7-Transmembran GPCR):** Mengatur migrasi (*homing*) leukosit. Koreseptor utama masuknya **HIV-1** ke dalam sel $\text{CD4}^+$ adalah **CXCR4** (strain T-tropik; ligan SDF-1) dan **CCR5** (strain M-tropik; ligan MIP-1$\alpha$, MIP-1$\beta$, RANTES). Individu homozigot delesi 32-bp pada alel **CCR5 ($\text{CCR5}\Delta 32$)** resisten terhadap infeksi HIV-1 yang menggunakan koreseptor ini.

---

## THE ADAPTIVE IMMUNE SYSTEM

### 1. Limfosit T & Pengenalan Antigen
* **Populasi & Maturasi Timus:** Limfosit T matang mencakup 70–80% limfosit darah tepi dan terbagi menjadi galur **TCR-$\alpha\beta$** (mayoritas; berdiferensiasi menjadi $\text{CD4}^+$ atau $\text{CD8}^+$) dan **TCR-$\gamma\delta$** (minoritas di darah tepi; surveilans epitel dan pengenalan lipid bakteri via molekul **CD1**).
  * *Seleksi Positif (Korteks Timus):* Timosit dengan TCR yang berikatan dengan afinitas rendah terhadap peptida diri–MHC diri akan bertahan hidup (menentukan restriksi **MHC kelas II untuk $\text{CD4}^+$** dan **MHC kelas I untuk $\text{CD8}^+$**).
  * *Seleksi Negatif (Medula Timus):* Timosit yang berikatan dengan afinitas tinggi terhadap antigen diri mengalami apoptosis untuk mencegah autoimunitas (**toleransi sentral**).
* **Struktur TCR & Kaskade Sinyal Aktivasi:**
  * Heterodimer TCR-$\alpha\beta$ berasosiasi nonkovalen dengan kompleks **CD3 ($\gamma, \delta, \varepsilon, \zeta, \eta$)** yang memiliki motif **ITAM** (*immunoreceptor tyrosine-based activation motif*). Rekombinasi gen V(D)J pada prekursor sel T dan B bergantung pada enzim **RAG1 dan RAG2**.
  * *Sinaps Imunologis:* Ikatan peptida-MHC dengan TCR dan koreseptor CD4/CD8 (yang berasosiasi dengan tirosin kinase **Lck**) menyingkirkan fosfatase **CD45** dari rakit lipid (*lipid raft*), memfosforilasi rantai CD3$\zeta$, mengaktifkan **ZAP-70**, dan merekrut adaptor **LAT** serta **SLP-76** $\rightarrow$ memicu jalur kalsineurin–**NFAT**, Ras–**MAPK (AP-1)**, dan PKC–**NF-$\kappa$B** untuk transkripsi gen **IL-2**.
* **Sinyal Ko-stimulasi, Inhibisi & Superantigen:**
  * **CD28** (sel T) + **CD80/CD86** (APC) = sinyal aktivasi kedua; **CTLA-4 (CD152)** berikatan dengan CD80/CD86 dengan afinitas lebih tinggi untuk **menghambat** proliferasi sel T.
  * **T Cell Exhaustion:** Pada infeksi virus kronis (HIV, HBV, HCV) atau kanker, stimulasi antigen persisten menginduksi ekspresi **PD-1 (CD279)** yang melumpuhkan fungsi efektor sel T $\text{CD8}^+$.
  * **Superantigen (misalnya enterotoksin stafilokokus):** Berikatan langsung dengan sisi lateral rantai $\text{V}\beta$ TCR dan rantai $\beta$ MHC kelas II tanpa melalui pemrosesan antigen, sehingga mengaktivasi hingga **20%** populasi sel T secara masif dan memicu badai sitokin pada *toxic shock syndrome*.

### 2. Subset Sel T Helper $\text{CD4}^+$ & Regulasi Seluler
| Subset Sel T $\text{CD4}^+$ | Faktor Transkripsi Utama | Sitokin Khas yang Disekresikan | Fungsi Imunologis & Korelasi Klinis |
| :--- | :--- | :--- | :--- |
| **$\text{T}_\text{H}1$** | **T-bet** | **IFN-$\gamma$**, IL-2, TNF-$\alpha$, TNF-$\beta$ | Aktivasi makrofag untuk membunuh patogen intraseluler (*M. tuberculosis*, virus), diferensiasi CTL $\text{CD8}^+$, reaksi hipersensitivitas tipe lambat (DTH) |
| **$\text{T}_\text{H}2$** | **GATA3** | **IL-4, IL-5, IL-13**, IL-10 | Imunitas humoral, *isotype switching* ke **IgE dan IgG1** (IL-4), aktivasi **eosinofil** (IL-5) terhadap parasit helminth, penyakit alergi/atopi |
| **$\text{T}_\text{H}17$** | **ROR$\gamma$t** | **IL-17, IL-22**, IL-26 | Pertahanan mukosa terhadap bakteri ekstraseluler dan jamur; berperan sentral pada psoriasis, IBD, dan penyakit autoimun |
| **$\text{T}_\text{fh}$ (*Follicular Helper*)** | **Bcl6** | **IL-21**, IL-4 | Membantu sel B di *germinal center* untuk menjalani **hipermutasi somatik** dan maturasi afinitas |
| **$\text{T}_\text{H}9$** | **PU.1** | **IL-9** | Penyakit atopik, *inflammatory bowel disease* (IBD), dan imunitas antitumor |
| **$\text{T}_\text{reg}$ (*Regulatory*)** | **FOXP3** | **IL-10, TGF-$\beta$** | Mengekspresikan **CD25** (rantai $\alpha$ reseptor IL-2); menekan respons sel T dan B untuk mempertahankan **toleransi perifer** dan mencegah autoimunitas |

### 3. Limfosit B & Imunoglobulin (Antibodi)
* **Perkembangan & Seleksi Sel B:** Berlangsung di sumsum tulang melalui penataan ulang gen rantai berat ($V_H-D_H-J_H-C_H$) dan rantai ringan ($V_\kappa-J_\kappa$ atau $V_\lambda-J_\lambda$) dengan prinsip **eksklusi alelik** (*allelic exclusion*, satu sel B hanya memproduksi satu spesifisitas antibodi). Sel B imatur mengekspresikan **sIgM**, sedangkan sel B naif matang mengekspresikan **sIgM dan sIgD** (bersama penanda **CD19, CD20, CD21**). Sel B autoreaktif mengalami *receptor editing* atau delesi klonal di sumsum tulang.
* **Aktivasi & *Isotype Switching*:** Berbeda dengan sel T, sel B mengenali antigen utuh (*native unprocessed antigen*). Di *germinal center* organ limfoid sekunder, interaksi **CD40** (pada sel B) dengan **CD40 ligand / CD154** (pada sel T teraktivasi) bersama sitokin (IL-4, TGF-$\beta$) memicu **pengalihan kelas imunoglobulin (*isotype switching*)** dan **hipermutasi somatik** (*affinity maturation*). Defek mutasi pada gen **CD40L** menyebabkan **X-linked Hyper-IgM Syndrome** (kadar IgM tinggi/normal, namun gagal memproduksi IgG, IgA, dan IgE).

| Karakteristik | IgG (G1, G2, G3, G4) | IgA (A1, A2) | IgM | IgD | IgE |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Bentuk Molekul** | Monomer (150 kDa) | Monomer (serum); Dimer + *J chain* + *secretory component* (sekresi) | **Pentamer** (950 kDa) + *J chain* | Monomer (175 kDa) | Monomer (190 kDa) |
| **Proporsi Serum & Waktu Paruh** | **75–85%**; **23 hari** (terlama) | 7–15%; 6 hari | 5–10%; 5 hari | 0,3%; 3 hari | 0,019%; 2,5 hari |
| **Aktivasi Komplemen** | **Ya** (Jalur klasik: IgG3 > IgG1 > IgG2; tidak pada IgG4) | Jalur alternatif | **Ya** (Jalur klasik; paling poten) | Tidak | Tidak |
| **Fungsi Biologis Utama** | **Menembus plasenta** (imunitas pasif janin), respons antibodi sekunder utama, opsonisasi & ADCC | Imunitas mukosa dominan (**sIgA** mencegah adhesi bakteri & netralisasi virus) | **Respons antibodi primer** pertama, antibodi pertama neonatus, komponen faktor reumatoid | Reseptor antigen permukaan sel B naif matang | Sensitisasi sel mast & basofil (hipersensitivitas tipe cepat / alergi) & pertahanan parasit |

---

## MUCOSAL IMMUNITY, APOPTOSIS & LEUKOCYTE MIGRATION

### 1. Imunitas Mukosa (MALT) & Apoptosis
* **Mucosa-Associated Lymphoid Tissue (MALT):** Menyimpan **~80%** seluruh sel imun tubuh. Sel epitel khusus (**sel M**) menangkap antigen dari lumen usus/saluran napas untuk disajikan kepada sel dendritik di *Peyer's patches*, menghasilkan sel plasma penghasil **secretory IgA (sIgA)** (>50 mg/kg/hari). Kerusakan sawar epitel mukosa memicu inflamasi kronis terhadap flora komensal (penyakit Crohn) atau antigen makanan (penyakit seliak).
* **Jalur Apoptosis (Kematian Sel Terprogram):**
  1. *Jalur Ekstrinsik (Death Receptor):* Ligasi **Fas (CD95)** atau **TNF-R1** merekrut protein adaptor **FADD** $\rightarrow$ aktivasi **kaspase-8** $\rightarrow$ aktivasi **kaspase-3** (*executioner caspase*). Mutasi gen *Fas* menyebabkan *Autoimmune Lymphoproliferative Syndrome* (**ALPS tipe 1**).
  2. *Jalur Intrinsik (Mitokondria):* Kerusakan DNA/stres seluler mengaktifkan protein proapoptotik **BAX/BAK** (menghambat antiapoptotik **BCL-2/BCL-XL**), melepaskan **sitokrom c** ke sitosol untuk membentuk apoptosom (**APAF-1** + **kaspase-9**) $\rightarrow$ mengaktifkan kaspase-3.

### 2. Tahapan Migrasi Leukosit (*Extravasation*) di High Endothelial Venules (HEVs)
1. **Tethering & Rolling (Menempel & Menggelinding):** Diperantarai oleh **L-selectin (CD62L)** pada leukosit dengan ligan **PNAd** pada endotel HEV (atau E-/P-selectin endotel dengan PSGL-1 leukosit).
2. **Aktivasi oleh Kemokin:** Kemokin endotel (seperti **CCL19/ELC** dan **CCL21/SLC** yang berikatan dengan **CCR7** pada sel T naif dan DC matang) memicu perubahan konformasi integrin leukosit menjadi bentuk afinitas tinggi.
3. **Firm Adhesion & Arrest (Perlekatan Erat):** Integrin **LFA-1 (CD11a/CD18)** berikatan dengan **ICAM-1** endotel, dan **VLA-4 ($\alpha_4\beta_1$)** berikatan dengan **VCAM-1** (untuk *homing* ke mukosa usus digunakan integrin **$\alpha_4\beta_7$** dengan **MAdCAM-1**).
4. **Diapedesis (Migrasi Transendotelial):** Leukosit menembus sambungan antarsel endotel (~10 menit) dan mendegradasi membran basalis menggunakan matriks metaloproteinase.

---

## IMMUNOTHERAPY & BIOLOGIC AGENTS

| Golongan Agen Imunoterapi | Contoh Obat / Terapi | Target Molekuler & Mekanisme Kerja | Indikasi Klinis & Efek Samping Penting |
| :--- | :--- | :--- | :--- |
| **Antibodi Monoklonal Anti-Sel B** | **Rituximab** | Anti-**CD20** (mendeplesi sel B pre-plasma) | Limfoma non-Hodgkin, artritis reumatoid refrakter; risiko reaktivasi virus JC (**PML**) |
| **Immune Checkpoint Inhibitors** | **Ipilimumab**, **Nivolumab** | Anti-**CTLA-4** (ipilimumab); anti-**PD-1** (nivolumab) — memulihkan sel T $\text{CD8}^+$ dari *T cell exhaustion* | Melanoma dan tumor solid lanjut; memicu efek samping autoimun (*immune-related adverse events*) |
| **Inhibitor TNF-$\alpha$** | **Infliximab, Adalimumab, Golimumab, Etanercept** | Antibodi anti-TNF-$\alpha$ atau protein fusi reseptor TNF-Fc | Artritis reumatoid, psoriasis, penyakit Crohn, spondilitis ankilosa; risiko reaktivasi tuberkulosis laten |
| **Antagonis Reseptor Sitokin** | **Anakinra**, **Tocilizumab** | Antagonis reseptor **IL-1** (anakinra); anti-reseptor **IL-6** (tocilizumab) | Sindrom autoinflamasi/inflamasom (anakinra); artritis reumatoid & *cytokine release syndrome* (tocilizumab) |
| **Inhibitor Jalur $\text{T}_\text{H}17$ & Integrin** | **Ustekinumab**, **Secukinumab**, **Natalizumab** | Anti-IL-12/23p40; anti-IL-17; anti-**$\alpha_4$-integrin** (natalizumab) | Psoriasis, penyakit Crohn (anti-IL-12/23 & IL-17); sklerosis multipel (natalizumab — risiko **PML**) |
| **Lain-lain (Anti-IgE, CD25, IVIg, CAR-T)** | **Omalizumab**, **Basiliximab**, **IVIg**, **Sel CAR-T** | Anti-IgE (omalizumab); anti-CD25/IL-2R$\alpha$ (basiliximab); blokade reseptor Fc & klirens kompleks imun (IVIg) | Asma alergi/rinitis (omalizumab); profilaksis rejeksi transplantasi (basiliximab); ITP, penyakit Kawasaki, Guillain-Barré (IVIg); leukemia/limfoma refrakter (CAR-T) |

---

## REFERENCES
[^1]: Haynes BF, Soderberg KA, Fauci AS. Introduction to the immune system. In: Jameson JL, Fauci AS, Kasper DL, Hauser SL, Longo DL, Loscalzo J, eds. *Harrison's Principles of Internal Medicine*. 20th ed. McGraw Hill; 2018:chap 342.