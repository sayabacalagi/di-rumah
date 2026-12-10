export interface ParsedOsceItem {
  title: string;
  badge: string | null;
}

const SUBGROUP_OVERRIDES: Record<string, string> = {
  "SEBELUM PEMERIKSAAN FISIK": "Persiapan",
  "PEMERIKSAAN FISIK SISTEMATIS (PE0–PE14)": "Pemeriksaan Sistematis",
  "X-RAY (FOTO RONTGEN DADA)": "Foto Toraks",
  "EKG / ECG": "EKG",
  "LAB — HEMATOLOGI": "Hematologi",
  "LAB — FAAL HATI": "Faal Hati",
  "LAB — FAAL GINJAL": "Faal Ginjal",
  "LAB — DARAH DIABETES & PROFIL PANKREAS": "Diabetes & Pankreas",
  "LAB — PROFIL LIPID [PUASA 8–10 JAM]": "Profil Lipid",
  "LAB — PROFIL JANTUNG": "Profil Jantung",
  "LAB — ELEKTROLIT, AGD, PROSTAT, OSTEOPOROSIS, TDM & LAINNYA": "Elektrolit, AGD & Lainnya",
  "LAB — MIKROBIOLOGI": "Mikrobiologi",
  "PERSALINAN ([OBS])": "Persalinan",
  "ANTENATAL CARE ([ANC])": "Antenatal Care",
  "MATERI FARMAKOLOGI & PERESEPAN": "Farmakologi & Peresepan",
  "GOLONGAN OBAT & SIMTOMATIK": "Golongan Obat",
};

export function getCleanOsceCopy(
  title: string,
  fallbackSubtitle: string
): { title: string; subtitle: string } {
  const t = title.toLowerCase();

  if (t.includes("anamnesis")) {
    return {
      title: "Anamnesis",
      subtitle: "Wawancara klinis yang terarah dan menyeluruh.",
    };
  }
  if (t.includes("pemeriksaan fisik")) {
    return {
      title: "Pemeriksaan Fisik",
      subtitle: "Pemeriksaan sistematis dari kepala hingga kaki.",
    };
  }
  if (t.includes("anak") || t.includes("pediatri")) {
    return {
      title: "Pediatri & Neonatal",
      subtitle: "Evaluasi tumbuh kembang, imunisasi, dan bayi baru lahir.",
    };
  }
  if (t.includes("psikiatri")) {
    return {
      title: "Psikiatri",
      subtitle: "Pemeriksaan status mental dan fungsi kognitif.",
    };
  }
  if (t.includes("penunjang")) {
    return {
      title: "Interpretasi Penunjang",
      subtitle: "Foto toraks, EKG, dan panel laboratorium klinis.",
    };
  }
  if (t.includes("persalinan") || t.includes("antenatal")) {
    return {
      title: "Obstetri & ANC",
      subtitle: "Asuhan kehamilan dan pemantauan persalinan Kala I–IV.",
    };
  }
  if (t.includes("farmakologi") || t.includes("medications")) {
    return {
      title: "Farmakologi & Resep",
      subtitle: "Peresepan rasional, P-drugs, dan golongan obat.",
    };
  }
  if (t.includes("muskuloskeletal")) {
    return {
      title: "Muskuloskeletal",
      subtitle: "Pemeriksaan sendi, otot, dan saraf motorik.",
    };
  }
  if (t.includes("geriatri")) {
    return {
      title: "Geriatri",
      subtitle: "Asesmen fungsional, kognitif, dan risiko jatuh lansia.",
    };
  }
  if (t.includes("saraf") || t.includes("neurologi")) {
    return {
      title: "Neurologi",
      subtitle: "Saraf kranialis, refleks, sensorik, dan koordinasi.",
    };
  }
  if (t.includes("evidence")) {
    return {
      title: "Evidence-Based Medicine",
      subtitle: "PICO, pencarian literatur, PRISMA, dan telaah kritis.",
    };
  }

  const cleanSub = fallbackSubtitle.replace(/^\[OSCE\]\s*/i, "").trim();
  return { title, subtitle: cleanSub };
}

function stripLeadingNumberPrefix(value: string): string {
  return value.replace(/^\s*\d+[\.\)\-\s:]+/, "").replace(/\s{2,}/g, " ").trim();
}

