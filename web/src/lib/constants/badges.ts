export type PersonaBadgeGroup = "interest" | "vibe";

export type PersonaIconKey =
  | "baby"
  | "scissors"
  | "stethoscope"
  | "smile"
  | "heart"
  | "brain"
  | "feather"
  | "sun"
  | "wind"
  | "eye"
  | "scan"
  | "scale"
  | "clipboard"
  | "moon"
  | "coffee"
  | "layers"
  | "timer"
  | "shield"
  | "bell"
  | "flame"
  | "compass"
  | "book";

export interface PersonaBadge {
  id: string;
  label: string;
  shortLabel: string;
  code?: string;
  group: PersonaBadgeGroup;
  icon: PersonaIconKey;
  accent: string;
  toneBg: string;
  toneBorder: string;
}

export const PERSONA_BADGES: PersonaBadge[] = [
  // Minat Spesialis (Clinical Track — monogram 4 huruf & muted jewel-tone)
  {
    id: "tag:obgyn",
    label: "Obstetri & Ginekologi",
    shortLabel: "ObsGyn",
    code: "OBGY",
    group: "interest",
    icon: "baby",
    accent: "#9a3f5c",
    toneBg: "rgba(154, 63, 92, 0.08)",
    toneBorder: "rgba(154, 63, 92, 0.28)",
  },
  {
    id: "tag:bedah",
    label: "Ilmu Bedah",
    shortLabel: "Bedah",
    code: "SURG",
    group: "interest",
    icon: "scissors",
    accent: "#2d5f6e",
    toneBg: "rgba(45, 95, 110, 0.08)",
    toneBorder: "rgba(45, 95, 110, 0.28)",
  },
  {
    id: "tag:interna",
    label: "Penyakit Dalam",
    shortLabel: "Interna",
    code: "IPD",
    group: "interest",
    icon: "stethoscope",
    accent: "#1f5c4d",
    toneBg: "rgba(31, 92, 77, 0.09)",
    toneBorder: "rgba(31, 92, 77, 0.30)",
  },
  {
    id: "tag:pediatri",
    label: "Ilmu Kesehatan Anak",
    shortLabel: "Pediatri",
    code: "PEDI",
    group: "interest",
    icon: "smile",
    accent: "#27717b",
    toneBg: "rgba(39, 113, 123, 0.08)",
    toneBorder: "rgba(39, 113, 123, 0.28)",
  },
  {
    id: "tag:kardio",
    label: "Kardiologi",
    shortLabel: "Kardio",
    code: "CARD",
    group: "interest",
    icon: "heart",
    accent: "#9e3240",
    toneBg: "rgba(158, 50, 64, 0.08)",
    toneBorder: "rgba(158, 50, 64, 0.28)",
  },
  {
    id: "tag:neuro",
    label: "Neurologi",
    shortLabel: "Neurologi",
    code: "NEUR",
    group: "interest",
    icon: "brain",
    accent: "#4a4e8c",
    toneBg: "rgba(74, 78, 140, 0.08)",
    toneBorder: "rgba(74, 78, 140, 0.28)",
  },
  {
    id: "tag:psikiatri",
    label: "Psikiatri",
    shortLabel: "Psikiatri",
    code: "PSYC",
    group: "interest",
    icon: "feather",
    accent: "#61517b",
    toneBg: "rgba(97, 81, 123, 0.08)",
    toneBorder: "rgba(97, 81, 123, 0.28)",
  },
  {
    id: "tag:derma",
    label: "Dermatologi & Venereologi",
    shortLabel: "Dermato",
    code: "DERM",
    group: "interest",
    icon: "sun",
    accent: "#9a5b2c",
    toneBg: "rgba(154, 91, 44, 0.08)",
    toneBorder: "rgba(154, 91, 44, 0.28)",
  },
  {
    id: "tag:anestesi",
    label: "Anestesiologi",
    shortLabel: "Anestesi",
    code: "ANES",
    group: "interest",
    icon: "wind",
    accent: "#2e6176",
    toneBg: "rgba(46, 97, 118, 0.08)",
    toneBorder: "rgba(46, 97, 118, 0.28)",
  },
  {
    id: "tag:mata_tht",
    label: "Mata & THT-KL",
    shortLabel: "Mata / THT",
    code: "OPTH",
    group: "interest",
    icon: "eye",
    accent: "#596a3a",
    toneBg: "rgba(89, 106, 58, 0.08)",
    toneBorder: "rgba(89, 106, 58, 0.28)",
  },
  {
    id: "tag:radiologi",
    label: "Radiologi",
    shortLabel: "Radiologi",
    code: "RADI",
    group: "interest",
    icon: "scan",
    accent: "#3d5066",
    toneBg: "rgba(61, 80, 102, 0.08)",
    toneBorder: "rgba(61, 80, 102, 0.28)",
  },
  {
    id: "tag:forensik",
    label: "Forensik & Medikolegal",
    shortLabel: "Forensik",
    code: "FORN",
    group: "interest",
    icon: "scale",
    accent: "#65473b",
    toneBg: "rgba(101, 71, 59, 0.08)",
    toneBorder: "rgba(101, 71, 59, 0.28)",
  },

  // Vibe & Persona Sejawat (ikon unik & nuansa hangat editorial)
  {
    id: "tag:oscephobia",
    label: "OSCEphobia",
    shortLabel: "OSCEphobia",
    group: "vibe",
    icon: "clipboard",
    accent: "#a4553a",
    toneBg: "rgba(164, 85, 58, 0.09)",
    toneBorder: "rgba(164, 85, 58, 0.28)",
  },
  {
    id: "tag:jaga_malam",
    label: "Pejuang Jaga Malam",
    shortLabel: "Jaga Malam",
    group: "vibe",
    icon: "moon",
    accent: "#404a78",
    toneBg: "rgba(64, 74, 120, 0.09)",
    toneBorder: "rgba(64, 74, 120, 0.28)",
  },
  {
    id: "tag:kopi_iv",
    label: "Kopi IV Drip",
    shortLabel: "Kopi IV Drip",
    group: "vibe",
    icon: "coffee",
    accent: "#6e4730",
    toneBg: "rgba(110, 71, 48, 0.09)",
    toneBorder: "rgba(110, 71, 48, 0.28)",
  },
  {
    id: "tag:anki_addict",
    label: "Anki Addict",
    shortLabel: "Anki Addict",
    group: "vibe",
    icon: "layers",
    accent: "#2e6456",
    toneBg: "rgba(46, 100, 86, 0.09)",
    toneBorder: "rgba(46, 100, 86, 0.28)",
  },
  {
    id: "tag:tim_sks",
    label: "Tim SKS",
    shortLabel: "Tim SKS",
    group: "vibe",
    icon: "timer",
    accent: "#9a641b",
    toneBg: "rgba(154, 100, 27, 0.09)",
    toneBorder: "rgba(154, 100, 27, 0.28)",
  },
  {
    id: "tag:preklinik_survivor",
    label: "Preklinik Survivor",
    shortLabel: "Preklinik Survivor",
    group: "vibe",
    icon: "shield",
    accent: "#286561",
    toneBg: "rgba(40, 101, 97, 0.09)",
    toneBorder: "rgba(40, 101, 97, 0.28)",
  },
  {
    id: "tag:koas_siap",
    label: "Koas Siap Panggil",
    shortLabel: "Koas Siap Panggil",
    group: "vibe",
    icon: "bell",
    accent: "#3a556a",
    toneBg: "rgba(58, 85, 106, 0.09)",
    toneBorder: "rgba(58, 85, 106, 0.28)",
  },
  {
    id: "tag:ukmppd_grind",
    label: "Pejuang UKMPPD",
    shortLabel: "Pejuang UKMPPD",
    group: "vibe",
    icon: "flame",
    accent: "#a24c28",
    toneBg: "rgba(162, 76, 40, 0.09)",
    toneBorder: "rgba(162, 76, 40, 0.28)",
  },
  {
    id: "tag:stetoskop_ilang",
    label: "Stetoskop Sering Hilang",
    shortLabel: "Stetoskop Hilang",
    group: "vibe",
    icon: "compass",
    accent: "#6c5268",
    toneBg: "rgba(108, 82, 104, 0.09)",
    toneBorder: "rgba(108, 82, 104, 0.28)",
  },
  {
    id: "tag:baca_harrison",
    label: "Kolektor PDF Harrison",
    shortLabel: "Kolektor Harrison",
    group: "vibe",
    icon: "book",
    accent: "#7a3946",
    toneBg: "rgba(122, 57, 70, 0.09)",
    toneBorder: "rgba(122, 57, 70, 0.28)",
  },
];

