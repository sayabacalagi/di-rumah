export interface PreklinikBlock {
  name: string;
  description: string;
  systemSlug?: string;
}

export interface PreklinikPhase {
  year: string;
  title: string;
  summary: string;
  blocks: PreklinikBlock[];
}

export interface OsceSubGroup {
  title: string;
  items: string[];
}

export interface OsceCategory {
  id: string;
  title: string;
  subtitle: string;
  systemSlug?: string;
  items?: string[];
  subgroups?: OsceSubGroup[];
}

export const PREKLINIK_PHASES: PreklinikPhase[] = [
  {
    year: "Tahun 1",
    title: "Fase Fondasi dan Ilmu Biomedik Dasar",
    summary:
      "Membekali mahasiswa dengan cara belajar kedokteran, etika, serta dasar biologi tubuh dalam kondisi normal.",
    blocks: [
      {
        name: "Blok Keterampilan Belajar dan Humaniora",
        description:
          "Membahas metode Problem Based Learning (PBL), komunikasi efektif, bioetika, profesionalisme, dan hukum kedokteran.",
      },
      {
        name: "Blok Biologi Molekuler dan Sel",
        description:
          "Mempelajari struktur sel, genetika manusia, DNA, metabolisme dasar, dan mekanisme transpor membran.",
      },
      {
        name: "Blok Prinsip Biomedik Dasar",
        description:
          "Mengajarkan pengantar anatomi, histologi, fisiologi, biokimia, mikrobiologi, parasitologi, dan farmakologi dasar.",
      },
      {
        name: "Blok Hematoimunologi Dasar",
        description:
          "Membahas komponen darah normal serta sistem pertahanan tubuh (imunitas) terhadap infeksi.",
        systemSlug: "hematoimmuno",
      },
    ],
  },
  {
    year: "Tahun 2",
    title: "Fase Sistem Organ Normal dan Patologi Dasar",
    summary:
      "Mempelajari struktur, fungsi normal, serta mekanisme penyakit pada setiap sistem organ secara berurutan.",
    blocks: [
      {
        name: "Blok Sistem Muskuloskeletal",
        description:
          "Mempelajari anatomi dan kelainan pada tulang, otot, sendi, dan jaringan ikat.",
        systemSlug: "muskuloskeletal",
      },
      {
        name: "Blok Sistem Kardiovaskuler",
        description:
          "Membahas jantung, pembuluh darah, sirkulasi darah, serta kelainan seperti hipertensi dan penyakit jantung koroner.",
        systemSlug: "kardiovaskular",
      },
      {
        name: "Blok Sistem Respirasi",
        description:
          "Mempelajari saluran pernapasan, paru-paru, mekanisme pertukaran gas, serta penyakit infeksi maupun obstruksi paru.",
        systemSlug: "pulmo",
      },
      {
        name: "Blok Sistem Gastrointestinal",
        description:
          "Membahas saluran pencernaan mulai dari mulut hingga anus, organ hati, empedu, dan pankreas.",
        systemSlug: "gastrointestinal",
      },
      {
        name: "Blok Sistem Endokrin dan Metabolisme",
        description:
          "Mempelajari kelenjar hormon, regulasi metabolisme tubuh, nutrisi, serta kelainan seperti diabetes melitus.",
        systemSlug: "endokrin",
      },
      {
        name: "Blok Sistem Urogenital (Ginjal dan Saluran Kemih)",
        description:
          "Membahas fungsi penyaringan ginjal, keseimbangan cairan elektrolit, dan saluran kemih.",
        systemSlug: "nefro",
      },
    ],
  },
  {
    year: "Tahun 3",
    title: "Fase Sistem Organ Lanjutan dan Siklus Hidup",
    summary:
      "Fokus pembelajaran bergeser ke sistem organ yang lebih kompleks serta masalah kesehatan berdasarkan kelompok usia.",
    blocks: [
      {
        name: "Blok Sistem Neurologi (Saraf)",
        description:
          "Mempelajari sistem saraf pusat dan tepi, fungsi motorik-sensorik, serta gangguan saraf seperti stroke dan epilepsi.",
        systemSlug: "neuro",
      },
      {
        name: "Blok Psikiatri (Kesehatan Jiwa)",
        description:
          "Membahas perilaku manusia, psikopatologi, serta gangguan kejiwaan dan kesehatan mental.",
        systemSlug: "psikiatri",
      },
      {
        name: "Blok Sistem Indera",
        description:
          "Mempelajari anatomi dan penyakit pada mata (oftalmologi) serta telinga, hidung, dan tenggorokan (THT-KL).",
        systemSlug: "indera",
      },
      {
        name: "Blok Sistem Integumen (Kulit dan Kelamin)",
        description:
          "Membahas struktur kulit, penyakit dermatologi, serta infeksi menular seksual.",
        systemSlug: "intergumen",
      },
      {
        name: "Blok Sistem Reproduksi",
        description:
          "Mempelajari organ reproduksi pria dan wanita, kehamilan normal, persalinan, serta ginekologi.",
        systemSlug: "obsgyn",
      },
      {
        name: "Blok Tumbuh Kembang dan Pediatri",
        description:
          "Membahas kesehatan bayi, anak, remaja, imunisasi, serta gangguan tumbuh kembang.",
        systemSlug: "pediatri",
      },
      {
        name: "Blok Geriatri",
        description:
          "Mempelajari proses penuaan, sindrom geriatri, dan penanganan penyakit degeneratif pada lansia.",
      },
    ],
  },
  {
    year: "Tahun 4",
    title: "Fase Integrasi Klinis, Komunitas, dan Riset",
    summary:
      "Fase akhir preklinik sebelum memasuki tahap profesi (koas) yang berfokus pada kegawatdaruratan, masyarakat, dan penelitian.",
    blocks: [
      {
        name: "Blok Infeksi dan Penyakit Tropis",
        description:
          "Mengintegrasikan penanganan penyakit menular yang umum ditemukan di wilayah tropis.",
      },
      {
        name: "Blok Kegawatdaruratan Medik dan Traumatologi",
        description:
          "Membahas pertolongan pertama, resusitasi jantung paru (RJP), syok, dan penanganan trauma akut.",
        systemSlug: "kardiovaskular",
      },
      {
        name: "Blok Kedokteran Forensik dan Medikolegal",
        description:
          "Mempelajari visum et repertum, tanatologi, toksikologi forensik, dan aspek hukum medis.",
        systemSlug: "forensik",
      },
      {
        name: "Blok Kedokteran Komunitas dan Kesehatan Masyarakat",
        description:
          "Membahas epidemiologi, promosi kesehatan, layanan primer (Puskesmas), dan kedokteran keluarga.",
        systemSlug: "skn",
      },
      {
        name: "Blok Metodologi Penelitian dan Skripsi",
        description:
          "Mengajarkan biostatistik, Evidence-Based Medicine (EBM), penyusunan proposal, hingga tugas akhir skripsi.",
      },
      {
        name: "Blok Elektif (Pilihan)",
        description:
          "Blok peminatan khusus sesuai minat mahasiswa seperti gizi klinik, kedokteran olahraga, bioteknologi, atau kedokteran wisata.",
      },
    ],
  },
];

