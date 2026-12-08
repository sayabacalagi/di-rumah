import { createAdminClient } from "@/lib/supabase/server";

export type RankingPeriod = "all" | "monthly";
export type RankingScope = "global" | "preklinik" | "koas" | "campus";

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
}

export interface RankingResponse {
  period: RankingPeriod;
  scope: RankingScope;
  campus: string;
  entries: RankingEntry[];
  campuses: string[];
  myEntry: RankingEntry | null;
  totalParticipants: number;
}

interface ProgressRow {
  user_id: string;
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

export async function getRankingData({
  period = "all",
  scope = "global",
  campus = "",
  currentUserId = null,
}: {
  period?: RankingPeriod;
  scope?: RankingScope;
  campus?: string;
  currentUserId?: string | null;
}): Promise<RankingResponse> {
  const admin = createAdminClient();

  let progressQuery = admin
    .from("learning_progress")
    .select("user_id, pretest_score, posttest_score, posttest_submitted_at")
    .not("posttest_score", "is", null);

  if (period === "monthly") {
    const now = new Date();
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1)).toISOString();
    progressQuery = progressQuery.gte("posttest_submitted_at", monthStart);
  }

  const { data: progData } = await progressQuery;
  const rows = (progData ?? []) as ProgressRow[];

  if (rows.length === 0) {
    return {
      period,
      scope,
      campus,
      entries: [],
      campuses: [],
      myEntry: null,
      totalParticipants: 0,
    };
  }

  const agg = new Map<
    string,
    { modulesCompleted: number; totalPosttest: number; totalImprovement: number }
  >();

  for (const r of rows) {
    if (typeof r.posttest_score !== "number") continue;
    const prev = agg.get(r.user_id) ?? {
      modulesCompleted: 0,
      totalPosttest: 0,
      totalImprovement: 0,
    };
    prev.modulesCompleted += 1;
    prev.totalPosttest += r.posttest_score;
    if (typeof r.pretest_score === "number" && r.posttest_score > r.pretest_score) {
      prev.totalImprovement += r.posttest_score - r.pretest_score;
    }
    agg.set(r.user_id, prev);
  }

  const userIds = Array.from(agg.keys());
  const { data: profData } = await admin
    .from("profiles")
    .select("id, handle, display_name, avatar_url, education_stage, academic_affiliation, points_balance")
    .in("id", userIds);

  const profiles = (profData ?? []) as ProfileRow[];
  const campusSet = new Set<string>();
  const combined: Omit<RankingEntry, "rank">[] = [];

  for (const p of profiles) {
    const stat = agg.get(p.id);
    if (!stat || stat.modulesCompleted === 0) continue;

    const aff = (p.academic_affiliation ?? "").trim();
    if (aff) campusSet.add(aff);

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
      isQualified: stat.modulesCompleted >= 3,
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

  filtered.sort((a, b) => {
    if (b.compositeScore !== a.compositeScore) return b.compositeScore - a.compositeScore;
    if (b.avgPosttest !== a.avgPosttest) return b.avgPosttest - a.avgPosttest;
    if (b.modulesCompleted !== a.modulesCompleted) return b.modulesCompleted - a.modulesCompleted;
    return b.pointsBalance - a.pointsBalance;
  });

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
    entries: ranked.slice(0, 50),
    campuses: Array.from(campusSet).sort((a, b) => a.localeCompare(b, "id")),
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
