import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronDown } from "lucide-react";
import { getOrganSystem, type LessonItem } from "@/lib/content/obsidian";

const STAGE_LABEL_BY_SLUG: Record<string, string> = {
  endokrin: "Preklinik & Koas",
  gastrointestinal: "Preklinik & Koas",
  hematoimmuno: "Preklinik",
  intergumen: "Preklinik",
  kardiovaskular: "Klinis & Koas",
  nefro: "Preklinik",
  neuro: "Preklinik & Koas",
  obsgyn: "Klinis & Koas",
  osce: "Preklinik & Koas",
  pulmo: "Preklinik & Koas",
};

function groupLessons(lessons: LessonItem[]): Array<{ name: string; items: LessonItem[] }> {
  const map = new Map<string, LessonItem[]>();
  for (const ls of lessons) {
    const key = (ls.group || "Umum").trim();
    const list = map.get(key) ?? [];
    list.push(ls);
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
}

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ system: string }>;
}) {
  const { system } = await params;
  const sys = getOrganSystem(system);
  if (!sys) notFound();

  const stageLabel = STAGE_LABEL_BY_SLUG[sys.slug] ?? "Preklinik & Koas";
  const groups = groupLessons(sys.lessons);
  const showGroupHeadings =
    groups.length > 1 ||
    (groups.length === 1 &&
      groups[0].name.toLowerCase() !== "umum" &&
      groups[0].name.toLowerCase() !== sys.name.toLowerCase());

  return (
    <div className="space-y-12">
      <header className="space-y-3 py-4 sm:py-8">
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

        <h1 className="font-editorial text-3xl leading-[1.15] tracking-tight sm:text-4xl">
          Sistem {sys.name}
        </h1>
        <p className="max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          Pilih submateri untuk mulai pretest.
        </p>
        <p className="dr-meta-row dr-tabular pt-0.5">
          <span>{sys.lessons.length} submateri</span>
          <span aria-hidden="true">·</span>
          <span>{stageLabel}</span>
        </p>
      </header>

      <div className="space-y-10">
        {groups.map((grp) => (
          <section key={grp.name} className="space-y-4">
            {showGroupHeadings && (
              <h2 className="font-editorial text-2xl leading-snug">{grp.name}</h2>
            )}

            <div className="dr-card overflow-hidden">
              <ul className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
                {grp.items.map((ls) => (
                  <li key={ls.slug}>
                    <Link
                      href={`/materi/${sys.slug}/${ls.slug}`}
                      className="group flex items-center justify-between gap-4 px-5 py-4 transition-colors hover:bg-[var(--dr-surface-soft)] sm:px-6"
                    >
                      <div className="min-w-0 space-y-1">
                        <h3 className="text-base font-medium leading-snug group-hover:underline">
                          {ls.title}
                        </h3>
                        <p className="dr-meta-row dr-tabular">
                          <span>{ls.group}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {ls.questionCount > 0
                              ? `${ls.questionCount} soal pre/posttest`
                              : "Materi bacaan"}
                          </span>
                        </p>
                      </div>

                      <span
                        className="shrink-0 text-sm font-medium"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        Buka
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        ))}
      </div>

      {sys.landingHtml && (
        <section aria-label={`Peta kompetensi dan catatan pengantar ${sys.name}`}>
          <details className="dr-card group overflow-hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-5 sm:px-6">
              <div className="space-y-1">
                <p className="dr-eyebrow">Peta kompetensi</p>
                <h2 className="font-editorial text-xl leading-snug sm:text-2xl">
                  Peta kompetensi SKDI &amp; catatan pengantar {sys.name}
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
    </div>
  );
}
