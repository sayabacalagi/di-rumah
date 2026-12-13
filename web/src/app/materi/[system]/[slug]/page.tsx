import { JsonLd } from "@/components/seo/JsonLd";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { notFound } from "next/navigation";
import { ComingSoonSeyaCard } from "@/components/materi/ComingSoonSeyaCard";
import { LessonRunner, type GradeResult } from "@/components/materi/LessonRunner";
import { getLessonWithPublicQuiz, getOrganSystem, getServerQuizAnswers } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ system: string; slug: string }>;
}): Promise<Metadata> {
  const { system, slug } = await params;
  const data = await getLessonWithPublicQuiz(system, slug);
  if (!data) return { title: "Submateri tidak ditemukan | di-rumah" };
  const title = `${data.lesson.title} — ${data.lesson.systemName} | di-rumah`;
  const description = `Ringkasan materi ${data.lesson.title} pada blok ${data.lesson.systemName} lengkap dengan latihan soal pretest dan posttest.`;
  const url = `https://di-rumah.com/materi/${data.lesson.systemSlug}/${data.lesson.slug}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      images: [{ url: "/images/og-card.jpg", width: 1200, height: 630 }], title, description, url, type: "article" },
  };
}

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ system: string; slug: string }>;
}) {
  const { system, slug } = await params;
  const data = await getLessonWithPublicQuiz(system, slug);
  if (!data) notFound();

  const sys = getOrganSystem(system);
  const allLessons = sys?.lessons ?? [];
  const currentIdx = allLessons.findIndex((l) => l.slug === data.lesson.slug);
  const prevLesson = currentIdx > 0 ? allLessons[currentIdx - 1] : null;
  const nextLesson =
    currentIdx >= 0 && currentIdx < allLessons.length - 1
      ? allLessons[currentIdx + 1]
      : null;

  const fullSlug = `${data.lesson.systemSlug}/${data.lesson.slug}`;
  let initialPreResult: GradeResult | null = null;
  let initialPostResult: GradeResult | null = null;
  let initialPostAnswers: Record<string, string> = {};

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user) {
    const { data: progress } = await supabase
      .from("learning_progress")
      .select(
        "pretest_score, pretest_correct, pretest_total, pretest_timed_out, pretest_submitted_at, posttest_score, posttest_correct, posttest_total, posttest_timed_out, posttest_submitted_at, raw_record"
      )
      .eq("user_id", user.id)
      .eq("module_slug", fullSlug)
      .maybeSingle();

    if (progress) {
      const raw =
        progress.raw_record && typeof progress.raw_record === "object"
          ? (progress.raw_record as Record<string, unknown>)
          : {};

      const hasPre =
        Boolean(progress.pretest_submitted_at) || typeof progress.pretest_score === "number";
      if (hasPre && typeof progress.pretest_score === "number") {
        const preWrong = Array.isArray(raw.pretestWrongNums)
          ? (raw.pretestWrongNums as number[])
          : Array.isArray(raw.wrongNums) && raw.lastMode === "pretest"
            ? (raw.wrongNums as number[])
            : [];
        initialPreResult = {
          score: progress.pretest_score,
          correct: progress.pretest_correct ?? 0,
          total: progress.pretest_total ?? data.publicQuiz.length,
          wrongNums: preWrong,
          timedOut: Boolean(progress.pretest_timed_out),
          saved: true,
          alreadyLocked: true,
        };
      }

      const hasPost =
        Boolean(progress.posttest_submitted_at) || typeof progress.posttest_score === "number";
      if (hasPost && typeof progress.posttest_score === "number") {
        const serverQuestions = getServerQuizAnswers(system, slug) ?? [];
        const answerKey: Record<number, string> = {};
        const explanationMap: Record<number, string> = {};
        for (const q of serverQuestions) {
          answerKey[q.num] = q.answer;
          if (q.explanation) explanationMap[q.num] = q.explanation;
        }

        const postWrong = Array.isArray(raw.posttestWrongNums)
          ? (raw.posttestWrongNums as number[])
          : Array.isArray(raw.wrongNums) && raw.lastMode === "posttest"
            ? (raw.wrongNums as number[])
            : [];

        if (raw.posttestAnswers && typeof raw.posttestAnswers === "object") {
          initialPostAnswers = raw.posttestAnswers as Record<string, string>;
        }

        initialPostResult = {
          score: progress.posttest_score,
          correct: progress.posttest_correct ?? 0,
          total: progress.posttest_total ?? data.publicQuiz.length,
          wrongNums: postWrong,
          timedOut: Boolean(progress.posttest_timed_out),
          saved: true,
          alreadyLocked: true,
          correctAnswers: Object.keys(answerKey).length > 0 ? answerKey : undefined,
          explanations: Object.keys(explanationMap).length > 0 ? explanationMap : undefined,
        };
      }
    }
  }

  const rawHtml = String((data.lesson as unknown as Record<string, unknown>).html ?? "");
  const plainBody = rawHtml
    .replace(/<h1[^>]*>[\s\S]*?<\/h1>/gi, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const isDraftLesson = plainBody.length < 40 && data.publicQuiz.length === 0;

  const lessonUrl = `https://di-rumah.com/materi/${data.lesson.systemSlug}/${data.lesson.slug}`;
  const systemUrl = `https://di-rumah.com/materi/${data.lesson.systemSlug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Beranda", item: "https://di-rumah.com" },
          { "@type": "ListItem", position: 2, name: "Materi", item: "https://di-rumah.com/materi" },
          { "@type": "ListItem", position: 3, name: data.lesson.systemName, item: systemUrl },
          { "@type": "ListItem", position: 4, name: data.lesson.title, item: lessonUrl },
        ],
      },
      {
        "@type": ["Article", "LearningResource"],
        headline: data.lesson.title,
        description: `Ringkasan materi ${data.lesson.title} pada blok ${data.lesson.systemName} lengkap dengan latihan soal pretest dan posttest.`,
        inLanguage: "id-ID",
        educationalLevel: "Medical Education",
        mainEntityOfPage: lessonUrl,
        isPartOf: {
          "@type": "Course",
          name: data.lesson.systemName,
          url: systemUrl,
        },
        publisher: {
          "@type": "Organization",
          name: "di-rumah",
          url: "https://di-rumah.com",
        },
      },
    ],
  };
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <JsonLd data={jsonLd} />
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-2">
        <Link
          href="/materi"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/materi/${data.lesson.systemSlug}`}
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          {data.lesson.systemName}
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate">{data.lesson.title}</span>
      </nav>

      {isDraftLesson ? (
        <section className="space-y-4">
          <header className="space-y-2 border-b pb-5" style={{ borderColor: "var(--dr-divider)" }}>
            <p
              className="text-xs font-bold tracking-widest uppercase"
              style={{ color: "var(--dr-terracotta)" }}
            >
              {data.lesson.systemName}
            </p>
            <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
              {data.lesson.title}
            </h1>
          </header>
          <ComingSoonSeyaCard
            title={data.lesson.title}
            variant="draft"
            backHref={`/materi/${data.lesson.systemSlug}`}
            backLabel={`Kembali ke ${data.lesson.systemName}`}
          />
        </section>
      ) : (
        <LessonRunner
          lesson={data.lesson}
          quiz={data.publicQuiz}
          initialPreResult={initialPreResult}
          initialPostResult={initialPostResult}
          initialPostAnswers={initialPostAnswers}
        />
      )}

      {(prevLesson || nextLesson) && (
        <nav
          aria-label="Navigasi submateri"
          className="grid grid-cols-1 gap-3 border-t pt-6 sm:grid-cols-2"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {prevLesson ? (
            <Link
              href={`/materi/${data.lesson.systemSlug}/${prevLesson.slug}`}
              className="dr-card group flex items-center gap-3 px-4 py-3.5 transition-colors hover:border-[var(--dr-forest)]"
            >
              <ArrowLeft
                className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5"
                style={{ color: "var(--dr-forest)" }}
                aria-hidden="true"
              />
              <div className="min-w-0">
                <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  Sebelumnya
                </p>
                <p className="truncate text-sm font-medium">{prevLesson.title}</p>
              </div>
            </Link>
          ) : (
            <div className="hidden sm:block" />
          )}

          {nextLesson && (
            <Link
              href={`/materi/${data.lesson.systemSlug}/${nextLesson.slug}`}
              className="dr-card group flex items-center justify-end gap-3 px-4 py-3.5 text-right transition-colors hover:border-[var(--dr-forest)]"
            >
              <div className="min-w-0">
                <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  Berikutnya
                </p>
                <p className="truncate text-sm font-medium">{nextLesson.title}</p>
              </div>
              <ArrowRight
                className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                style={{ color: "var(--dr-forest)" }}
                aria-hidden="true"
              />
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
