import Link from "next/link";
import { Award, BookOpen, Sparkles, TrendingUp } from "lucide-react";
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

export default async function RaportPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <p
          className="text-xs font-bold tracking-widest uppercase"
          style={{ color: "var(--dr-terracotta)" }}
        >
          RAPORT BELAJAR
        </p>
        <h1 className="font-editorial mt-2 text-2xl">Masuk untuk melihat Raport &amp; Poinmu.</h1>
        <p className="mx-auto mt-2 max-w-md text-sm" style={{ color: "var(--dr-muted)" }}>
          Rekapitulasi nilai Pretest, Posttest, tren peningkatan belajar, dan saldo Poin Belajar
          tersimpan aman di akun @handle kamu.
        </p>
        <Link
          href="/auth"
          className="mt-5 inline-block rounded-xl px-5 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk / Buat @handle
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

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p
            className="text-xs font-bold tracking-widest uppercase"
            style={{ color: "var(--dr-terracotta)" }}
          >
            RAPORT BELAJAR
          </p>
          <h1 className="font-editorial mt-1 text-3xl">
            {profile?.display_name || profile?.handle || "Sejawat"}
          </h1>
          <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
            {profile?.handle}
            {profile?.academic_affiliation ? ` • ${profile.academic_affiliation}` : ""}
          </p>
        </div>

        <Link
          href="/ranking"
          className="rounded-xl border px-3.5 py-2 text-xs font-semibold"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-forest)",
          }}
        >
          Lihat Papan Peringkat →
        </Link>
      </header>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
            <Sparkles className="h-3.5 w-3.5" style={{ color: "var(--dr-terracotta)" }} />
            Poin Belajar
          </p>
          <p className="font-editorial mt-1 text-2xl" style={{ color: "var(--dr-terracotta)" }}>
            {pointsBalance} XP
          </p>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
            <BookOpen className="h-3.5 w-3.5" style={{ color: "var(--dr-forest)" }} />
            Modul Tuntas
          </p>
          <p className="font-editorial mt-1 text-2xl">{completedPost.length}</p>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
            <Award className="h-3.5 w-3.5" style={{ color: "var(--dr-forest)" }} />
            Rata Posttest
          </p>
          <p className="font-editorial mt-1 text-2xl">
            {avgPost !== null ? `${avgPost}%` : "—"}
          </p>
        </div>

        <div
          className="rounded-2xl border p-4"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="inline-flex items-center gap-1 text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
            <TrendingUp className="h-3.5 w-3.5" style={{ color: "var(--dr-forest)" }} />
            Rata Kenaikan
          </p>
          <p className="font-editorial mt-1 text-2xl">
            {avgDelta !== null ? `${avgDelta >= 0 ? "+" : ""}${avgDelta}%` : "—"}
          </p>
        </div>
      </div>

      {progress.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada progres belajar yang tercatat.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mulai kerjakan Pretest dan Posttest pada salah satu sistem organ untuk melihat grafik
            perkembanganmu di sini.
          </p>
          <Link
            href="/materi"
            className="mt-4 inline-block rounded-xl px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Jelajahi Katalog Materi →
          </Link>
        </div>
      ) : (
        <section
          className="space-y-4 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-xl">Perbandingan Pretest vs. Posttest</h2>
            <div className="flex items-center gap-3 text-[11px] font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "var(--dr-sage)" }} />
                Pretest
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ backgroundColor: "var(--dr-forest)" }} />
                Posttest
              </span>
            </div>
          </div>

          <div className="space-y-4">
            {progress.map((item) => {
              const meta = lessonTitleMap.get(item.module_slug);
              const pre = item.pretest_score;
              const post = item.posttest_score;
              const delta =
                typeof pre === "number" && typeof post === "number" ? post - pre : null;

              return (
                <div
                  key={item.module_slug}
                  className="space-y-2 border-b pb-4 last:border-b-0 last:pb-0"
                  style={{ borderColor: "var(--dr-border)" }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <Link
                        href={`/materi/${item.module_slug}`}
                        className="text-sm font-bold hover:underline"
                      >
                        {meta?.title ?? item.module_slug}
                      </Link>
                      {meta?.systemName && (
                        <p className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
                          Sistem {meta.systemName}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 text-xs tabular-nums">
                      <span style={{ color: "var(--dr-muted)" }}>
                        Pre: <strong>{pre !== null ? `${pre}%` : "—"}</strong>
                      </span>
                      <span>
                        Post: <strong>{post !== null ? `${post}%` : "Belum"}</strong>
                      </span>
                      {delta !== null && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[11px] font-bold"
                          style={{
                            backgroundColor: "var(--dr-surface-soft)",
                            color: delta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)",
                          }}
                        >
                          {delta >= 0 ? `+${delta}%` : `${delta}%`}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }}>
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${pre ?? 0}%`,
                          backgroundColor: "var(--dr-sage)",
                        }}
                      />
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }}>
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

      {ledger.length > 0 && (
        <section
          className="space-y-3 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <h2 className="font-editorial text-xl">Riwayat Poin Belajar Terbaru</h2>
          <div className="divide-y" style={{ borderColor: "var(--dr-border)" }}>
            {ledger.map((row) => (
              <div key={row.id} className="flex items-center justify-between py-2.5 text-xs">
                <span>{row.reason}</span>
                <span className="font-bold tabular-nums" style={{ color: "var(--dr-forest)" }}>
                  +{row.points} XP
                </span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
