import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import {
  SystemLessonsClient,
  type SystemLessonLite,
} from "@/components/materi/SystemLessonsClient";
import { getOrganSystem } from "@/lib/content/obsidian";

const STAGE_LABEL_BY_SLUG: Record<string, string> = {
  endokrin: "Preklinik & Koas",
  forensik: "Klinis & Koas",
  gastrointestinal: "Preklinik & Koas",
  hematoimmuno: "Preklinik & Koas",
  indera: "Klinis & Koas",
  intergumen: "Preklinik & Koas",
  kardiovaskular: "Klinis & Koas",
  muskuloskeletal: "Preklinik & Koas",
  nefro: "Preklinik & Koas",
  neuro: "Preklinik & Koas",
  obsgyn: "Klinis & Koas",
  osce: "Preklinik & Koas",
  pediatri: "Klinis & Koas",
  psikiatri: "Klinis & Koas",
  pulmo: "Preklinik & Koas",
  skn: "Klinis & Koas",
};

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ system: string }>;
}) {
  const { system } = await params;
  const sys = getOrganSystem(system);
  if (!sys) notFound();

  const stageLabel = STAGE_LABEL_BY_SLUG[sys.slug] ?? "Preklinik & Koas";
  const liteLessons: SystemLessonLite[] = sys.lessons.map((ls) => ({
    slug: ls.slug,
    title: ls.title,
    group: ls.group,
    questionCount: ls.questionCount,
  }));

  return (
    <div className="space-y-10">
      <header className="space-y-2.5 pt-2 sm:pt-4">
        <nav aria-label="Breadcrumb" className="dr-meta-row">
          <Link
            href="/materi"
            className="font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Katalog materi
          </Link>
          <span aria-hidden="true">/</span>
          <span>{sys.name}</span>
        </nav>

        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h1 className="font-editorial text-3xl leading-[1.15] tracking-tight sm:text-4xl">
            {sys.name}
          </h1>
          <p className="dr-meta-row dr-tabular">
            <span>{sys.lessons.length} submateri</span>
            <span aria-hidden="true">·</span>
            <span>{stageLabel}</span>
          </p>
        </div>
      </header>

      {sys.landingHtml && (
        <section aria-label={`Catatan pengantar dan peta kompetensi ${sys.name}`}>
          <details className="dr-card group overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6">
              <div className="space-y-0.5">
                <p className="dr-eyebrow">Pengantar &amp; SKDI</p>
                <h2 className="font-editorial text-lg leading-snug sm:text-xl">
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
              className="dr-article-content dr-landing-editorial border-t px-5 py-8 sm:px-8"
              style={{ borderColor: "var(--dr-divider)" }}
              dangerouslySetInnerHTML={{ __html: sys.landingHtml }}
            />
          </details>
        </section>
      )}

      <SystemLessonsClient
        systemSlug={sys.slug}
        systemName={sys.name}
        lessons={liteLessons}
      />
    </div>
  );
}
