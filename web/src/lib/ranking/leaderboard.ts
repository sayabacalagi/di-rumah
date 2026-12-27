import { createAdminClient } from "@/lib/supabase/server";

export type RankingPeriod = "all" | "monthly";
export type RankingScope = "global" | "preklinik" | "koas" | "campus" | "materi";
export type SubjectGroup = "skdi" | "pilar";

export interface SubjectDefinition {
  code: string;
  label: string;
  group: SubjectGroup;
}

export const RANKING_SUBJECTS: readonly SubjectDefinition[] = [
  { code: "SURG", label: "Bedah", group: "skdi" },
  { code: "EMER", label: "Gawat Darurat", group: "skdi" },
  { code: "ENDO", label: "Endokrinologi", group: "skdi" },
  { code: "GAST", label: "Gastrointestinal", group: "skdi" },
  { code: "HEMO", label: "Hematoimunologi & Onkologi", group: "skdi" },
  { code: "IKMK", label: "Ilmu Dasar & Komunitas", group: "skdi" },
  { code: "TROP", label: "Infeksi Tropis", group: "skdi" },
  { code: "DERM", label: "Integumen", group: "skdi" },
  { code: "CARD", label: "Kardiovaskular", group: "skdi" },
  { code: "OPHT", label: "Mata", group: "skdi" },
  { code: "ORTH", label: "Muskuloskeletal", group: "skdi" },
  { code: "NEFR", label: "Nefrologi & Urologi", group: "skdi" },
  { code: "NEUR", label: "Neurologi", group: "skdi" },
  { code: "PEDI", label: "Pediatri & Neonatal", group: "skdi" },
  { code: "PSYC", label: "Psikiatri", group: "skdi" },
  { code: "PULM", label: "Pulmonologi", group: "skdi" },
  { code: "OBGY", label: "Reproduksi", group: "skdi" },
  { code: "THTK", label: "THT-KL", group: "skdi" },
  { code: "BASE", label: "Konsep", group: "pilar" },
  { code: "DRUG", label: "Farmakologi", group: "pilar" },
  { code: "INTR", label: "Interpretasi Penunjang", group: "pilar" },
  { code: "OSCE", label: "OSCE & Keterampilan Klinis", group: "pilar" },
  { code: "RSET", label: "Penelitian & EBM", group: "pilar" },
] as const;

const SUBJECT_LABEL_MAP = new Map<string, string>(
  RANKING_SUBJECTS.map((s) => [s.code, s.label])
);

const EMERGENCY_HINT_RE =
  /(gawat|darurat|igd|emergen|syok|shock|acls|atls|bls|resusitasi|triage|triase|keracunan|anafilak|henti-jantung)/i;

export function resolveSubjectCode(moduleSlug: string | null | undefined): string | null {
  if (!moduleSlug) return null;
  const parts = moduleSlug.toLowerCase().trim().split("/").filter(Boolean);
  if (parts.length === 0) return null;

  const pillarPrefixes = new Set(["materi", "skdi", "konsep"]);
  const startIdx = parts.length > 1 && pillarPrefixes.has(parts[0]) ? 1 : 0;
  const sys = parts[startIdx];
  const rest = parts.slice(startIdx + 1).join("/");

  if (sys === "gawat-darurat" || sys === "igd" || sys === "emergensi") return "EMER";
  if (sys === "bedah") return "SURG";
  if (sys.includes("bedah") && sys.includes("gawat")) {
    return EMERGENCY_HINT_RE.test(rest) ? "EMER" : "SURG";
  }
  if (sys.startsWith("endokrin")) return "ENDO";
  if (sys.startsWith("gastro")) return "GAST";
  if (sys.startsWith("hemato")) return "HEMO";
  if (sys.includes("komunitas") || sys.includes("ilmu-dasar")) return "IKMK";
  if (sys.includes("infeksi") || sys.includes("tropis")) return "TROP";
  if (sys.startsWith("intergumen") || sys.startsWith("integumen") || sys.startsWith("derm")) return "DERM";
  if (sys.startsWith("kardio") || sys.startsWith("cardio")) return "CARD";
  if (sys === "mata" || sys.startsWith("oftal") || sys.startsWith("opht")) return "OPHT";
  if (sys.startsWith("muskulo") || sys.startsWith("orto") || sys.startsWith("orth")) return "ORTH";
  if (sys.startsWith("nefro") || sys.includes("urologi")) return "NEFR";
  if (sys.startsWith("neuro")) return "NEUR";
  if (sys.startsWith("pediatri") || sys.includes("neonat")) return "PEDI";
  if (sys.startsWith("psikiatri") || sys.startsWith("psych")) return "PSYC";
  if (sys.startsWith("pulmo")) return "PULM";
  if (
    sys.startsWith("reproduksi") ||
    sys.startsWith("obsgyn") ||
    sys.startsWith("obgyn") ||
    sys.startsWith("obstetri") ||
    rest.includes("maternal") ||
    rest.includes("obstetri") ||
    rest.includes("ginekologi")
  ) {
    return "OBGY";
  }
  if (sys.startsWith("tht")) return "THTK";
  if (
    sys === "basic-science" ||
    sys === "konsep" ||
    sys.includes("kedokteran-dasar") ||
    sys === "dasar" ||
    sys === "base"
  ) {
    return "BASE";
  }
  if (sys.startsWith("farmako") || sys === "drug") return "DRUG";
  if (sys.includes("interpretasi") || sys.includes("penunjang")) return "INTR";
  if (sys.includes("osce") || sys.includes("keterampilan")) return "OSCE";
  if (sys.startsWith("penelitian") || sys.startsWith("riset") || sys.startsWith("ebm")) return "RSET";

  return null;
}

