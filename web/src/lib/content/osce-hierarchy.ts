export interface OsceSubNode {
  id: string;
  code: string;
  title: string;
  items: string[];
}

export interface OsceSectionNode {
  id: string;
  code: string;
  title: string;
  subnodes: OsceSubNode[];
}

export type OsceCategoryKey =
  | "anamnesis"
  | "pemeriksaan-fisik"
  | "psikiatri"
  | "keterampilan-klinis";

export interface OsceCategoryPageMeta {
  key: OsceCategoryKey;
  title: string;
  description: string;
}

export const OSCE_CATEGORY_PAGES: Record<OsceCategoryKey, OsceCategoryPageMeta> = {
  anamnesis: {
    key: "anamnesis",
    title: "Anamnesis",
    description:
      "Prinsip anamnesis, riwayat penyakit, psikososial, asesmen khusus anak/psikiatri/geriatri, obstetri & antenatal, serta neonatal.",
  },
  "pemeriksaan-fisik": {
    key: "pemeriksaan-fisik",
    title: "Pemeriksaan Fisik",
    description:
      "Persiapan pemeriksaan fisik, tanda vital, pemeriksaan fisik umum & per sistem organ, serta contoh laporan klinis.",
  },
  psikiatri: {
    key: "psikiatri",
    title: "Psikiatri",
    description:
      "Pemeriksaan status mental, fungsi kognitif luhur, persepsi, proses & isi pikir, mood, bahasa, serta perilaku.",
  },
  "keterampilan-klinis": {
    key: "keterampilan-klinis",
    title: "Keterampilan Klinis",
    description:
      "Prosedur klinis dasar, resusitasi, penulisan resep rasional, serta keterampilan stasiun klinis terarah.",
  },
};

