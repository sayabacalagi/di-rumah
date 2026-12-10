export interface ParsedOsceItem {
  code: string | null;
  title: string;
  badge: string | null;
}

const KEEP_UPPER = new Set([
  "OSCE",
  "EKG",
  "ECG",
  "ANC",
  "PICO",
  "PRISMA",
  "EBM",
  "EBCR",
  "CXR",
  "GCS",
  "BMI",
  "TTV",
  "ENT",
  "LAB",
  "AGD",
  "ABG",
  "TDM",
  "PCR",
  "TB",
  "BTA",
  "ZN",
  "KOH",
  "AMT",
  "MMSE",
  "GDS-15",
  "ADL",
  "MFS",
  "CN",
  "OBS",
  "PD",
  "NN",
  "PSY",
  "SKDI",
  "ATLS",
  "BLS",
  "ACLS",
  "IKM",
  "SKN",
  "X-RAY",
  "P-DRUGS",
  "I–IV",
  "I–XII",
]);

function normalizeCapsWord(word: string): string {
  const clean = word.replace(/^[^A-Za-z0-9]+|[^A-Za-z0-9]+$/g, "");
  if (!clean) return word;
  if (KEEP_UPPER.has(clean.toUpperCase())) return word.toUpperCase();
  if (/^(AN|PE)\d+/i.test(clean)) return word.toUpperCase();
  if (clean.length <= 2 && /^[A-Z]+$/.test(clean)) return word;
  return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
}

export function cleanOsceSubtitle(raw: string): string {
  const stripped = raw.replace(/^\[OSCE\]\s*/i, "").trim();
  const letters = stripped.replace(/[^A-Za-z]/g, "");
  const upperRatio =
    letters.length > 0
      ? (stripped.replace(/[^A-Z]/g, "").length / letters.length)
      : 0;

  if (upperRatio < 0.7) return stripped;
  return stripped
    .split(/\s+/)
    .map(normalizeCapsWord)
    .join(" ");
}

export function formatSubgroupLabel(raw: string): string {
  let s = raw.trim();
  s = s.replace(/^LAB\s*[—–-]\s*/i, "");
  s = s.replace(/\s*\[PUASA[^\]]*\]/i, "");
  s = s.replace(/\s*\([^)]*\)\s*$/g, "").trim();

  const letters = s.replace(/[^A-Za-z]/g, "");
  const upperRatio =
    letters.length > 0 ? s.replace(/[^A-Z]/g, "").length / letters.length : 0;

  if (upperRatio >= 0.7) {
    s = s
      .split(/\s+/)
      .map(normalizeCapsWord)
      .join(" ");
  }

  return s.length > 34 ? `${s.slice(0, 33).trim()}…` : s;
}

export function parseOsceItem(raw: string): ParsedOsceItem {
  let text = raw.trim();
  let badge: string | null = null;

  const fastingMatch = text.match(/\s*\[(Puasa[^\]]+)\]/i);
  if (fastingMatch) {
    badge = fastingMatch[1].trim();
    text = text.replace(fastingMatch[0], "").trim();
  }

  // Format: [PD.AN] Anamnesis Anak | [OBS.1] Proses Persalinan | [CXR] Paru-paru
  const bracketCode = text.match(/^\[([A-Za-z0-9._-]+)\]\s+(.+)$/);
  if (bracketCode) {
    return {
      code: bracketCode[1],
      title: bracketCode[2].trim(),
      badge,
    };
  }

  // Format: AN1, Informasi Awal | PE14-A, Genital... | PCD, Pemeriksaan Jantung
  const commaCode = text.match(/^([A-Z]{2,4}\d*(?:-[A-Z0-9]+)?),\s+(.+)$/);
  if (commaCode) {
    return {
      code: commaCode[1],
      title: commaCode[2].trim(),
      badge,
    };
  }

  return { code: null, title: text, badge };
}

export interface SystemCluster<T extends { slug: string; name: string }> {
  id: string;
  label: string;
  description: string;
  items: T[];
}

const ORGAN_KEYWORDS = [
  "kardio",
  "pulmo",
  "respir",
  "neuro",
  "saraf",
  "gastro",
  "digest",
  "hepato",
  "nefro",
  "ginjal",
  "uro",
  "endokrin",
  "metab",
  "hemato",
  "imun",
  "muskulo",
  "intergumen",
  "integumen",
  "kulit",
  "dermat",
  "indera",
  "mata",
  "oftal",
  "tht",
  "reprod",
];

const CLINICAL_KEYWORDS = [
  "bedah",
  "obsgyn",
  "obstet",
  "ginek",
  "pediatri",
  "anak",
  "psikiatri",
  "jiwa",
  "osce",
  "anestesi",
  "emergen",
  "gawat",
  "radiologi",
  "geriatri",
  "gizi",
  "nutrisi",
  "rehab",
  "onkologi",
  "infeksi",
  "tropis",
];

const BASIC_KEYWORDS = [
  "farmako",
  "bioetik",
  "etik",
  "forensik",
  "ikm",
  "skn",
  "kesehatan",
  "komunitas",
  "epidemi",
  "biostat",
  "ebm",
  "riset",
  "metodologi",
  "anatomi",
  "fisiologi",
  "biokimia",
  "histologi",
  "patologi",
  "mikrobio",
  "parasit",
  "genetik",
  "biologi",
  "sel",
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

  const all: SystemCluster<T>[] = [
    {
      id: "organ",
      label: "Sistem Organ",
      description: "Fisiologi, patofisiologi, dan pendekatan klinis berbasis sistem organ.",
      items: organ,
    },
    {
      id: "clinical",
      label: "Klinis, Stase & OSCE",
      description: "Keterampilan klinis, kegawatdaruratan, dan persiapan stase koas.",
      items: clinical,
    },
    {
      id: "basic",
      label: "Ilmu Dasar, Farmakologi & Komunitas",
      description: "Fondasi biomedis, terapi rasional, bioetika, dan kesehatan masyarakat.",
      items: basic,
    },
    {
      id: "other",
      label: "Modul Lainnya",
      description: "Topik pelengkap lintas blok dan persiapan ujian.",
      items: other,
    },
  ];

  return all.filter((c) => c.items.length > 0);
}
