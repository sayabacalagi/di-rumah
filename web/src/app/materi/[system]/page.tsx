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
        <section aria-label="Medications / Symptomp(s)" className="space-y-6">
          <div className="space-y-1">
            <p className="dr-eyebrow">Medications / Symptomp(s)</p>
            <h1 className="font-editorial text-3xl sm:text-4xl">{sys.name}</h1>
          </div>

          <div className="grid gap-5 md:grid-cols-2">
            {FARMAKOLOGI_SECTIONS.map((sec) => {
              const totalItems = sec.subnodes.reduce((acc, s) => acc + s.items.length, 0);
              return (
                <article
                  key={sec.id}
                  className="dr-card flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white/75 p-5"
                >
                  <div className="space-y-4">
                    <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3">
                      <h2 className="font-editorial text-lg leading-snug">{sec.title}</h2>
                      <span className="dr-tabular shrink-0 text-xs text-black/50">
                        {totalItems} item
                      </span>
                    </div>

                    <div className="space-y-3">
                      {sec.subnodes.map((sub) => (
                        <div key={sub.id} className="space-y-1">
                          <Link
                            href={`/materi/farmakologi/${sec.id}/${sub.id}`}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase"
                            style={{ color: "var(--dr-forest)" }}
                          >
                            <span>{sub.title}</span>
                            <span aria-hidden="true">→</span>
                          </Link>

                          <ul className="space-y-1 pl-1">
                            {sub.items.map((rawItem) => {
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
                                <li key={rawItem}>
                                  <Link
                                    href={href}
                                    className="block rounded-lg px-2 py-1 text-sm hover:bg-black/[0.03] hover:underline"
                                  >
                                    {cleanLabel}
                                  </Link>
                                </li>
                              );
                            })}
                          </ul>
                        </div>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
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