export const ANAMNESIS_SECTIONS: OsceSectionNode[] = [
  {
    id: "a",
    code: "A",
    title: "Prinsip & Dokumentasi Anamnesis",
    subnodes: [
      {
        id: "a1",
        code: "A1",
        title: "Informasi & Keluhan",
        items: [
          "Informasi Awal [D]",
          "Informasi Awal & Keluhan Utama [D]",
          "Keluhan Utama [D]",
        ],
      },
      {
        id: "a2",
        code: "A2",
        title: "Riwayat Penyakit",
        items: [
          "Riwayat Penyakit Sekarang [D]",
          "Dokumentasi Riwayat Penyakit Sekarang [D]",
          "Riwayat Penyakit Dahulu [D]",
          "Dokumentasi Riwayat Kesehatan Masa Lalu [D]",
        ],
      },
      {
        id: "a3",
        code: "A3",
        title: "Riwayat Keluarga",
        items: ["Riwayat Penyakit Keluarga [D]"],
      },
      {
        id: "a4",
        code: "A4",
        title: "Riwayat Psikososial, Seksual & Spiritual",
        items: [
          "Riwayat Sosial, Personal & Ekonomi [D]",
          "Riwayat Spiritual [D]",
          "Riwayat Seksual [D]",
          "Riwayat Adiksi [D]",
          "Riwayat Konsumsi Alkohol [D]",
          "Hubungan Keluarga & Sosial [D]",
          "Orientasi Seksual & Identitas Gender [D]",
        ],
      },
      {
        id: "a5",
        code: "A5",
        title: "Review of Systems",
        items: ["Review of Systems [D]"],
      },
      {
        id: "a6",
        code: "A6",
        title: "Dokumentasi & Fungsi Harian",
        items: ["Mencatat Anamnesis [D]", "Activity of Daily Living (ADL) [D]"],
      },
    ],
  },
  {
    id: "b",
    code: "B",
    title: "Anamnesis & Asesmen Khusus",
    subnodes: [
      {
        id: "b1",
        code: "B1",
        title: "Anak",
        items: [
          "Anamnesis Anak [D]",
          "Kurva Pertumbuhan CDC 2000 [D]",
          "Pengukuran Tekanan Darah pada Anak [D]",
          "Pemeriksaan Fisik Anak [15s]",
        ],
      },
      {
        id: "b2",
        code: "B2",
        title: "Psikiatri & Geriatri",
        items: [
          "Geriatric Depression Scale (GDS-15) [D]",
          "Lawton Instrumental Activities of Daily Living (IADLs) [D]",
          "Mini Cog dan Clock Drawing Test [D]",
          "Mini Mental State Examination (MMSE) [D]",
        ],
      },
      {
        id: "b3",
        code: "B3",
        title: "Komunikasi & Konseling",
        items: [
          "Anamnesis Klinis (Sacred Seven-Fundamental Four) & Komunikasi Empatik (SPIKES) [15s]",
          "Breaking Bad News [D]",
          "Konseling [D]",
        ],
      },
      {
        id: "b4",
        code: "B4",
        title: "Keterampilan Klinis Dasar",
        items: [
          "Penulisan Resep Rasional (Dewasa-Anak) & Keterampilan Prosedural Dasar (IV-Kateter-NGT) [15s]",
        ],
      },
      {
        id: "b5",
        code: "B5",
        title: "Asesmen Terpadu",
        items: ["Asesmen Khusus Anak, Psikiatri & Geriatri (OSCE) [D]"],
      },
    ],
  },
  {
    id: "c",
    code: "C",
    title: "Obstetri & Antenatal",
    subnodes: [
      {
        id: "c1",
        code: "C1",
        title: "Anamnesis & Kunjungan Awal",
        items: [
          "Anamnesis Awal Antenatal [D]",
          "Antenatal Care Umum [D]",
          "Concerns and Attitudes Toward Pregnancy [D]",
          "Concluding the Obstetric Initial Visit [D]",
          "Current Health and Past Pregnancy Clinical History [D]",
          "Past Obstetric History [D]",
          "Plans for Genetic Testing and Aneuploidy Screening [D]",
          "Plans for Postpartum Contraception [D]",
          "Pregnancy Confirmation and Dating [D]",
          "Pregnancy Family History Assessment [D]",
          "Risk Factors for Maternal and Fetal Health [D]",
          "Symptoms of Pregnancy [D]",
        ],
      },
      {
        id: "c2",
        code: "C2",
        title: "Kunjungan Lanjutan & Penunjang",
        items: [
          "Kunjungan Antenatal Lanjutan [D]",
          "Pemeriksaan Penunjang Trimester 1 [D]",
          "Pemeriksaan Penunjang Trimester 2 [D]",
          "Penentuan Usia Gestasi [D]",
          "Penentuan Usia Gestasi & Taksiran Persalinan [D]",
        ],
      },
      {
        id: "c3",
        code: "C3",
        title: "Persalinan",
        items: [
          "Fisiologi & Inisiasi Persalinan [D]",
          "Proses Persalinan [D]",
          "Pemantauan & Tindakan Persalinan [D]",
          "Asuhan Persalinan Kala I [D]",
          "Asuhan Persalinan Kala II [D]",
          "Asuhan Persalinan Kala III-IV [D]",
          "Persalinan Terpadu [D]",
        ],
      },
      {
        id: "c4",
        code: "C4",
        title: "Pemeriksaan Obstetri",
        items: [
          "Pemeriksaan Fisik Muskuloskeletal (Look-Feel-Move) & Obstetri (Leopold-VT) [15s]",
        ],
      },
    ],
  },
  {
    id: "d",
    code: "D",
    title: "Neonatal & Resusitasi",
    subnodes: [
      {
        id: "d1",
        code: "D1",
        title: "Resusitasi Neonatal",
        items: [
          "Langkah Awal dan Airway [D]",
          "Breathing [D]",
          "Circulation [D]",
          "Drug and Fluid [D]",
          "Penilaian Awal Bayi Baru Lahir [D]",
          "Persiapan Resusitasi Pada Bayi Baru Lahir [D]",
          "Resusitasi, Stabilisasi & Transportasi Neonatal [D]",
        ],
      },
      {
        id: "d2",
        code: "D2",
        title: "Pemeriksaan & Kelainan Neonatal",
        items: [
          "Kelainan Bawaan Pada Bayi Baru Lahir [D]",
          "Pemeriksaan Fisik Neonatal [15s]",
        ],
      },
    ],
  },
];

export function stripOsceBadge(label: string): { cleanLabel: string; badge: string | null } {
  const m = label.match(/\s*\[(D|15s)\]\s*$/i);
  if (!m) return { cleanLabel: label.trim(), badge: null };
  return {
    cleanLabel: label.replace(/\s*\[(D|15s)\]\s*$/i, "").trim(),
    badge: m[1],
  };
}

