import { JsonLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import {
  SystemLessonsClient,
  type SystemLessonLite,
} from "@/components/materi/SystemLessonsClient";
import { FARMAKOLOGI_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem, getOrganSystemWithLanding } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ system: string }>;
}): Promise<Metadata> {
  const { system } = await params;
  const sys = getOrganSystem(system);
  if (!sys) return { title: "Materi tidak ditemukan" };
  const title = sys.name;
  const description = `Pelajari ${sys.lessons.length} submateri ${sys.name} lengkap dengan ringkasan konsep inti, pretest, dan posttest di di-rumah.`;
  const url = `https://di-rumah.com/materi/${sys.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      images: [{ url: "/images/og-card.jpg", width: 1200, height: 630 }], title, description, url, type: "website" },
  };
}

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ system: string }>;
}) {
  const { system } = await params;
  const sys = await getOrganSystemWithLanding(system);
  if (!sys) notFound();

  const progressMap = new Map<
    string,
    {
      posttestScore: number;
      posttestCorrect: number | null;
      posttestTotal: number | null;
      attemptCount: number;
      isRetake: boolean;
    }
  >();

  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const prefixes = sys.lessons.map((ls) => `${sys.slug}/${ls.slug}`);
      const { data: rows } = await supabase
        .from("learning_progress")
        .select("module_slug, posttest_score, posttest_correct, posttest_total, raw_record")
        .eq("user_id", user.id)
        .in("module_slug", prefixes);

      for (const row of rows ?? []) {
        if (typeof row.posttest_score !== "number") continue;
        const slugPart = String(row.module_slug || "").replace(`${sys.slug}/`, "");
        const raw =
          row.raw_record && typeof row.raw_record === "object"
            ? (row.raw_record as Record<string, unknown>)
            : {};
        const attemptsArr = Array.isArray(raw.posttestAttempts)
          ? (raw.posttestAttempts as Array<Record<string, unknown>>)
          : [];
        const attemptCount = Math.max(1, attemptsArr.length || 1);
        const lastAttempt = attemptsArr.length > 0 ? attemptsArr[attemptsArr.length - 1] : null;
        const isRetake = Boolean(lastAttempt?.isRetake) || attemptCount > 1;

        progressMap.set(slugPart, {
          posttestScore: row.posttest_score,
          posttestCorrect: typeof row.posttest_correct === "number" ? row.posttest_correct : null,
          posttestTotal: typeof row.posttest_total === "number" ? row.posttest_total : null,
          attemptCount,
          isRetake,
        });
      }
    }
  } catch {
    // Tetap tampilkan daftar submateri jika sesi belum login
  }

  const liteLessons: SystemLessonLite[] = sys.lessons.map((ls) => {
    const prog = progressMap.get(ls.slug);
    return {
      slug: ls.slug,
      title: ls.title,
      group: ls.group,
      questionCount: ls.questionCount,
      posttestScore: prog?.posttestScore ?? null,
      posttestCorrect: prog?.posttestCorrect ?? null,
      posttestTotal: prog?.posttestTotal ?? null,
      attemptCount: prog?.attemptCount ?? 0,
      isRetake: prog?.isRetake ?? false,
    };
  });

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: "https://di-rumah.com" },
          { "@type": "ListItem", position: 2, name: "Materi", item: "https://di-rumah.com/materi" },
          { "@type": "ListItem", position: 3, name: sys.name, item: `https://di-rumah.com/materi/${sys.slug}` },
        ],
      },
      {
        "@type": "Course",
        name: `Materi ${sys.name}`,
        description: `Pelajari ${sys.lessons.length} submateri ${sys.name} lengkap dengan ringkasan konsep inti, pretest, dan posttest di di-rumah.`,
        inLanguage: "id-ID",
        url: `https://di-rumah.com/materi/${sys.slug}`,
        provider: {
          "@type": "Organization",
          name: "di-rumah",
          url: "https://di-rumah.com",
        },
      },
    ],
  };
  return (
    <div className="dr-reveal space-y-8 sm:space-y-10">
      <JsonLd data={jsonLd} />
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link
          href="/materi"
          className="font-medium transition-opacity hover:opacity-80 hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>{sys.name}</span>
      </nav>

      {sys.landingHtml && (
        <section aria-label={`Catatan pengantar dan peta kompetensi ${sys.name}`}>
          <details className="dr-card dr-card-elevated group overflow-hidden rounded-[22px]">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 transition-colors hover:bg-[var(--dr-surface-soft)]/50 sm:px-7">
              <div className="space-y-1">
                <p className="dr-eyebrow">Pengantar &amp; SKDI</p>
                <h2 className="font-editorial text-xl leading-snug sm:text-2xl">
                  Catatan pengantar &amp; peta kompetensi {sys.name}
                </h2>
              </div>
              <ChevronDown
                className="h-5 w-5 shrink-0 transition-transform duration-200 group-open:rotate-180"
                style={{ color: "var(--dr-muted)" }}
                aria-hidden="true"
              />
            </summary>

            <div
              className="dr-article-content dr-landing-editorial border-t px-5 py-8 sm:px-8 sm:py-10"
              style={{ borderColor: "var(--dr-divider)" }}
              dangerouslySetInnerHTML={{ __html: sys.landingHtml }}
            />
          </details>
        </section>
      )}

      {sys.slug === "farmakologi" ? (
        <section aria-label="Farmakologi — Materi dan Golongan" className="space-y-8">
          <div className="space-y-1 border-b border-black/10 pb-5">
            <h1 className="font-editorial text-3xl sm:text-4xl">{sys.name}</h1>
            <p className="dr-tabular text-sm" style={{ color: "var(--dr-muted)" }}>
              {sys.lessons.length} materi · {FARMAKOLOGI_SECTIONS.length} golongan
            </p>
          </div>

          <div className="grid gap-6 lg:grid-cols-2">
            {/* Kartu 1: Materi */}
            <article className="dr-card flex flex-col gap-4 rounded-2xl border border-black/10 bg-white/75 p-5">
              <div className="flex items-center justify-between gap-3 border-b border-black/10 pb-3">
                <h2 className="font-editorial text-xl leading-snug">Materi</h2>
                <span className="dr-tabular text-xs text-black/55">
                  {sys.lessons.length} materi
                </span>
              </div>

              <ul className="divide-y divide-black/10">
                {sys.lessons.map((ls) => (
                  <li key={ls.slug}>
                    <Link
                      href={`/materi/farmakologi/${ls.slug}`}
                      className="group flex items-center justify-between gap-3 py-2.5 text-sm transition hover:bg-black/[0.02]"
                    >
                      <div className="min-w-0">
                        <p className="truncate font-medium group-hover:underline">{ls.title}</p>
                        {ls.group ? (
                          <p className="truncate text-xs text-black/50">{ls.group}</p>
                        ) : null}
                      </div>
                      <span
                        className="shrink-0 text-xs font-medium"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        →
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </article>

            {/* Kartu 2: Golongan */}
            <article className="dr-card flex flex-col gap-4 rounded-2xl border border-black/10 bg-white/75 p-5">
              <div className="flex items-center justify-between gap-3 border-b border-black/10 pb-3">
                <h2 className="font-editorial text-xl leading-snug">Golongan</h2>
                <span className="dr-tabular text-xs text-black/55">
                  {FARMAKOLOGI_SECTIONS.length} golongan
                </span>
              </div>

              <div className="space-y-4">
                {FARMAKOLOGI_SECTIONS.map((sec) => (
                  <div key={sec.id} className="space-y-1.5 border-b border-black/[0.06] pb-3 last:border-b-0 last:pb-0">
                    <Link
                      href={`/materi/farmakologi/${sec.id}`}
                      className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      <span>{sec.title}</span>
                      <span aria-hidden="true">→</span>
                    </Link>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {sec.subnodes.map((sub) => (
                        <Link
                          key={sub.id}
                          href={`/materi/farmakologi/${sec.id}/${sub.id}`}
                          className="rounded-full border border-black/12 bg-white/80 px-3 py-1 text-xs font-medium transition hover:border-[var(--dr-forest)]"
                        >
                          {sub.title}
                        </Link>
                      ))}
                    </div>

                    <ul className="space-y-0.5 pl-1 pt-1">
                      {sec.subnodes.flatMap((sub) =>
                        sub.items.map((rawItem) => {
                          const { cleanLabel } = stripOsceBadge(rawItem);
                          const qNorm = cleanLabel.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
                          const matched = sys.lessons.find((ls) => {
                            const tNorm = ls.title.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
                            return tNorm.includes(qNorm) || qNorm.includes(tNorm);
                          });
                          const href = matched
                            ? `/materi/farmakologi/${matched.slug}`
                            : `/materi/farmakologi/${sec.id}/${sub.id}`;

                          return (
                            <li key={`${sub.id}-${rawItem}`}>
                              <Link
                                href={href}
                                className="block rounded-lg px-2 py-1 text-xs text-black/80 hover:bg-black/[0.03] hover:underline"
                              >
                                {cleanLabel}
                              </Link>
                            </li>
                          );
                        })
                      )}
                    </ul>
                  </div>
                ))}
              </div>
            </article>
          </div>
        </section>
      ) : (
      <SystemLessonsClient
        systemSlug={sys.slug}
        systemName={sys.name}
        lessons={liteLessons}
      />
      )}
    </div>
  );
}
