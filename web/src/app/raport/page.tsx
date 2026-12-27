import type { Metadata } from "next";
import Link from "next/link";
import { ArrowUpRight, Award, BookCheck, Sparkles, TrendingUp } from "lucide-react";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import folderTree from "@/generated/folder-tree.json";
import { DEFAULT_PASSING_SCORE, isScoreRemedial } from "@/lib/feed-and-raport";
import { createClient } from "@/lib/supabase/server";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";

interface ProgressItem {
  module_slug: string;
  pretest_score: number | null;
  posttest_score: number | null;
  completed: boolean;
  raw_record?: Record<string, unknown> | null;
  updated_at: string;
}

interface LedgerItem {
  id: string;
  points: number;
  reason: string;
  created_at: string;
}

interface ResolvedLessonMeta {
  title: string;
  systemName: string;
  systemSlug: string;
  inCatalog: boolean;
}

const LOWERCASE_WORDS = new Set(["dan", "di", "ke", "dari", "pada", "untuk", "yang", "atau", "dalam", "dengan", "of", "the", "and"]);
const UPPERCASE_WORDS = new Set(["ekg", "ecg", "osce", "ebm", "skdi", "tht", "cns", "pns", "av", "sa", "pvc", "pac", "af", "vf", "vt", "hiv", "tbc", "tb", "dm", "copd", "ppok", "gerd", "isk", "ispa", "bph", "ckd", "aki", "acs", "ska", "stemi", "nstemi", "cpr", "rjp", "anc", "imci", "mtbs", "ros", "mesh"]);

function humanizeSlug(raw: string): string {
  const cleaned = raw.trim().replace(/^\/+|\/+$/g, "");
  if (!cleaned) return "Materi";
  return cleaned
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((word, idx) => {
      const low = word.toLowerCase();
      if (UPPERCASE_WORDS.has(low)) return low.toUpperCase();
      if (idx > 0 && LOWERCASE_WORDS.has(low)) return low;
      return low.charAt(0).toUpperCase() + low.slice(1);
    })
    .join(" ");
}

function formatPointDelta(delta: number): string {
  if (delta > 0) return `Naik ${delta} poin`;
  if (delta < 0) return `Turun ${Math.abs(delta)} poin`;
  return "Stabil";
}

function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
    }).format(new Date(iso));
  } catch {
    return "";
  }
}

export const metadata: Metadata = {
  title: "Rapor belajarmu",
  robots: { index: false, follow: false },
};

