# Meningitis (*Meningitis*)

**Meningitis** adalah peradangan pada **meninges** (selaput pelindung otak dan medula spinalis) yang umumnya disertai kelainan jumlah sel serta profil biokimia pada cairan serebrospinal (*cerebrospinal fluid* / CSF), dan dapat disebabkan oleh infeksi bakteri, virus, jamur, maupun proses non-infeksi (aseptik).

## Klasifikasi Meningitis dan Profil CSF

| Tipe | Definisi | Etiologi Utama | Gejala Klinis | Temuan Khas CSF |
| --- | --- | --- | --- | --- |
| **Bakterial** | Infeksi meninges oleh bakteri | *S. pneumoniae*, *N. meningitidis*, *H. influenzae*, *Streptococcus* grup B, *L. monocytogenes*, *E. coli* | Demam, nyeri kepala hebat, kaku kuduk, fotofobia, penurunan/perubahan kesadaran, kejang, defisit neurologis fokal | Keruh/purulen, leukosit tinggi (> 1.000/µL) dominan **neutrofil**, **glukosa rendah**, **protein tinggi** |
| **Viral** | Infeksi meninges oleh virus | Enterovirus, herpesvirus (HSV, VZV), arbovirus, virus mumps, HIV | Demam, nyeri kepala, kaku kuduk, fotofobia, mual, muntah (umumnya lebih ringan dibanding bakterial) | Jernih, leukosit normal/meningkat ringan (< 500/µL) dominan **limfosit**, **glukosa normal**, protein normal/sedikit meningkat |
| **Fungal** | Infeksi meninges oleh jamur | *Cryptococcus neoformans*, *Candida* spp., *Histoplasma capsulatum* | Nyeri kepala subakut/bertahap, demam, perubahan status mental (sering pada imunokompromais) | Jernih/sedikit keruh, leukosit meningkat ringan–sedang dominan **limfosit**, **glukosa rendah**, **protein tinggi** |
| **Aseptik** | Inflamasi meninges tanpa pertumbuhan bakteri pada kultur rutin | Virus, meningitis bakterial yang sudah mendapat antibiotik parsial, autoimun, obat-obatan | Menyerupai meningitis viral | Jernih, leukosit normal/meningkat ringan dominan **limfosit**, glukosa normal, protein normal/sedikit meningkat |

## Gejala dan Tanda Utama

- Demam dan nyeri kepala
- Kaku kuduk (*nuchal rigidity*) serta tanda rangsang meningeal (Kernig, Brudzinski)
- Perubahan status mental (*altered mental status* / AMS)
- Mual, muntah, dan fotofobia
- Tanda inflamasi sistemik: hipotensi, takikardia
- Peningkatan tekanan intrakranial (TIK): papiledema
- Bila disertai keterlibatan parenkim otak (meningoensefalitis): defisit neurologis fokal dan kejang

## Pemeriksaan Diagnostik, Kontraindikasi LP, dan Pencitraan

- **Pemeriksaan Darah:** Kultur darah (*blood culture* sebelum antibiotik bila tidak menunda terapi), darah lengkap (CBC), panel metabolik lengkap (CMP), CRP, profil koagulasi, dan analisis gas darah.
- **Pungsi Lumbal (*Lumbar Puncture* / LP):**
  - *Bakterial:* Cairan keruh, leukositosis > 1.000/µL (dominan polimorfonuklear/neutrofil), **glukosa menurun**, **protein meningkat**.
  - *Viral:* Cairan jernih, dominan limfosit, glukosa dan protein normal atau sedikit meningkat.
  - *Pewarnaan / uji khusus:* Pewarnaan Gram, basil tahan asam (TB), tinta India / antigen kriptokokus, dan PCR multiplex patogen.
- **Kontraindikasi LP:** Peningkatan TIK dengan risiko herniasi, gangguan koagulasi/trombositopenia berat, atau infeksi kulit lokal di area tusukan.
- **Indikasi Pencitraan Kepala (CT/MRI) Sebelum LP:** Defisit neurologis fokal (FND), penurunan status mental (AMS), status imunokompromais, papiledema, riwayat penyakit SSP sebelumnya, atau kejang awitan baru.

## Tatalaksana

- **Antibiotik Empiris Segera:** **Vankomisin + Seftriakson** (atau sefotaksim).
- **Penyesuaian Terapi Spesifik:**
  - Tambahkan **ampisilin** pada kelompok risiko *Listeria monocytogenes* (usia > 50 tahun, neonatus/bayi, hamil, atau imunokompromais).
  - Tambahkan **doksisiklin** bila dicurigai infeksi riketsia.
  - Berikan **asiklovir IV** bila dicurigai ensefalitis/meningitis virus herpes.
- **Kortikosteroid:** **Deksametason** sebelum atau bersamaan dosis pertama antibiotik pada kecurigaan meningitis bakterial (terutama *S. pneumoniae*) untuk menurunkan risiko komplikasi neurologis dan gangguan pendengaran.
- **Perawatan Suportif & Profilaksis:** Cairan dan elektrolit, antipiretik, analgesik, antiemetik, pemantauan neurologis serial, serta **profilaksis pascapajanan** (rifampisin, siprofloksasin, atau seftriakson) pada kontak erat meningitis meningokokus.

```mermaid
graph TD
    A[Kecurigaan Meningitis] --> B{Ada Kontraindikasi LP?}
    B -->|Ya| C[Pencitraan Kepala Sebelum LP]
    B -->|Tidak| D[Lakukan Pungsi Lumbal]
    C --> D
    D --> E{Hasil Analisis CSF}
    E -->|Bakterial| F[Antibiotik Empiris + Deksametason]
    E -->|Viral| G[Perawatan Suportif]
    E -->|Aseptik| H[Evaluasi Etiologi Lanjutan]
    F --> I[Sesuaikan Antibiotik Spesifik]
    G --> J[Antiviral Bila Terindikasi]
    H --> K[Terapi Penyebab Dasar]
    I --> L[Pemantauan & Penyesuaian Klinis]
    J --> L
    K --> L
```
