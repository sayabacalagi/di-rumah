import Link from "next/link";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

interface ProgressItem {
  module_slug: string;
  pretest_score: number | null;
  posttest_score: number | null;
  completed: boolean;
  updated_at: string;
}

interface LedgerItem {
  id: string;
  points: number;
  reason: string;
  created_at: string;
}

function formatPointDelta(delta: number): string {
  if (delta > 0) return `Naik ${delta} poin`;
  if (delta < 0) return `Turun ${Math.abs(delta)} poin`;
  return "Stabil";
}

export default async function RaportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="py-6 sm:py-10">
        <div className="dr-card mx-auto max-w-xl p-8 text-center">
          <p className="dr-eyebrow">Rapor belajar</p>
          <h1 className="font-editorial mt-2 text-3xl leading-tight">
            Masuk untuk melihat rapor dan poinmu.
          </h1>
          <p
            className="mx-auto mt-2.5 max-w-[50ch] text-sm leading-relaxed"
            style={{ color: "var(--dr-muted)" }}
          >
            Rekapitulasi nilai pretest, posttest, perubahan skor, dan saldo poin belajar tersimpan
            aman di akun @handle kamu.
          </p>
          <Link
            href="/auth"
            className="mt-6 inline-block rounded-xl px-5 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Masuk atau buat akun
          </Link>
        </div>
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
      .select("module_slug, pretest_score, posttest_score, completed, updated_at")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    supabase
      .from("learning_points_ledger")
      .select("id, points, reason, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
  ]);

  const progress = (progressRows ?? []) as ProgressItem[];
  const ledger = (ledgerRows ?? []) as LedgerItem[];

  const lessonTitleMap = new Map<string, { title: string; systemName: string }>();
  for (const sys of getAllOrganSystems()) {
    for (const ls of sys.lessons) {
      lessonTitleMap.set(`${sys.slug}/${ls.slug}`, { title: ls.title, systemName: sys.name });
    }
  }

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
  const cleanHandle = profile?.handle ? `@${profile.handle.replace(/^@+/, "")}` : null;

  return (
    <div className="space-y-12">
      <header className="space-y-3 py-4 sm:py-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div className="space-y-2">
            <h1 className="font-editorial text-3xl leading-[1.15] tracking-tight sm:text-4xl">
              Rapor belajar
            </h1>
            <p className="max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              Lihat progres pretest ke posttest.
            </p>
          </div>

          <Link
            href="/ranking"
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Lihat papan peringkat
          </Link>
        </div>

        <p className="dr-meta-row pt-0.5">
          <span>{profile?.display_name || cleanHandle || "Sejawat"}</span>
          {cleanHandle && profile?.display_name && (
            <>
              <span aria-hidden="true">·</span>
              <span>{cleanHandle}</span>
            </>
          )}
          {profile?.academic_affiliation && (
            <>
              <span aria-hidden="true">·</span>
              <span>{profile.academic_affiliation}</span>
            </>
          )}
        </p>
      </header>

      {/* Tiga metrik utama sejajar */}
      <section aria-label="Ringkasan capaian belajar" className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="dr-card p-6">
          <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Poin belajar
          </p>
          <p
            className="dr-tabular font-editorial mt-2 text-3xl leading-none"
            style={{ color: "var(--dr-ink)" }}
          >
            {pointsBalance}{" "}
            <span className="font-sans text-sm font-medium" style={{ color: "var(--dr-muted)" }}>
              XP
            </span>
          </p>
        </div>

        <div className="dr-card p-6">
          <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Modul tuntas
          </p>
          <p className="dr-tabular font-editorial mt-2 text-3xl leading-none">
            {completedPost.length}
          </p>
        </div>

        <div className="dr-card p-6">
          <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Rata-rata posttest
          </p>
          <p className="dr-tabular font-editorial mt-2 text-3xl leading-none">
            {avgPost !== null ? `${avgPost}%` : "—"}
          </p>
          {avgDelta !== null && (
            <p
              className="dr-tabular mt-2 text-xs font-medium"
              style={{ color: avgDelta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)" }}
            >
              Rata-rata {formatPointDelta(avgDelta).toLowerCase()} dari pretest
            </p>
          )}
        </div>
      </section>

      {/* Perbandingan Pretest vs Posttest */}
      {progress.length === 0 ? (
        <div className="dr-card p-8 text-center" style={{ borderStyle: "dashed" }}>
          <p className="font-editorial text-xl">Belum ada progres belajar yang tercatat.</p>
          <p
            className="mx-auto mt-1.5 max-w-[55ch] text-sm leading-relaxed"
            style={{ color: "var(--dr-muted)" }}
          >
            Kerjakan pretest dan posttest pada salah satu sistem organ untuk melihat perkembanganmu
            di sini.
          </p>
          <Link
            href="/materi"
            className="mt-5 inline-block rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Jelajahi katalog materi
          </Link>
        </div>
      ) : (
        <section className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-editorial text-2xl leading-snug">
              Perbandingan pretest dan posttest
            </h2>
            <div className="dr-meta-row">
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--dr-sage)" }}
                />
                Pretest
              </span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: "var(--dr-forest)" }}
                />
                Posttest
              </span>
            </div>
          </div>

          <div className="dr-card divide-y overflow-hidden" style={{ borderColor: "var(--dr-divider)" }}>
            {progress.map((item) => {
              const meta = lessonTitleMap.get(item.module_slug);
              const pre = item.pretest_score;
              const post = item.posttest_score;
              const delta =
                typeof pre === "number" && typeof post === "number" ? post - pre : null;

              return (
                <div key={item.module_slug} className="space-y-3 p-5 sm:p-6">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 space-y-0.5">
                      <Link
                        href={`/materi/${item.module_slug}`}
                        className="block text-base font-medium leading-snug hover:underline"
                      >
                        {meta?.title ?? item.module_slug}
                      </Link>
                      {meta?.systemName && (
                        <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                          Sistem {meta.systemName}
                        </p>
                      )}
                    </div>

                    <div className="dr-meta-row dr-tabular shrink-0">
                      <span>Pretest {pre !== null ? `${pre}%` : "—"}</span>
                      <span aria-hidden="true">·</span>
                      <span style={{ color: "var(--dr-ink)", fontWeight: 600 }}>
                        Posttest {post !== null ? `${post}%` : "Belum"}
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

                  <div className="space-y-1.5">
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--dr-surface-soft)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pre ?? 0}%`,
                          backgroundColor: "var(--dr-sage)",
                        }}
                      />
                    </div>
                    <div
                      className="h-2 w-full overflow-hidden rounded-full"
                      style={{ backgroundColor: "var(--dr-surface-soft)" }}
                    >
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${post ?? 0}%`,
                          backgroundColor: "var(--dr-forest)",
                        }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Riwayat Poin Belajar */}
      {ledger.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl leading-snug">Riwayat poin belajar</h2>
          <div className="dr-card overflow-hidden">
            <ul className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
              {ledger.map((row) => (
                <li
                  key={row.id}
                  className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm sm:px-6"
                >
                  <span style={{ color: "var(--dr-ink)" }}>{row.reason}</span>
                  <span
                    className="dr-tabular shrink-0 text-right text-xs font-semibold"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    +{row.points} XP
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>
      )}
    </div>
  );
}