const BADGE_MAP = new Map<string, PersonaBadge>(
  PERSONA_BADGES.map((b) => [b.id, b])
);

export function getPersonaBadge(token: string): PersonaBadge | null {
  return BADGE_MAP.get(token) ?? null;
}

const MEDICAL_ACRONYMS: Record<string, string> = {
  osce: "OSCE",
  ukmppd: "UKMPPD",
  ekg: "EKG",
  ecg: "ECG",
  gcs: "GCS",
  gerd: "GERD",
  aki: "AKI",
  ckd: "CKD",
  hiv: "HIV",
  aids: "AIDS",
  tb: "TB",
  tbc: "TBC",
  dm: "DM",
  agd: "AGD",
  abg: "ABG",
  bph: "BPH",
  ppok: "PPOK",
  copd: "COPD",
  sle: "SLE",
  ebm: "EBM",
  pico: "PICO",
  prisma: "PRISMA",
  tht: "THT",
  kl: "KL",
  ikm: "IKM",
  dan: "dan",
  di: "di",
  ke: "ke",
  pada: "pada",
  untuk: "untuk",
  dengan: "dengan",
};

export function humanizeSlugTitle(slugPart: string): string {
  const cleaned = slugPart
    .replace(/^\/+|\/+$/g, "")
    .split("/")
    .pop() ?? slugPart;
  const words = cleaned
    .replace(/[-_]+/g, " ")
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (words.length === 0) return "Modul Materi";

  return words
    .map((w, idx) => {
      const lower = w.toLowerCase();
      if (MEDICAL_ACRONYMS[lower]) {
        const mapped = MEDICAL_ACRONYMS[lower];
        return idx === 0 ? mapped.charAt(0).toUpperCase() + mapped.slice(1) : mapped;
      }
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(" ");
}

export function inferSubjectMetaFromSlug(rawSlug: string): {
  code: string;
  label: string;
} {
  const parts = rawSlug
    .toLowerCase()
    .trim()
    .split("/")
    .filter(Boolean);
  const prefixes = new Set(["materi", "skdi", "konsep"]);
  const sys = parts.length > 1 && prefixes.has(parts[0]) ? parts[1] : (parts[0] ?? "");

  if (sys === "gawat-darurat" || sys === "igd" || sys === "emergensi") {
    return { code: "EMER", label: "Gawat Darurat" };
  }
  if (sys.startsWith("bedah")) return { code: "SURG", label: "Bedah" };
  if (sys.startsWith("endokrin")) return { code: "ENDO", label: "Endokrinologi" };
  if (sys.startsWith("gastro")) return { code: "GAST", label: "Gastrointestinal" };
  if (sys.startsWith("hemato")) return { code: "HEMO", label: "Hematoimunologi" };
  if (sys.includes("komunitas") || sys.includes("ilmu-dasar")) {
    return { code: "IKMK", label: "Ilmu Dasar & Komunitas" };
  }
  if (sys.includes("infeksi") || sys.includes("tropis")) {
    return { code: "TROP", label: "Infeksi Tropis" };
  }
  if (sys.startsWith("intergumen") || sys.startsWith("integumen") || sys.startsWith("derm")) {
    return { code: "DERM", label: "Integumen" };
  }
  if (sys.startsWith("kardio") || sys.startsWith("cardio")) {
    return { code: "CARD", label: "Kardiovaskular" };
  }
  if (sys === "mata" || sys.startsWith("oftal") || sys.startsWith("opht")) {
    return { code: "OPTH", label: "Mata" };
  }
  if (sys.startsWith("muskulo") || sys.startsWith("orto") || sys.startsWith("orth")) {
    return { code: "ORTH", label: "Muskuloskeletal" };
  }
  if (sys.startsWith("nefro") || sys.includes("urologi")) {
    return { code: "NEFR", label: "Nefrologi & Urologi" };
  }
  if (sys.startsWith("neuro")) return { code: "NEUR", label: "Neurologi" };
  if (sys.startsWith("pediatri") || sys.includes("neonat")) {
    return { code: "PEDI", label: "Pediatri & Neonatal" };
  }
  if (sys.startsWith("psikiatri") || sys.startsWith("psych")) {
    return { code: "PSYC", label: "Psikiatri" };
  }
  if (sys.startsWith("pulmo")) return { code: "PULM", label: "Pulmonologi" };
  if (
    sys.startsWith("reproduksi") ||
    sys.startsWith("obsgyn") ||
    sys.startsWith("obgyn") ||
    sys.startsWith("obstetri")
  ) {
    return { code: "OBGY", label: "Reproduksi" };
  }
  if (sys.startsWith("tht")) return { code: "THTK", label: "THT-KL" };
  if (
    sys === "basic-science" ||
    sys === "konsep" ||
    sys.includes("kedokteran-dasar") ||
    sys === "dasar"
  ) {
    return { code: "BASE", label: "Konsep" };
  }
  if (sys.startsWith("farmako") || sys === "drug") {
    return { code: "DRUG", label: "Farmakologi" };
  }
  if (sys.includes("interpretasi") || sys.includes("penunjang")) {
    return { code: "INTR", label: "Interpretasi Penunjang" };
  }
  if (sys.includes("osce") || sys.includes("keterampilan")) {
    return { code: "OSCE", label: "OSCE & Keterampilan Klinis" };
  }
  if (sys.startsWith("penelitian") || sys.startsWith("riset") || sys.startsWith("ebm")) {
    return { code: "RSET", label: "Penelitian & EBM" };
  }

  return { code: "MOD", label: "Materi" };
}

export interface ModuleLookupEntry {
  canonicalSlug: string;
  title: string;
  systemName: string;
  systemCode: string;
}

export function resolveModulePresentation(
  rawSlug: string,
  byFullSlug: Map<string, ModuleLookupEntry>,
  byLeafSlug: Map<string, ModuleLookupEntry>
): ModuleLookupEntry {
  const cleaned = rawSlug
    .trim()
    .replace(/^\/+|\/+$/g, "")
    .replace(/^(materi|skdi|konsep)\//i, "");
  const lower = cleaned.toLowerCase();

  const exact = byFullSlug.get(lower);
  if (exact) return exact;

  const leaf = lower.split("/").pop() ?? lower;
  const byLeaf = byLeafSlug.get(leaf);
  if (byLeaf) return byLeaf;

  const inferred = inferSubjectMetaFromSlug(cleaned);
  return {
    canonicalSlug: cleaned,
    title: humanizeSlugTitle(leaf),
    systemName: inferred.label,
    systemCode: inferred.code,
  };
}
