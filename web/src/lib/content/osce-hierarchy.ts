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