export function classifyOsceLessonCategory(
  group: string,
  title: string
): OsceCategoryKey {
  const probe = `${group} ${title}`.toLowerCase();
  if (/keterampilan|prosedur|resusitasi|bls|acls|rjp|kateter|infus|jahit|resep|koas|outpatient/.test(probe)) {
    return "keterampilan-klinis";
  }
  if (/psikiatri|psychiatr|mental|kognitif|persepsi|mood|afek/.test(probe)) {
    return "psikiatri";
  }
  if (/pemeriksaan fisik|physical|tanda vital|ttv|jantung|paru|abdomen|neurolog|mata|eyes|muskuloskeletal|leopold/.test(probe)) {
    return "pemeriksaan-fisik";
  }
  return "anamnesis";
}
export const PEMERIKSAAN_FISIK_SECTIONS: OsceSectionNode[] = [
  {
    id: "a",
    code: "A",
    title: "Prinsip, Persiapan & Komunikasi",
    subnodes: [
      {
        id: "a1",
        code: "A1",
        title: "Pendekatan, Kenyamanan & Persiapan",
        items: [
          "Adaptasi Pemeriksaan Fisik [15s]",
          "Membuat Pasien Nyaman [D]",
          "Menyesuaikan Lingkungan [D]",
          "Pendekatan kepada Pasien [D]",
          "Pencegahan Standar dan Universal [D]",
          "Periksa Peralatan [D]",
          "Urutan Pemeriksaan [D]",
        ],
      },
      {
        id: "a2",
        code: "A2",
        title: "Dokumentasi",
        items: ["Contoh Laporan Klinis [D]"],
      },
      {
        id: "a3",
        code: "A3",
        title: "Stasiun/OSCE",
        items: ["Persiapan Stasiun, Pemeriksaan Umum, GCS & Tanda Vital (PE0–PE2) [15s]"],
      },
    ],
  },
  {
    id: "b",
    code: "B",
    title: "Tanda Vital & Antropometri",
    subnodes: [
      {
        id: "b1",
        code: "B1",
        title: "TTV & Pengukuran Dasar",
        items: [
          "Tanda-Tanda Vital (TTV) [15s]",
          "Suhu Inti Tubuh [D]",
          "Penilaian Laju dan Irama Pernapasan [D]",
          "Memeriksa Denyut Nadi Arteri (HR), Detak Jantung [D]",
          "Tinggi, Berat & BMI [D]",
        ],
      },
      {
        id: "b2",
        code: "B2",
        title: "Tekanan Darah (TKD)",
        items: [
          "Klasifikasi TKD Normal dan Abnormal [D]",
          "Memilih dan Menempatkan Manset TKD [D]",
          "Prosedur Pengukuran TKD [D]",
          "Situasi Khusus Terkait Pasien dalam Pengukuran TKD [D]",
          "TKD Persiapan Pasien [D]",
          "TKD Sphygmomanometer [D]",
        ],
      },
    ],
  },
  {
    id: "c",
    code: "C",
    title: "Pemeriksaan Umum, Kulit, Kepala-Leher",
    subnodes: [
      {
        id: "c1",
        code: "C1",
        title: "Umum & Kulit",
        items: ["Penampilan Umum [D]", "Pemeriksaan Kulit [D]"],
      },
      {
        id: "c2",
        code: "C2",
        title: "Kepala, Leher & Vaskular Leher",
        items: [
          "Pemeriksaan Kepala [15s]",
          "Pemeriksaan Leher [15s]",
          "Pemeriksaan Arteri Karotis [D]",
          "Tekanan Vena Jugularis (JVP) [D]",
          "Pemeriksaan Fisik Tanda Vital-Kepala Leher & Kelenjar Getah Bening [15s]",
        ],
      },
      {
        id: "c3",
        code: "C3",
        title: "Mata & THT",
        items: [
          "Pemeriksaan Mata [D]",
          "Perangkat Lunak dalam Tes Hirschberg [D]",
          "Pemeriksaan THT [D]",
        ],
      },
      {
        id: "c4",
        code: "C4",
        title: "Regional OSCE",
        items: ["Pemeriksaan Fisik Regional Kepala, Leher, Toraks & Jantung (OSCE) [15s]"],
      },
    ],
  },
  {
    id: "d",
    code: "D",
    title: "Kardiovaskular & Pulmonologi",
    subnodes: [
      {
        id: "d1",
        code: "D1",
        title: "Jantung — Inspeksi, Palpasi & Auskultasi",
        items: [
          "Inspeksi Jantung [D]",
          "Palpasi Jantung [D]",
          "Auskultasi Jantung [D]",
          "Ictus Cordis Apical Impulse Point of Maximal Impul [D]",
          "Heaves and Thrills Examination [D]",
          "Palpating Heart Sounds (S1, S2, S3, and S4) [D]",
        ],
      },
      {
        id: "d2",
        code: "D2",
        title: "Murmur & Area Jantung",
        items: [
          "Identifikasi Murmur Jantung [D]",
          "Intensity and Grade Heart Murmurs [D]",
          "Pitch & Quality of Murmurs [D]",
          "Shape of Heart Murmurs [D]",
          "Timing of Heart Murmurs [D]",
          "Aortic Outflow Tract Examination [D]",
          "Pulmonary Artery Examination [D]",
          "Right Ventricular Area Examination [D]",
        ],
      },
      {
        id: "d3",
        code: "D3",
        title: "Pemeriksaan Jantung Terpadu",
        items: ["PCD, Pemeriksaan Jantung [15s]", "Pemeriksaan Jantung Umum [15s]"],
      },
      {
        id: "d4",
        code: "D4",
        title: "Toraks & Paru",
        items: [
          "Pemeriksaan Toraks Anterior [15s]",
          "Pemeriksaan Toraks Posterior & Paru [15s]",
          "Pemeriksaan Fisik Kardiovaskular & Pulmonologi [15s]",
        ],
      },
    ],
  },
  {
    id: "e",
    code: "E",
    title: "Abdomen",
    subnodes: [
      {
        id: "e1",
        code: "E1",
        title: "Pemeriksaan Abdomen",
        items: ["Pemeriksaan Abdomen [15s]"],
      },
    ],
  },
  {
    id: "f",
    code: "F",
    title: "Neurologi",
    subnodes: [
      {
        id: "f1",
        code: "F1",
        title: "Status Mental & GCS",
        items: ["Glasgow Coma Scale (GCS) [D]"],
      },
      {
        id: "f2",
        code: "F2",
        title: "Saraf Kranial & Meningeal",
        items: ["Pemeriksaan Saraf Kranialis (CN) [15s]", "Rangsang Meningeal [D]"],
      },
      {
        id: "f3",
        code: "F3",
        title: "Motorik, Sensorik & Refleks",
        items: [
          "Reflex Motorik General, Fisiologis & Patologis [D]",
          "Sensorik Ekseroseptif, Proprioseptif & Serebral Ko [D]",
          "Koordinasi [D]",
        ],
      },
      {
        id: "f4",
        code: "F4",
        title: "Neurologi Terpadu",
        items: [
          "Pemeriksaan Fisik Neurologis [15s]",
          "Pemeriksaan Fisik Abdomen & Neurologi (GCS-Saraf Kranial-Motorik) [15s]",
        ],
      },
    ],
  },
  {
    id: "g",
    code: "G",
    title: "Muskuloskeletal & Regional",
    subnodes: [
      {
        id: "g1",
        code: "G1",
        title: "Ekstremitas, Sendi & Tulang Belakang",
        items: [
          "Pemeriksaan Ekstremitas [D]",
          "Bahu [D]",
          "Sikut [D]",
          "Pergelangan Telapak Tangan [D]",
          "Panggul [D]",
          "Lutut [D]",
          "Betis [D]",
          "Pergelangan Kaki [D]",
          "Telapak kaki [D]",
          "Tulang Belakang [D]",
          "Pemeriksaan Punggung [D]",
        ],
      },
      {
        id: "g2",
        code: "G2",
        title: "Tes Ortopedi — Bahu, Siku & Tangan",
        items: [
          "Apprehension Test, Ligamen Glenohumeral (GHL) [D]",
          "Finkelstein's Test, Tendon Ibu Jari [D]",
          "Golfer’s elbow, Medial Epikondilitis [D]",
          "Tennis elbow, Lateral Epikondilitis [D]",
        ],
      },
      {
        id: "g3",
        code: "G3",
        title: "Tes Ortopedi — Panggul & Lutut",
        items: [
          "Patrick FABER test, Sendi Panggul [D]",
          "Thomas’s test, Illiopsoas Muscle [D]",
          "Trendelenburg’s test, Hip abductor [D]",
          "Lachman’s test, Anterior Cruciate Ligament (ACL) [D]",
          "Anterior drawer test, Anterior Cruciate Ligament ( [D]",
          "McMurray’s test (Valgus Varus), Meniskus [D]",
          "Valgus (X) Stress Test, Medial Collateral Ligament [D]",
          "Varus (O) Stress Test, Lateral Collateral Ligament [D]",
        ],
      },
      {
        id: "g4",
        code: "G4",
        title: "Tes Ortopedi — Ankle, Foot & Spine",
        items: [
          "Ankle Anterior Drawer Test, Anterior Talofibular L [D]",
          "Talar Tilt Test, Lateral Ligament (Primarily CFL [D]",
          "Windlass test, Plantar Fascia [D]",
          "Slump test, Lumbar spine [D]",
        ],
      },
      {
        id: "g5",
        code: "G5",
        title: "Nyeri",
        items: ["Pain atau Nyeri [D]"],
      },
    ],
  },
  {
    id: "h",
    code: "H",
    title: "Psikiatri",
    subnodes: [
      {
        id: "h1",
        code: "H1",
        title: "Pemeriksaan Psikiatri Umum",
        items: [
          "Asesmen Bicara & Bahasa [D]",
          "Asesmen Fungsi Kognitif Luhur [D]",
          "Asesmen Mood [D]",
          "Asesmen Penampilan & Perilaku [D]",
          "Asesmen Persepsi [D]",
          "Asesmen Proses & Isi Pikir [D]",
          "Pemeriksaan Status Mental [D]",
        ],
      },
      {
        id: "h2",
        code: "H2",
        title: "Mental Health Examination",
        items: ["Diagnostic and Statistical Manual of Mental Disord [D]"],
      },
      {
        id: "h3",
        code: "H3",
        title: "Perceptions Assessment",
        items: [
          "Attention Functions [D]",
          "Cognitive Functions [D]",
          "Insight Functions [D]",
          "Judgment Functions [D]",
          "Memory Functions [D]",
          "Orientation Functions [D]",
        ],
      },
    ],
  },
];

