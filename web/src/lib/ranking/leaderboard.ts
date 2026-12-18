import { createAdminClient } from "@/lib/supabase/server";

export type RankingPeriod = "all" | "monthly";
export type RankingScope = "global" | "preklinik" | "koas" | "campus" | "materi";

export interface SubjectDefinition {
  code: string;
  label: string;
}

export const RANKING_SUBJECTS: readonly SubjectDefinition[] = [
  { code: "SURG", label: "Bedah" },
  { code: "EMER", label: "Gawat Darurat" },
  { code: "ENDO", label: "Endokrinologi" },
  { code: "GAST", label: "Gastrointestinal" },
  { code: "HEMO", label: "Hematoimunologi & Onkologi" },
  { code: "TROP", label: "Infeksi Tropis" },
  { code: "DERM", label: "Intergumen" },
  { code: "CARD", label: "Kardiovaskular" },
  { code: "OPHT", label: "Mata" },
  { code: "ORTH", label: "Muskuloskeletal" },
  { code: "NEFR", label: "Nefrologi & Urologi" },
  { code: "NEUR", label: "Neurologi" },
  { code: "PEDI", label: "Pediatri & Neonatal" },
  { code: "PSYC", label: "Psikiatri" },
  { code: "PULM", label: "Pulmonologi" },
  { code: "OBGY", label: "Reproduksi" },
  { code: "THTK", label: "THT-KL" },
  { code: "BASE", label: "Kedokteran Dasar" },
  { code: "DRUG", label: "Farmakologi" },
  { code: "OSCE", label: "OSCE & Keterampilan Klinis" },
  { code: "RSET", label: "Penelitian" },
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
  if (sys.startsWith("reproduksi") || sys.startsWith("obsgyn") || sys.startsWith("obgyn") || sys.startsWith("obstetri")) {
    return "OBGY";
  }
  if (sys.startsWith("tht")) return "THTK";
  if (sys.includes("kedokteran-dasar") || sys === "dasar" || sys === "base") return "BASE";
  if (sys.startsWith("farmako") || sys === "drug") return "DRUG";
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

interface ProgressRow {
  user_id: string;
  module_slug: string | null;
  pretest_score: number | null;
  posttest_score: number | null;
  posttest_submitted_at: string | null;
}

interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  avatar_url: string | null;
  education_stage: string | null;
  academic_affiliation: string | null;
  points_balance: number | null;
}

interface UserStat {
  modulesCompleted: number;
  totalPosttest: number;
  totalImprovement: number;
}

function accumulateStat(map: Map<string, UserStat>, row: ProgressRow) {
  if (typeof row.posttest_score !== "number") return;
  const prev = map.get(row.user_id) ?? {
    modulesCompleted: 0,
    totalPosttest: 0,
    totalImprovement: 0,
  };
  prev.modulesCompleted += 1;
  prev.totalPosttest += row.posttest_score;
  if (typeof row.pretest_score === "number" && row.posttest_score > row.pretest_score) {
    const diff = row.posttest_score - row.pretest_score;
    prev.totalImprovement += Math.min(20, Math.round(diff * 0.25));
  }
  map.set(row.user_id, prev);
}

