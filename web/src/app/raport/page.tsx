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
      <div className="py-12 text-center">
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
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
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
    <div className="space-y-16">
      <header className="space-y-3 pt-6 sm:pt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
            Rapor belajar
          </h1>
          <Link
            href="/ranking"
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Papan peringkat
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

      {/* 3 metrik utama langsung di atas kanvas (tanpa border kartu) */}
      <section
        aria-label="Ringkasan capaian belajar"
        className="grid grid-cols-1 gap-8 border-y py-8 sm:grid-cols-3 sm:gap-0 sm:divide-x"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div className="sm:pr-8">
          <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Poin belajar
          </p>
          <p className="dr-tabular font-editorial mt-2 text-4xl leading-none">
            {pointsBalance}{" "}
            <span className="font-sans text-sm font-medium" style={{ color: "var(--dr-muted)" }}>
              XP
            </span>
          </p>
        </div>

        <div className="sm:px-8" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Modul tuntas
          </p>
          <p className="dr-tabular font-editorial mt-2 text-4xl leading-none">
            {completedPost.length}
          </p>
        </div>

        <div className="sm:pl-8" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Rata-rata posttest
          </p>
          <p className="dr-tabular font-editorial mt-2 text-4xl leading-none">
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

      {/* Progres per modul (flat, 1 bar bertumpuk) */}
      {progress.length === 0 ? (
        <div className="py-10 text-center">
          <p className="font-editorial text-xl">Belum ada progres tercatat.</p>
          <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mulai pretest pada salah satu modul di katalog materi.
          </p>
          <Link
            href="/materi"
            className="mt-5 inline-block rounded-full px-5 py-2 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Buka katalog materi
          </Link>
        </div>
      ) : (
        <section className="space-y-6">
          <div className="flex flex-wrap items-baseline justify-between gap-3">
            <h2 className="font-editorial text-2xl leading-snug">Progres modul</h2>
            <p className="dr-meta-row">
              <span>Garis tipis: pretest</span>
              <span aria-hidden="true">·</span>
              <span>Batang: posttest</span>
            </p>
          </div>

          <ul
            className="divide-y border-t"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            {progress.map((item) => {
              const meta = lessonTitleMap.get(item.module_slug);
              const pre = item.pretest_score;
              const post = item.posttest_score;
              const delta =
                typeof pre === "number" && typeof post === "number" ? post - pre : null;

              return (
                <li
                  key={item.module_slug}
                  className="space-y-3 py-5"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <div className="flex flex-wrap items-baseline justify-between gap-3">
                    <div className="min-w-0">
                      <Link
                        href={`/materi/${item.module_slug}`}
                        className="text-base font-medium hover:underline"
                      >
                        {meta?.title ?? item.module_slug}
                      </Link>
                      {meta?.systemName && (
                        <span
                          className="ml-2 text-xs"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          {meta.systemName}
                        </span>
                      )}
                    </div>

                    <div className="dr-meta-row dr-tabular shrink-0">
                      <span>
                        {pre !== null ? `${pre}%` : "—"} →{" "}
                        <strong style={{ color: "var(--dr-ink)" }}>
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

                  {/* 1 bar bertumpuk: Posttest sebagai batang, Pretest sebagai penanda */}
                  <div
                    className="relative h-2 w-full overflow-hidden rounded-full"
                    style={{ backgroundColor: "var(--dr-surface-soft)" }}
                  >
                    {post !== null && (
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(100, Math.max(0, post))}%`,
                          backgroundColor: "var(--dr-forest)",
                        }}
                      />
                    )}
                    {pre !== null && (
                      <span
                        title={`Pretest ${pre}%`}
                        className="absolute top-0 bottom-0 w-[2px]"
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

      {/* Riwayat Poin Belajar (flat) */}
      {ledger.length > 0 && (
        <section className="space-y-4">
          <h2 className="font-editorial text-2xl leading-snug">Riwayat poin</h2>
          <ul
            className="divide-y border-t"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            {ledger.map((row) => (
              <li
                key={row.id}
                className="flex items-center justify-between gap-4 py-3.5 text-sm"
                style={{ borderColor: "var(--dr-divider)" }}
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
        </section>
      )}
    </div>
  );
}