export const PSIKIATRI_SECTIONS: OsceSectionNode[] = [
  {
    id: "ps-1",
    code: "PS-1",
    title: "Status Mental & Referensi Dasar",
    subnodes: [
      {
        id: "ps-1a",
        code: "PS-1A",
        title: "Pemeriksaan Status Mental",
        items: [
          "Pemeriksaan Status Mental",
          "Diagnostic and Statistical Manual of Mental Disorders",
        ],
      },
    ],
  },
  {
    id: "ps-2",
    code: "PS-2",
    title: "Perilaku, Mood & Bahasa",
    subnodes: [
      {
        id: "ps-2a",
        code: "PS-2A",
        title: "Asesmen Klinis Psikiatri",
        items: [
          "Asesmen Penampilan & Perilaku",
          "Asesmen Mood",
          "Asesmen Bicara & Bahasa",
        ],
      },
    ],
  },
  {
    id: "ps-3",
    code: "PS-3",
    title: "Persepsi, Pikiran & Fungsi Kognitif",
    subnodes: [
      {
        id: "ps-3a",
        code: "PS-3A",
        title: "Persepsi & Proses Pikir",
        items: ["Asesmen Persepsi", "Asesmen Proses & Isi Pikir"],
      },
      {
        id: "ps-3b",
        code: "PS-3B",
        title: "Fungsi Kognitif Luhur & Domain",
        items: [
          "Asesmen Fungsi Kognitif Luhur",
          "Attention Functions",
          "Cognitive Functions",
          "Insight Functions",
          "Judgment Functions",
          "Memory Functions",
          "Orientation Functions",
        ],
      },
    ],
  },
];

export function getSectionsForCategory(category: OsceCategoryKey): OsceSectionNode[] {
  if (category === "anamnesis") return ANAMNESIS_SECTIONS;
  if (category === "pemeriksaan-fisik") return PEMERIKSAAN_FISIK_SECTIONS;
  if (category === "psikiatri") return PSIKIATRI_SECTIONS;
  return [];
}