export function formatSubgroupLabel(raw: string): string {
  const key = raw.trim().toUpperCase();
  if (SUBGROUP_OVERRIDES[key]) return SUBGROUP_OVERRIDES[key];

  let s = stripLeadingNumberPrefix(raw);
  s = s.replace(/^LAB\s*[—–-]\s*/i, "");
  s = s.replace(/\s*\[PUASA[^\]]*\]/i, "");
  s = s.replace(/\s*\([^)]*\)\s*$/g, "").trim();
  return s.length > 32 ? `${s.slice(0, 31).trim()}…` : s;
}

export function parseOsceItem(raw: string): ParsedOsceItem {
  let text = raw.trim();
  let badge: string | null = null;

  const fastingMatch = text.match(/\s*\[(Puasa[^\]]+)\]/i);
  if (fastingMatch) {
    badge = fastingMatch[1].trim();
    text = text.replace(fastingMatch[0], "").trim();
  }

  // Hapus prefix kode dalam kurung siku: [PD.AN], [OBS.1], [CXR], [PSY.1], dll.
  text = text.replace(/^\[[A-Za-z0-9._-]+\]\s+/, "");

  // Hapus prefix kode + koma: AN1, AN3-1, PE0, PE14-A, PCD, dll.
  text = text.replace(/^[A-Z]{2,4}\d*(?:-[A-Z0-9]+)?,\s+/, "");

  return { title: text.trim(), badge };
}

export interface SystemCluster<T extends { slug: string; name: string }> {
  id: string;
  label: string;
  description: string;
  items: T[];
}

const ORGAN_KEYWORDS = [
  "kardio", "pulmo", "respir", "neuro", "saraf", "gastro", "digest", "hepato",
  "nefro", "ginjal", "uro", "endokrin", "metab", "hemato", "imun", "muskulo",
  "intergumen", "integumen", "kulit", "dermat", "indera", "mata", "oftal", "tht", "reprod",
];

const CLINICAL_KEYWORDS = [
  "bedah", "obsgyn", "obstet", "ginek", "pediatri", "anak", "psikiatri", "jiwa",
  "osce", "anestesi", "emergen", "gawat", "radiologi", "geriatri", "gizi",
  "nutrisi", "rehab", "onkologi", "infeksi", "tropis",
];

const BASIC_KEYWORDS = [
  "farmako", "bioetik", "etik", "forensik", "ikm", "skn", "kesehatan", "komunitas",
  "epidemi", "biostat", "ebm", "riset", "metodologi", "anatomi", "fisiologi",
  "biokimia", "histologi", "patologi", "mikrobio", "parasit", "genetik", "biologi", "sel",
];

export function clusterSystems<T extends { slug: string; name: string }>(
  systems: T[]
): SystemCluster<T>[] {
  const organ: T[] = [];
  const clinical: T[] = [];
  const basic: T[] = [];
  const other: T[] = [];

  for (const sys of systems) {
    const key = `${sys.slug} ${sys.name}`.toLowerCase();
    if (ORGAN_KEYWORDS.some((kw) => key.includes(kw))) {
      organ.push(sys);
    } else if (CLINICAL_KEYWORDS.some((kw) => key.includes(kw))) {
      clinical.push(sys);
    } else if (BASIC_KEYWORDS.some((kw) => key.includes(kw))) {
      basic.push(sys);
    } else {
      other.push(sys);
    }
  }

  return [
    {
      id: "organ",
      label: "Sistem Organ",
      description: "Pendekatan klinis dan patofisiologi per sistem tubuh.",
      items: organ,
    },
    {
      id: "clinical",
      label: "Klinis & Stase",
      description: "Keterampilan klinis, kegawatdaruratan, dan persiapan koas.",
      items: clinical,
    },
    {
      id: "basic",
      label: "Ilmu Dasar & Komunitas",
      description: "Fondasi biomedis, farmakologi, bioetika, dan kesehatan masyarakat.",
      items: basic,
    },
    {
      id: "other",
      label: "Lainnya",
      description: "Materi pelengkap lintas blok.",
      items: other,
    },
  ].filter((c) => c.items.length > 0);
}