export const OSCE_CATEGORIES: OsceCategory[] = [
  {
    id: "anamnesis",
    title: "Anamnesis",
    subtitle: "[OSCE] Anamnesis — AN1 hingga AN8",
    systemSlug: "osce",
    items: [
      "AN1, Informasi Awal",
      "AN2, Keluhan Utama (KU, CC)",
      "AN3, Riwayat Penyakit Sekarang (RPS)",
      "AN3-1, Dokumentasi RPS",
      "AN4, Riwayat Medis (PMH, RPD)",
      "AN4-1, Dokumentasi Riwayat Kesehatan Masa Lalu (PMH, RPD)",
      "AN5, Riwayat Penyakit Keluarga (RPK)",
      "AN6, Riwayat Sosial, Personal, & Ekonomi (PSE)",
      "AN6-1, Riwayat Spiritual",
      "AN6-2, Riwayat Seksual",
      "AN6-3, Riwayat Adiksi",
      "AN6-4, Riwayat Konsumsi Alkohol",
      "AN6-5, Hubungan Keluarga dan Sosial",
      "AN6-6, Orientasi Seksual dan Identitas Gender",
      "AN7, Review of Systems (ROS)",
      "AN8, Mencatat Anamnesis",
    ],
  },
  {
    id: "pemeriksaan-fisik",
    title: "Pemeriksaan Fisik",
    subtitle: "[OSCE] Physical Examination — Persiapan & PE0 hingga PE14",
    subgroups: [
      {
        title: "Sebelum Pemeriksaan Fisik",
        items: [
          "Pendekatan kepada pasien",
          "Menyesuaikan Lingkungan",
          "Periksa Peralatan",
          "Membuat Pasien Nyaman",
          "Pencegahan Standar Universal",
          "Urutan Pemeriksaan",
        ],
      },
      {
        title: "Pemeriksaan Fisik Sistematis (PE0–PE14)",
        items: [
          "PE0, Contoh Laporan Klinis",
          "PE0-1, Adaptasi Pemeriksaan",
          "PE1, Pemeriksaan Umum",
          "PE1-1, Glasgow Coma Scale (GCS)",
          "PE1-2, Tinggi, Berat & BMI",
          "PE1-3, Penampilan Umum",
          "PE2, Tanda-Tanda Vital (TTV)",
          "PE3, Skin Examination",
          "PE4, Head Examination",
          "PE5, Eyes Examination",
          "PE6, Ears, Nose, Throat (ENT) Examination",
          "PE7, Neck Examination",
          "PE8, Anterior Thorax Examination",
          "PCD, Pemeriksaan Jantung",
          "PE9, Abdominal Examination",
          "PE10, Posterior Thorax and Lungs Examination",
          "PE11, Back Examination",
          "PE12, Extremity Examination",
          "PE13, Breast and Axillary Examination",
          "PE14-A, Genital and Rectal Examination in Men",
          "PE14-B, Genital and Rectal Examination for Women",
        ],
      },
    ],
  },
  {
    id: "khusus-anak",
    title: "Khusus Anak (Pediatri & Neonatal)",
    subtitle: "[OSCE] Pediatric & Neonatal Assessment",
    items: [
      "[PD.AN] Anamnesis Anak",
      "[PD.TK] Kurva CDC 2000",
      "[PD.IM] Imunisasi Indonesia",
      "[PD.PE] Pemeriksaan Fisik Anak",
      "[NN.EM] Resusitasi, Stabilisasi dan Transportasi Neonatal",
      "[NN.PE] Pemeriksaan Fisik Neonatal",
    ],
  },
  {
    id: "khusus-psikiatri",
    title: "Khusus Psikiatri",
    subtitle: "[OSCE] Psychiatry — Mental Status Examination",
    items: [
      "[PSY] Mental Health Examination",
      "[PSY.1] Higher Cognitive Functions Assessment",
      "[PSY.2] Perceptions Assessment",
      "[PSY.3] Thought Process and Content Assessment",
      "[PSY.4] Mood Assessment",
      "[PSY.5] Speech and Language Assessment",
      "[PSY.6] Appearance and Behavior Assessment",
    ],
  },
  {
    id: "interpretasi-penunjang",
    title: "Interpretasi Penunjang (X-Ray, EKG, & Laboratorium)",
    subtitle: "Radiologi Toraks, Elektrokardiografi, & 13 Panel Laboratorium Klinis",
    systemSlug: "kardiovaskular",
    subgroups: [
      {
        title: "X-Ray (Foto Rontgen Dada)",
        items: [
          "Interpretasi Foto Rontgen Dada",
          "[CXR] Normal dan Variasi",
          "[CXR] Pendekatan Sistematis dalam Membaca Foto Toraks",
          "[CXR] Jantung & Pericardium",
          "[CXR] Mediastinum",
          "[CXR] Paru-paru",
          "[CXR] Pleura",
          "[CXR] Hilum, Hili",
        ],
      },
      {
        title: "EKG / ECG",
        items: [
          "Electrocardiogram (ECG/EKG)",
          "ECG/EKG Reading",
          "ECG/EKG Diagnosis",
          "Tugas ECG/EKG",
        ],
      },
      {
        title: "Lab — Hematologi",
        items: [
          "Haemoglobin, Haematokrit, Eritrosit, Leukosit, Thrombosit",
          "Nilai Mean Corpuscular (MCV, MCH, MCHC)",
          "Hitung Jenis Leukosit (Differential WBC Count) & Hitung Eosinofil",
          "Retikulosit Manual, Gambaran Darah Tepi, Gambaran Sumsum Tulang",
          "Laju Endap Darah (BSE, ESR, LED) [Puasa 8–10 jam]",
          "Golongan Darah & Rhesus Faktor",
          "Hemostasis: Waktu Pendarahan, Waktu Pembekuan, PT, APTT, Waktu Thrombin, Thrombo Test Owren, Fibrinogen, D-Dimer, Thromboelastografi, Agregasi Thrombosit, Retraksi Bekuan (BSCT)",
          "Berat Jenis Plasma, Viskositas Darah, Viskositas Plasma",
          "Philadelphia Chromosome & Breakpoint Cluster Region (BCR-ABL)",
          "Sel Lupus Eritematosus, Coomb Test Direk & Indirek",
          "HB Elektroforesis, HB Elektroforesis Mikrokapiler, HbH Inklusi, Ham Test, Resistensi Osmotik, G6PD",
          "Profil Besi: Zat Besi (Fe), TIBC, Ferritin, Transferin",
          "Apus Malaria",
        ],
      },
      {
        title: "Lab — Faal Hati",
        items: [
          "Protein Total, Albumin, Globulin, Protein Elektroforesis",
          "Bilirubin Total, Bilirubin Direk, Bilirubin Indirek",
          "SGOT (AST), SGPT (ALT), Gamma-Glutamyl Transferase (GGT)",
          "Fosfatase Alkali (AP), Cholinesterase (CHE), Glutamat Dehidrogenase (GLDH)",
        ],
      },
      {
        title: "Lab — Faal Ginjal",
        items: [
          "Ureum, Kreatinin, Klirens Kreatinin, Cystatin-C",
          "Asam Urat [Puasa 8–10 jam]",
          "Osmolaritas Serum & Osmolaritas Urine",
        ],
      },
      {
        title: "Lab — Darah Diabetes & Profil Pankreas",
        items: [
          "Glukosa Sewaktu, Glukosa Puasa [Puasa 8–10 jam], Glukosa 2 Jam Postprandial",
          "Tes Toleransi Glukosa (GTT) [Puasa 8–10 jam] & Glukosa 2 Jam Post GTT",
          "Hemoglobin A1C (HbA1C), C-Peptide, Insulin [Puasa 8–10 jam]",
          "Profil Pankreas: Amilase & Lipase",
        ],
      },
      {
        title: "Lab — Profil Lipid [Puasa 8–10 jam]",
        items: [
          "Kolesterol Total, Trigliserida",
          "Kolesterol HDL Direk & Kolesterol LDL Direk",
          "Apo-A1, Apo-B, Lipoprotein-a (Lp(a))",
        ],
      },
      {
        title: "Lab — Profil Jantung",
        items: [
          "CK-NAC & Creatine Kinase Jantung (CK-MB)",
          "Troponin T, Troponin (hs-cTn / cTnI), Troponin I Kualitatif & Kuantitatif",
          "Pro-Brain Natriuretic Peptide (Pro-BNP)",
          "Homosistein [Puasa 8–10 jam] & Laktat Dehidrogenase (LDH)",
        ],
      },
      {
        title: "Lab — Elektrolit, AGD, Prostat, Osteoporosis, TDM & Lainnya",
        items: [
          "Elektrolit & AGD: Arterial Blood Gas (ABG/AGD), Natrium, Kalium, Klorida, Bikarbonat, Kalsium Total, Kalsium Ion, Fosfor Anorganik, Magnesium",
          "Therapeutic Drug Monitoring (TDM): Digoxin, Theophyllin, Phenobarbital, Tacrolimus, Cyclosporin, Phenytoin",
          "Prostat: Fosfatase Asam & Fosfatase Asam Prostat",
          "Profil Osteoporosis: Osteocalcin, Beta Cross Laps, C-terminal Telopeptide of Type I Collagen (CTX)",
          "Penunjang Darah Lain: Laktat & Procalcitonin",
        ],
      },
      {
        title: "Lab — Mikrobiologi",
        items: [
          "Prep Gram, Prep BTA/ZN, Prep KOH/Jamur, Prep Difteri, Trichomonas",
          "Kultur BTA, Kultur Jamur, Kultur Darah, Kultur Mikroorganisme, Hitung Kuman, Resistensi Test",
          "Polymerase Chain Reaction (PCR) TB, Mycobacterium (MTB & MOTT)",
          "Human Leukocyte Antigen B27 (HLA-B27)",
        ],
      },
    ],
  },
  {
    id: "tindakan-persalinan",
    title: "Tindakan Persalinan & Antenatal Care (ANC)",
    subtitle: "[OSCE] Obstetric — Kala I–IV & ANC",
    systemSlug: "obsgyn",
    subgroups: [
      {
        title: "Persalinan ([OBS])",
        items: [
          "[OBS] Persalinan",
          "[OBS.PHY] Fisiologi & Inisiasi Persalinan",
          "[OBS.1] Proses Persalinan",
          "[OBS.2] Pemantauan & Tindakan Selama Proses Persalinan Kala I",
          "[OBS.3] Pemantauan & Asuhan Selama Proses Persalinan Kala II",
          "[OBS.4] Pemantauan & Asuhan Selama Proses Persalinan Kala III",
          "[OBS.5] Pemantauan & Asuhan Selama Proses Persalinan Kala IV",
        ],
      },
      {
        title: "Antenatal Care ([ANC])",
        items: [
          "[ANC] Antenatal Care (ANC)",
          "[ANC.AN1] Initial Prenatal History",
          "[ANC.AN2] Subsequent Prenatal Visits",
          "[ANC.EED] Determining Gestational Age and Expected Date of Delivery (EDD)",
          "[ANC.PE1] Pemeriksaan Penunjang pada Kehamilan Trimester 1",
          "[ANC.PE2] Pemeriksaan Penunjang pada Kehamilan Trimester 2 dan 3",
        ],
      },
    ],
  },
  {
    id: "medications",
    title: "Medications & Farmakologi Klinik",
    subtitle: "Resep Rasional, P-Drugs, & Golongan Obat Berbasis Gejala",
    subgroups: [
      {
        title: "Materi Farmakologi & Peresepan",
        items: [
          "Farmakologi Klinik & Farmakokinetika Obat",
          "Formularium Nasional & Personal Drugs (P-drugs / ESSC)",
          "Penulisan Resep Obat, E-Prescribing, Obat Racikan",
          "Telaah Resep Obat & Medication Reconciliation",
        ],
      },
      {
        title: "Golongan Obat & Simtomatik",
        items: [
          "Antipiretik, Antiinflamasi & Analgesik, Antigout, Antireumatik/Autoimmune",
          "Antibiotik, Antiviral, Antifungal, Antinematoda",
          "Antihipertensi, Antianginal & Vasodilator, Antithrombosis, Antidislipidemia, Vasopressor",
          "Anti-Gastric Acid, Antiemetik, Laxative & Katartik",
          "Bronkodilator, Obat Batuk, Pilek & Bersin",
          "Antidiabetik, Antianemik, Suplemen, Woundcare",
          "Anxiolytics & Hypnotics, Antipsikotik, Antikonvulsan, Antiparkinson, Antimigraine & Antivertigo, Antispasmodik (Muscle Relaxant)",
        ],
      },
    ],
  },
  {
    id: "khusus-muskuloskeletal",
    title: "Khusus Muskuloskeletal",
    subtitle: "[OSCE] Musculoskeletal ft. Syaraf Motorik",
    items: [
      "Bahu",
      "Sikut",
      "Pergelangan & Telapak Tangan",
      "Slump Test & Lumbar Spine",
      "Panggul",
      "Lutut",
      "Betis",
      "Pergelangan Kaki",
      "Telapak Kaki",
    ],
  },
  {
    id: "khusus-geriatri",
    title: "Khusus Geriatri",
    subtitle: "[OSCE] Comprehensive Geriatric Assessment",
    items: [
      "Abbreviated Mental Test (AMT)",
      "Mini Mental State Examination (MMSE)",
      "Mini-Cog dan Clock Drawing Test",
      "Geriatric Depression Scale (GDS-15)",
      "Activity of Daily Living (ADL)",
      "Lawton Instrumental Activities of Daily Living (IADLs)",
      "Morse Fall Scale (MFS)",
    ],
  },
  {
    id: "khusus-saraf",
    title: "Khusus Saraf (Neurologi)",
    subtitle: "[OSCE] Nervous System Examination",
    systemSlug: "neuro",
    items: [
      "Fungsi Luhur",
      "Pemeriksaan Saraf Kranialis (CN I–XII)",
      "Rangsang Meningeal",
      "Sensorik Eksteroseptif, Proprioseptif & Serebral/Kortikal",
      "Refleks Motorik General, Fisiologis & Patologis",
      "Koordinasi",
      "Tulang Belakang",
    ],
  },
  {
    id: "evidence-based-medicine",
    title: "Evidence-Based Medicine (EBM)",
    subtitle: "PICO, Systematic Searching, Rayyan, PRISMA, & Critical Appraisal",
    items: [
      "Merumuskan pertanyaan klinis dengan format PICO",
      "Kriteria Inklusi dan Eksklusi dalam EBM",
      "Langkah-langkah Systematic Searching (PubMed & MeSH)",
      "Proses Seleksi Artikel & Penggunaan aplikasi Rayyan (rayyan.ai)",
      "Pembuatan Diagram Flow PRISMA dalam Laporan EBCR",
      "Perangkat Telaah Kritis Jurnal (Critical Appraisal Tools)",
      "Ekstraksi Data, Modifikasi Penilaian Kualitas Evidence, & Tingkat Bukti dan Rekomendasi",
    ],
  },
];