export default async function RaportPage() {
  await requireCompleteProfile();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="dr-reveal py-16 text-center">
        <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
          Masuk untuk melihat rapor belajar.
        </h1>
        <p
          className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          Skor pretest, posttest, dan poin belajar tersimpan otomatis di akunmu.
        </p>
        <Link
          href="/auth"
          className="dr-btn-primary mt-7 inline-block rounded-full px-6 py-3 text-sm font-medium inline-flex min-h-[44px] items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk atau buat akun
        </Link>
      </div>
    );
  }

  const [{ data: profile }, { data: progressRows }, { data: ledgerRows }] = await Promise.all([
    supabase
      .from("profiles")
      .select("handle, display_name, education_stage, academic_affiliation, points_balance")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("learning_progress")
      .select("module_slug, pretest_score, posttest_score, completed, raw_record, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("learning_points_ledger")
      .select("id, points, reason, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const rawProgress = (progressRows ?? []) as ProgressItem[];
  const progress = rawProgress.filter(
    (p) => Boolean(p.completed) || Boolean(p.raw_record?.materialCompleted)
  );
  const ledger = (ledgerRows ?? []) as LedgerItem[];

  const lessonTitleMap = new Map<string, ResolvedLessonMeta>();
  const leafSlugMap = new Map<string, ResolvedLessonMeta>();

  for (const sys of getAllOrganSystems()) {
    for (const ls of sys.lessons) {
      const entry: ResolvedLessonMeta = {
        title: ls.title,
        systemName: sys.name,
        systemSlug: sys.slug,
        inCatalog: true,
      };
      lessonTitleMap.set(`${sys.slug}/${ls.slug}`, entry);
      if (!leafSlugMap.has(ls.slug)) {
        leafSlugMap.set(ls.slug, entry);
      }
    }
  }

  const treeData = folderTree as {
    branches?: Array<{
      name: string;
      slug: string;
      files?: Array<{ name: string; slug: string }>;
      dirs?: Array<unknown>;
    }>;
    quizzes?: Array<{ branch: string; branchSlug: string; title: string; slug: string }>;
  };

  const walkTreeFiles = (node: {
    files?: Array<{ name: string; slug: string }>;
    dirs?: Array<unknown>;
  }): Array<{ name: string; slug: string }> => {
    const out = [...(node.files ?? [])];
    for (const d of (node.dirs ?? []) as Array<{
      files?: Array<{ name: string; slug: string }>;
      dirs?: Array<unknown>;
    }>) {
      out.push(...walkTreeFiles(d));
    }
    return out;
  };

  for (const b of treeData.branches ?? []) {
    for (const f of walkTreeFiles(b)) {
      const key = `${b.slug}/${f.slug}`;
      const entry: ResolvedLessonMeta = {
        title: f.name,
        systemName: b.name,
        systemSlug: b.slug,
        inCatalog: false,
      };
      if (!lessonTitleMap.has(key)) lessonTitleMap.set(key, entry);
      if (!leafSlugMap.has(f.slug)) leafSlugMap.set(f.slug, entry);
    }
  }
  for (const q of treeData.quizzes ?? []) {
    const key = `${q.branchSlug}/${q.slug}`;
    const entry: ResolvedLessonMeta = {
      title: q.title,
      systemName: q.branch,
      systemSlug: q.branchSlug,
      inCatalog: false,
    };
    if (!lessonTitleMap.has(key)) lessonTitleMap.set(key, entry);
    if (!leafSlugMap.has(q.slug)) leafSlugMap.set(q.slug, entry);
  }

  function resolveModule(moduleSlug: string): ResolvedLessonMeta {
    const exact = lessonTitleMap.get(moduleSlug);
    if (exact) return exact;
    const parts = moduleSlug.split("/").filter(Boolean);
    const leaf = parts[parts.length - 1] ?? moduleSlug;
    const byLeaf = leafSlugMap.get(leaf);
    if (byLeaf) return byLeaf;
    const sysSlug = parts.length > 1 ? parts[0] : "";
    return {
      title: humanizeSlug(leaf),
      systemName: sysSlug ? humanizeSlug(sysSlug) : "Materi",
      systemSlug: sysSlug,
      inCatalog: false,
    };
  }

  function parseLedgerReason(reason: string): { action: string; moduleTitle: string | null } {
    const match = reason.match(/^(.+?)\s*\(([^()]+)\)\s*$/);
    if (!match) return { action: reason, moduleTitle: null };
    const action = match[1].trim();
    const rawSlug = match[2].trim();
    const resolved = lessonTitleMap.get(rawSlug) ?? leafSlugMap.get(rawSlug);
    return {
      action,
      moduleTitle: resolved ? resolved.title : humanizeSlug(rawSlug.split("/").pop() ?? rawSlug),
    };
  }

  const systemSummaryMap = new Map<
    string,
    {
      systemName: string;
      systemSlug: string;
      inCatalog: boolean;
      totalModules: number;
      passedCount: number;
      remedialCount: number;
      scoreSum: number;
      scoredCount: number;
    }
  >();

  for (const item of progress) {
    const meta = resolveModule(item.module_slug);
    const cur = systemSummaryMap.get(meta.systemName) ?? {
      systemName: meta.systemName,
      systemSlug: meta.systemSlug,
      inCatalog: meta.inCatalog,
      totalModules: 0,
      passedCount: 0,
      remedialCount: 0,
      scoreSum: 0,
      scoredCount: 0,
    };
    cur.totalModules += 1;
    if (meta.inCatalog) cur.inCatalog = true;
    if (typeof item.posttest_score === "number") {
      cur.scoreSum += item.posttest_score;
      cur.scoredCount += 1;
      if (isScoreRemedial(item.posttest_score, DEFAULT_PASSING_SCORE)) {
        cur.remedialCount += 1;
      } else {
        cur.passedCount += 1;
      }
    }
    systemSummaryMap.set(meta.systemName, cur);
  }

  const systemSummaries = Array.from(systemSummaryMap.values()).sort(
    (a, b) => b.remedialCount - a.remedialCount || b.totalModules - a.totalModules
  );

  const completedPost = progress.filter((p) => typeof p.posttest_score === "number");
  const avgPost =
    completedPost.length > 0
      ? Math.round(
          completedPost.reduce((sum, p) => sum + (p.posttest_score ?? 0), 0) / completedPost.length
        )
      : null;

  const paired = progress.filter(
    (p) => typeof p.pretest_score === "number" && typeof p.posttest_score === "number"
  );
  const avgDelta =
    paired.length > 0
      ? Math.round(
          paired.reduce(
            (sum, p) => sum + ((p.posttest_score ?? 0) - (p.pretest_score ?? 0)),
            0
          ) / paired.length
        )
      : null;

  const pointsBalance = Number(profile?.points_balance ?? 0);
  const displayName = profile?.display_name || (profile?.handle ? `@${profile.handle}` : "Kamu");

  return (
    <div className="dr-reveal space-y-12 sm:space-y-14">
      {/* Header Rapor */}
      <header className="space-y-1.5">
        <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--dr-forest)" }}>
          Rapor Belajar
        </p>
        <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
          Progres {displayName}
        </h1>
        <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
          Ringkasan skor pretest, posttest, dan riwayat poin dari seluruh modul yang telah diselesaikan.
        </p>
      </header>

      {/* 3 Metrik Utama */}
      <section aria-label="Ringkasan capaian belajar" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
              Poin belajar
            </p>
            <Sparkles className="h-4 w-4" style={{ color: "var(--dr-forest)" }}  strokeWidth={1.75}/>
          </div>
          <p className="dr-tabular font-editorial mt-3 text-4xl leading-none">
            {pointsBalance}{" "}
            <span className="font-sans text-sm font-medium" style={{ color: "var(--dr-muted)" }}>
              XP
            </span>
          </p>
        </div>

        <div
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
              Modul tuntas
            </p>
            <BookCheck className="h-4 w-4" style={{ color: "var(--dr-forest)" }}  strokeWidth={1.75}/>
          </div>
          <p className="dr-tabular font-editorial mt-3 text-4xl leading-none">
            {completedPost.length}
          </p>
        </div>

        <div
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center justify-between">
            <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
              Rata-rata posttest
            </p>
            <TrendingUp className="h-4 w-4" style={{ color: "var(--dr-forest)" }}  strokeWidth={1.75}/>
          </div>
          <p className="dr-tabular font-editorial mt-3 text-4xl leading-none">
            {avgPost !== null ? `${avgPost}%` : "—"}
          </p>
          {avgDelta !== null && (
            <p
              className="dr-tabular mt-2 text-xs font-medium"
              style={{ color: avgDelta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)" }}
            >
              {formatPointDelta(avgDelta)} dari pretest
            </p>
          )}
        </div>
      </section>

      {/* Ringkasan per Sistem */}
      {systemSummaries.length > 0 && (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl leading-snug">Ringkasan per sistem</h2>
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Batas lulus {DEFAULT_PASSING_SCORE}%
            </p>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {systemSummaries.map((sys) => {
              const avg = sys.scoredCount > 0 ? Math.round(sys.scoreSum / sys.scoredCount) : null;
              return (
                <div
                  key={sys.systemName}
                  className="flex items-center justify-between gap-4 rounded-2xl border px-4 py-4"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
                >
                  <div className="min-w-0 space-y-1">
                    {sys.inCatalog && sys.systemSlug ? (
                      <Link
                        href={`/materi/${sys.systemSlug}`}
                        className="inline-flex items-center gap-1 text-sm font-semibold hover:underline"
                      >
                        <span className="truncate">{sys.systemName}</span>
                        <ArrowUpRight className="h-3.5 w-3.5 shrink-0 opacity-60"  strokeWidth={1.75}/>
                      </Link>
                    ) : (
                      <p className="truncate text-sm font-semibold">{sys.systemName}</p>
                    )}
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span style={{ color: "var(--dr-muted)" }}>
                        {sys.totalModules} modul
                      </span>
                      <span aria-hidden="true" style={{ color: "var(--dr-muted)" }}>·</span>
                      <span style={{ color: "var(--dr-forest)" }}>
                        {sys.passedCount} lulus
                      </span>
                      {sys.remedialCount > 0 && (
                        <>
                          <span aria-hidden="true" style={{ color: "var(--dr-muted)" }}>·</span>
                          <span className="font-semibold" style={{ color: "var(--dr-terracotta)" }}>
                            {sys.remedialCount} remedial
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <div className="shrink-0 text-right">
                    <span className="dr-tabular font-editorial text-2xl leading-none">
                      {avg !== null ? `${avg}%` : "—"}
                    </span>
                    <p className="mt-0.5 text-[11px]" style={{ color: "var(--dr-muted)" }}>
                      rata-rata
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Progres per Modul */}
      {progress.length === 0 ? (
        <div
          className="rounded-2xl border py-12 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada progres tercatat.</p>
          <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mulai pretest pada salah satu modul di katalog materi.
          </p>
          <Link
            href="/materi"
            className="mt-5 inline-block rounded-full px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 inline-flex min-h-[44px] items-center justify-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Buka katalog materi
          </Link>
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-editorial text-2xl leading-snug">Progres modul</h2>
            <p className="dr-meta-row text-xs">
              <span>Garis tipis: pretest</span>
              <span aria-hidden="true">·</span>
              <span>Batang hijau: posttest</span>
            </p>
          </div>

          <ul className="space-y-3">
            {progress.map((item) => {
              const meta = resolveModule(item.module_slug);
              const pre = item.pretest_score;
              const post = item.posttest_score;
              const delta =
                typeof pre === "number" && typeof post === "number" ? post - pre : null;
              const attempts = Array.isArray(item.raw_record?.posttestAttempts)
                ? (item.raw_record?.posttestAttempts as Array<unknown>).length
                : post !== null
                  ? 1
                  : 0;
              const remedial = isScoreRemedial(post, DEFAULT_PASSING_SCORE);

              return (
                <li
                  key={item.module_slug}
                  className="space-y-3.5 rounded-2xl border p-4 sm:p-5"
                  style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
                >
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className="text-[11px] font-semibold uppercase tracking-wider"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          {meta.systemName}
                        </span>
                        {post !== null && (
                          <span
                            className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                            style={{
                              backgroundColor: remedial
                                ? "color-mix(in srgb, var(--dr-terracotta) 14%, transparent)"
                                : "color-mix(in srgb, var(--dr-forest) 14%, transparent)",
                              color: remedial ? "var(--dr-terracotta)" : "var(--dr-forest)",
                            }}
                          >
                            {remedial ? `Remedial (< ${DEFAULT_PASSING_SCORE}%)` : "Lulus"}
                            {attempts > 1 ? ` · ${attempts}x` : ""}
                          </span>
                        )}
                      </div>

                      {meta.inCatalog ? (
                        <Link
                          href={`/materi/${item.module_slug}`}
                          className="block text-base font-semibold leading-snug hover:underline"
                        >
                          {meta.title}
                        </Link>
                      ) : (
                        <p className="text-base font-semibold leading-snug">{meta.title}</p>
                      )}
                    </div>

                    <div className="dr-meta-row dr-tabular shrink-0 text-xs sm:text-right">
                      <span>
                        {pre !== null ? `${pre}%` : "—"} →{" "}
                        <strong className="text-sm" style={{ color: "var(--dr-ink)" }}>
                          {post !== null ? `${post}%` : "Belum"}
                        </strong>
                      </span>
                      {delta !== null && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span
                            style={{
                              color: delta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)",
                              fontWeight: 600,
                            }}
                          >
                            {formatPointDelta(delta)}
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Bar Progres Pretest vs Posttest */}
                  <div
                    className="relative h-2.5 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--dr-surface-soft)" }}
                  >
                    {post !== null && (
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(0, post))}%`,
                          backgroundColor: remedial ? "var(--dr-terracotta)" : "var(--dr-forest)",
                        }}
                      />
                    )}
                    {pre !== null && (
                      <span
                        title={`Pretest ${pre}%`}
                        className="absolute top-0 bottom-0 w-[2.5px]"
                        style={{
                          left: `${Math.min(100, Math.max(0, pre))}%`,
                          backgroundColor: "var(--dr-terracotta)",
                        }}
                      />
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {/* Riwayat Poin Belajar */}
      {ledger.length > 0 && (
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-editorial text-2xl leading-snug">Riwayat poin</h2>
            <Award className="h-4 w-4" style={{ color: "var(--dr-muted)" }}  strokeWidth={1.75}/>
          </div>

          <ul
            className="divide-y overflow-hidden rounded-2xl border"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            {ledger.map((row) => {
              const parsed = parseLedgerReason(row.reason);
              const dateLabel = formatShortDate(row.created_at);
              return (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-4 px-4 py-3.5 sm:px-5"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium" style={{ color: "var(--dr-ink)" }}>
                      {parsed.moduleTitle ?? parsed.action}
                    </p>
                    <p className="mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                      {parsed.moduleTitle ? parsed.action : "Aktivitas belajar"}
                      {dateLabel ? ` · ${dateLabel}` : ""}
                    </p>
                  </div>
                  <span
                    className="dr-tabular shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold"
                    style={{
                      backgroundColor: "color-mix(in srgb, var(--dr-forest) 12%, transparent)",
                      color: "var(--dr-forest)",
                    }}
                  >
                    +{row.points} XP
                  </span>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