function compareEntries(a: Omit<RankingEntry, "rank">, b: Omit<RankingEntry, "rank">): number {
  if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
  if (b.avgPosttest !== a.avgPosttest) return b.avgPosttest - a.avgPosttest;
  if (b.modulesCompleted !== a.modulesCompleted) return b.modulesCompleted - a.modulesCompleted;
  return b.pointsBalance - a.pointsBalance;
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
  const admin = createAdminClient();

  let progressQuery = admin
    .from("learning_progress")
    .select("user_id, module_slug, pretest_score, posttest_score, posttest_submitted_at")
    .not("posttest_score", "is", null);

  if (period === "monthly") {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    progressQuery = progressQuery.gte("posttest_submitted_at", monthStart);
  }

  const { data: progData } = await progressQuery;
  const rows = (progData ?? []) as ProgressRow[];

  const emptySubjects: RankingSubjectOption[] = RANKING_SUBJECTS.map((s) => ({
    code: s.code,
    label: s.label,
    participantCount: 0,
  }));

  if (rows.length === 0) {
    return {
      period,
      scope,
      campus,
      subject: subject.toUpperCase(),
      entries: [],
      campuses: [],
      subjects: emptySubjects,
      myEntry: null,
      totalParticipants: 0,
    };
  }

  const globalAgg = new Map<string, UserStat>();
  const subjectAggMap = new Map<string, Map<string, UserStat>>();

  for (const r of rows) {
    accumulateStat(globalAgg, r);
    const code = resolveSubjectCode(r.module_slug);
    if (code) {
      let subMap = subjectAggMap.get(code);
      if (!subMap) {
        subMap = new Map<string, UserStat>();
        subjectAggMap.set(code, subMap);
      }
      accumulateStat(subMap, r);
    }
  }

  const userIds = Array.from(globalAgg.keys());
  const { data: profData } = await admin
    .from("profiles")
    .select("id, handle, display_name, avatar_url, education_stage, academic_affiliation, points_balance")
    .in("id", userIds);

  const profiles = (profData ?? []) as ProfileRow[];
  const profileById = new Map<string, ProfileRow>(profiles.map((p) => [p.id, p]));
  const campusSet = new Set<string>();
  for (const p of profiles) {
    const aff = (p.academic_affiliation ?? "").trim();
    if (aff) campusSet.add(aff);
  }

  // Hitung Top 3 per materi untuk menghasilkan tag seperti OBGY #1, ORTH #2, PEDI #1
  const userSubjectTags = new Map<string, SubjectRankTag[]>();
  const subjectCounts = new Map<string, number>();

  for (const [code, subMap] of subjectAggMap.entries()) {
    const subEntries: Omit<RankingEntry, "rank">[] = [];
    for (const [uid, stat] of subMap.entries()) {
      const p = profileById.get(uid);
      if (!p || stat.modulesCompleted === 0) continue;
      subEntries.push({
        userId: p.id,
        handle: p.handle,
        displayName: p.display_name || p.handle.replace(/^@/, ""),
        avatarUrl: p.avatar_url ?? null,
        educationStage: p.education_stage || "preklinik",
        academicAffiliation: (p.academic_affiliation ?? "").trim(),
        pointsBalance: p.points_balance ?? 0,
        modulesCompleted: stat.modulesCompleted,
        avgPosttest: Math.round(stat.totalPosttest / stat.modulesCompleted),
        totalImprovement: stat.totalImprovement,
        compositeScore: stat.totalPosttest + stat.totalImprovement,
        isQualified: stat.modulesCompleted >= 1,
        subjectTags: [],
      });
    }
    subjectCounts.set(code, subEntries.length);
    subEntries.sort(compareEntries);

    for (let i = 0; i < Math.min(3, subEntries.length); i++) {
      const topUser = subEntries[i];
      const rank = (i + 1) as 1 | 2 | 3;
      const list = userSubjectTags.get(topUser.userId) ?? [];
      list.push({
        code,
        label: SUBJECT_LABEL_MAP.get(code) ?? code,
        rank,
      });
      userSubjectTags.set(topUser.userId, list);
    }
  }

  for (const list of userSubjectTags.values()) {
    list.sort((a, b) => (a.rank !== b.rank ? a.rank - b.rank : a.code.localeCompare(b.code)));
  }

  const subjects: RankingSubjectOption[] = RANKING_SUBJECTS.map((s) => ({
    code: s.code,
    label: s.label,
    participantCount: subjectCounts.get(s.code) ?? 0,
  }));

  let activeSubject = subject.toUpperCase().trim();
  if (scope === "materi" && (!activeSubject || !SUBJECT_LABEL_MAP.has(activeSubject))) {
    const firstActive = subjects.find((s) => s.participantCount > 0);
    activeSubject = firstActive?.code ?? "OBGY";
  }

  const targetAgg =
    scope === "materi" ? (subjectAggMap.get(activeSubject) ?? new Map<string, UserStat>()) : globalAgg;

  const combined: Omit<RankingEntry, "rank">[] = [];

  for (const [uid, stat] of targetAgg.entries()) {
    const p = profileById.get(uid);
    if (!p || stat.modulesCompleted === 0) continue;

    const aff = (p.academic_affiliation ?? "").trim();
    const avgPosttest = Math.round(stat.totalPosttest / stat.modulesCompleted);
    const compositeScore = stat.totalPosttest + stat.totalImprovement;

    combined.push({
      userId: p.id,
      handle: p.handle,
      displayName: p.display_name || p.handle.replace(/^@/, ""),
      avatarUrl: p.avatar_url ?? null,
      educationStage: p.education_stage || "preklinik",
      academicAffiliation: aff,
      pointsBalance: p.points_balance ?? 0,
      modulesCompleted: stat.modulesCompleted,
      avgPosttest,
      totalImprovement: stat.totalImprovement,
      compositeScore,
      isQualified: scope === "materi" ? stat.modulesCompleted >= 1 : stat.modulesCompleted >= 3,
      subjectTags: userSubjectTags.get(p.id) ?? [],
    });
  }

  const filtered = combined.filter((item) => {
    if (scope === "preklinik") return item.educationStage === "preklinik";
    if (scope === "koas") return item.educationStage === "koas";
    if (scope === "campus") {
      return campus.trim().length > 0 && item.academicAffiliation === campus.trim();
    }
    return true;
  });

  filtered.sort(compareEntries);

  const ranked: RankingEntry[] = filtered.map((item, idx) => ({
    ...item,
    rank: idx + 1,
  }));

  const myEntry = currentUserId
    ? (ranked.find((e) => e.userId === currentUserId) ?? null)
    : null;

  return {
    period,
    scope,
    campus,
    subject: activeSubject,
    entries: ranked.slice(0, 50),
    campuses: Array.from(campusSet).sort((a, b) => a.localeCompare(b, "id")),
    subjects,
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