export interface SubjectRankTag {
  code: string;
  label: string;
  rank: 1 | 2 | 3;
}

export interface RankingSubjectOption {
  code: string;
  label: string;
  group: SubjectGroup;
  participantCount: number;
}

export interface RankingEntry {
  rank: number;
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  educationStage: string;
  academicAffiliation: string;
  pointsBalance: number;
  modulesCompleted: number;
  avgPosttest: number;
  totalImprovement: number;
  compositeScore: number;
  isQualified: boolean;
  subjectTags: SubjectRankTag[];
}

export interface RankingResponse {
  period: RankingPeriod;
  scope: RankingScope;
  campus: string;
  subject: string;
  entries: RankingEntry[];
  campuses: string[];
  subjects: RankingSubjectOption[];
  myEntry: RankingEntry | null;
  totalParticipants: number;
}

interface SnapshotUserRow {
  userId: string;
  handle: string;
  displayName: string;
  avatarUrl: string | null;
  educationStage: string;
  academicAffiliation: string;
  pointsBalance: number;
  modulesCompleted: number;
  totalPosttest: number;
  totalImprovement: number;
}

interface SnapshotSubjectRow {
  userId: string;
  code: string;
  modulesCompleted: number;
  totalPosttest: number;
  totalImprovement: number;
}

interface RankingPeriodSnapshot {
  globalRanked: RankingEntry[];
  subjectRanked: Map<string, RankingEntry[]>;
  campuses: string[];
  subjects: RankingSubjectOption[];
}

function compareEntries(a: Omit<RankingEntry, "rank">, b: Omit<RankingEntry, "rank">): number {
  if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
  if (b.avgPosttest !== a.avgPosttest) return b.avgPosttest - a.avgPosttest;
  if (b.modulesCompleted !== a.modulesCompleted) return b.modulesCompleted - a.modulesCompleted;
  return b.pointsBalance - a.pointsBalance;
}

const RANKING_CACHE_TTL_MS = 60_000;
const periodSnapshotCache = new Map<
  RankingPeriod,
  { expiresAt: number; snapshot: RankingPeriodSnapshot }
>();

async function getPeriodSnapshot(period: RankingPeriod): Promise<RankingPeriodSnapshot> {
  const now = Date.now();
  const hit = periodSnapshotCache.get(period);
  if (hit && hit.expiresAt > now) return hit.snapshot;

  const admin = createAdminClient();
  const monthStart =
    period === "monthly"
      ? new Date(Date.UTC(new Date().getUTCFullYear(), new Date().getUTCMonth(), 1)).toISOString()
      : null;

  const { data: rpcData, error } = await admin.rpc("get_ranking_snapshot", {
    p_month_start: monthStart,
  });

  if (error) {
    throw new Error(`get_ranking_snapshot failed: ${error.message}`);
  }

  const payload = (rpcData ?? {}) as {
    users?: SnapshotUserRow[];
    subjectStats?: SnapshotSubjectRow[];
  };
  const users = Array.isArray(payload.users) ? payload.users : [];
  const subjectStats = Array.isArray(payload.subjectStats) ? payload.subjectStats : [];

  const userById = new Map<string, SnapshotUserRow>();
  const campusSet = new Set<string>();
  for (const u of users) {
    userById.set(u.userId, u);
    if (u.academicAffiliation) campusSet.add(u.academicAffiliation);
  }

  // Kelompokkan statistik per kode subject
  const bySubject = new Map<string, SnapshotSubjectRow[]>();
  for (const s of subjectStats) {
    if (!userById.has(s.userId) || s.modulesCompleted <= 0) continue;
    const list = bySubject.get(s.code) ?? [];
    list.push(s);
    bySubject.set(s.code, list);
  }

  const userSubjectTags = new Map<string, SubjectRankTag[]>();
  const subjectCounts = new Map<string, number>();
  const subjectEntriesRaw = new Map<string, Omit<RankingEntry, "rank">[]>();

  for (const [code, rows] of bySubject.entries()) {
    const entries: Omit<RankingEntry, "rank">[] = [];
    for (const r of rows) {
      const u = userById.get(r.userId);
      if (!u) continue;
      entries.push({
        userId: u.userId,
        handle: u.handle,
        displayName: u.displayName,
        avatarUrl: u.avatarUrl ?? null,
        educationStage: u.educationStage || "preklinik",
        academicAffiliation: u.academicAffiliation || "",
        pointsBalance: u.pointsBalance ?? 0,
        modulesCompleted: r.modulesCompleted,
        avgPosttest: Math.round(r.totalPosttest / r.modulesCompleted),
        totalImprovement: r.totalImprovement,
        compositeScore: r.totalPosttest + r.totalImprovement,
        isQualified: r.modulesCompleted >= 1,
        subjectTags: [],
      });
    }
    entries.sort(compareEntries);
    subjectCounts.set(code, entries.length);
    subjectEntriesRaw.set(code, entries);

    for (let i = 0; i < Math.min(3, entries.length); i++) {
      const topUser = entries[i];
      const rank = (i + 1) as 1 | 2 | 3;
      const tags = userSubjectTags.get(topUser.userId) ?? [];
      tags.push({
        code,
        label: SUBJECT_LABEL_MAP.get(code) ?? code,
        rank,
      });
      userSubjectTags.set(topUser.userId, tags);
    }
  }

  for (const tags of userSubjectTags.values()) {
    tags.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.code.localeCompare(b.code)));
  }

  const subjectRanked = new Map<string, RankingEntry[]>();
  for (const [code, entries] of subjectEntriesRaw.entries()) {
    subjectRanked.set(
      code,
      entries.map((item, idx) => ({
        ...item,
        subjectTags: userSubjectTags.get(item.userId) ?? [],
        rank: idx + 1,
      }))
    );
  }

  const globalRaw: Omit<RankingEntry, "rank">[] = users
    .filter((u) => u.modulesCompleted > 0)
    .map((u) => ({
      userId: u.userId,
      handle: u.handle,
      displayName: u.displayName,
      avatarUrl: u.avatarUrl ?? null,
      educationStage: u.educationStage || "preklinik",
      academicAffiliation: u.academicAffiliation || "",
      pointsBalance: u.pointsBalance ?? 0,
      modulesCompleted: u.modulesCompleted,
      avgPosttest: Math.round(u.totalPosttest / u.modulesCompleted),
      totalImprovement: u.totalImprovement,
      compositeScore: u.totalPosttest + u.totalImprovement,
      isQualified: u.modulesCompleted >= 3,
      subjectTags: userSubjectTags.get(u.userId) ?? [],
    }));

  globalRaw.sort(compareEntries);
  const globalRanked: RankingEntry[] = globalRaw.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const subjects: RankingSubjectOption[] = RANKING_SUBJECTS.map((s) => ({
    code: s.code,
    label: s.label,
    group: s.group,
    participantCount: subjectCounts.get(s.code) ?? 0,
  }));

  const snapshot: RankingPeriodSnapshot = {
    globalRanked,
    subjectRanked,
    campuses: Array.from(campusSet).sort((a, b) => a.localeCompare(b, "id")),
    subjects,
  };

  periodSnapshotCache.set(period, {
    expiresAt: now + RANKING_CACHE_TTL_MS,
    snapshot,
  });

  return snapshot;
}

export async function getRankingData({
  period = "all",
  scope = "global",
  campus = "",
  subject = "",
  currentUserId = null,
}: {
  period?: RankingPeriod;
  scope?: RankingScope;
  campus?: string;
  subject?: string;
  currentUserId?: string | null;
}): Promise<RankingResponse> {
  const snapshot = await getPeriodSnapshot(period);

  let activeSubject = subject.toUpperCase().trim();
  if (scope === "materi" && (!activeSubject || !SUBJECT_LABEL_MAP.has(activeSubject))) {
    const firstActive = snapshot.subjects.find((s) => s.participantCount > 0);
    activeSubject = firstActive?.code ?? "OBGY";
  }

  let ranked: RankingEntry[];
  if (scope === "materi") {
    ranked = snapshot.subjectRanked.get(activeSubject) ?? [];
  } else if (scope === "global") {
    ranked = snapshot.globalRanked;
  } else {
    const campusTrim = campus.trim();
    ranked = snapshot.globalRanked
      .filter((item) => {
        if (scope === "preklinik") return item.educationStage === "preklinik";
        if (scope === "koas") return item.educationStage === "koas";
        if (scope === "campus") return campusTrim.length > 0 && item.academicAffiliation === campusTrim;
        return true;
      })
      .map((item, idx) => ({ ...item, rank: idx + 1 }));
  }

  const myEntry = currentUserId
    ? (ranked.find((e) => e.userId === currentUserId) ?? null)
    : null;

  return {
    period,
    scope,
    campus,
    subject: activeSubject,
    entries: ranked.slice(0, 50),
    campuses: snapshot.campuses,
    subjects: snapshot.subjects,
    myEntry,
    totalParticipants: ranked.length,
  };
}

export async function getTopThreeRankMap() {
  const map = new Map<string, 1 | 2 | 3>();
  try {
    const res = await getRankingData({ period: "all", scope: "global" });
    for (const entry of res.entries.slice(0, 3)) {
      if (entry.rank === 1 || entry.rank === 2 || entry.rank === 3) {
        map.set(entry.userId, entry.rank);
      }
    }
  } catch {
    // Abaikan jika gagal mengambil peringkat
  }
  return map;
}
