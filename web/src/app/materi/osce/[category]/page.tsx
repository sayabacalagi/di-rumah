import Link from "next/link";
import { Stethoscope } from "lucide-react";
import {
  classifyOsceLessonCategory,
  getSectionsForCategory,
  OSCE_CATEGORY_PAGES,
  stripOsceBadge,
  type OsceCategoryKey,
} from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";
import LessonDetailPage from "@/app/materi/[system]/[slug]/page";

export const dynamic = "force-dynamic";

function normalizeMatchText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default async function OsceShortCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const meta = OSCE_CATEGORY_PAGES[category as OsceCategoryKey];
  if (!meta) {
    return LessonDetailPage({ params: Promise.resolve({ system: "osce", slug: category }) });
  }

  const osceSys = getOrganSystem("osce");
  const lessons = osceSys?.lessons ?? [];
  const sections = getSectionsForCategory(meta.key);

  const matchingLessons = lessons.filter(
    (ls) => classifyOsceLessonCategory(ls.group, ls.title) === meta.key
  );

  const filteredSections = sections
    .map((sec) => {
      const visibleSubnodes = sec.subnodes
        .map((sub) => {
          const visibleItems = sub.items
            .map((rawItem) => {
              const { cleanLabel, badge } = stripOsceBadge(rawItem);
              const normTarget = normalizeMatchText(cleanLabel);
              const matched = lessons.find((ls) => {
                const normTitle = normalizeMatchText(ls.title);
                return normTitle.includes(normTarget) || normTarget.includes(normTitle);
              });
              return matched ? { rawItem, cleanLabel, badge, matched } : null;
            })
            .filter((x): x is NonNullable<typeof x> => x !== null);
          return { ...sub, visibleItems };
        })
        .filter((sub) => sub.visibleItems.length > 0);
      return { ...sec, visibleSubnodes };
    })
    .filter((sec) => sec.visibleSubnodes.length > 0);

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>OSCE</span>
        <span aria-hidden="true">/</span>
        <span>{meta.title}</span>
      </nav>

      {filteredSections.length > 0 ? (
        <section aria-label={`Kartu ${meta.title}`} className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredSections.map((sec) => {
            const totalItems = sec.visibleSubnodes.reduce((acc, s) => acc + s.visibleItems.length, 0);
            return (
              <article
                key={sec.id}
                className="flex flex-col justify-between rounded-xl border p-5"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div className="space-y-4">
                  <div
                    className="flex items-start justify-between gap-3 border-b pb-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                        style={{
                          borderColor: "var(--dr-border)",
                          backgroundColor: "var(--dr-surface-soft)",
                          color: "var(--dr-forest)",
                        }}
                        aria-hidden="true"
                      >
                        <Stethoscope className="h-4 w-4" strokeWidth={1.6} />
                      </span>
                      <h2 className="font-editorial pt-0.5 text-lg leading-snug">{sec.title}</h2>
                    </div>
                    <span className="dr-tabular shrink-0 text-xs" style={{ color: "var(--dr-muted)" }}>
                      {totalItems}
                    </span>
                  </div>

                  <div className="space-y-3">
                    {sec.visibleSubnodes.map((sub) => (
                      <div key={sub.id} className="space-y-1">
                        <Link
                          href={`/materi/osce/${meta.key}/${sec.id}/${sub.id}`}
                          className="inline-flex items-center gap-1 text-xs font-semibold hover:underline"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          <span>{sub.title}</span>
                          <span aria-hidden="true">→</span>
                        </Link>

                        <ul className="space-y-1">
                          {sub.visibleItems.map(({ rawItem, cleanLabel, badge, matched }) => (
                            <li key={rawItem}>
                              <Link
                                href={`/materi/osce/${matched.slug}`}
                                className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-xs font-medium transition"
                                style={{
                                  backgroundColor: "var(--dr-paper)",
                                  color: "var(--dr-ink)",
                                }}
                              >
                                <span className="truncate group-hover:underline">{cleanLabel}</span>
                                <span className="shrink-0 text-[11px]" style={{ color: "var(--dr-muted)" }}>
                                  {badge ? `${badge} · ` : ""}→
                                </span>
                              </Link>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section aria-label={`Daftar materi ${meta.title}`} className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matchingLessons.map((ls) => (
            <Link
              key={ls.slug}
              href={`/materi/osce/${ls.slug}`}
              className="group flex flex-col justify-between rounded-xl border p-5 transition hover:border-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              <div className="flex items-start gap-3.5">
                <span
                  className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface-soft)",
                    color: "var(--dr-forest)",
                  }}
                  aria-hidden="true"
                >
                  <Stethoscope className="h-5 w-5" strokeWidth={1.6} />
                </span>
                <h2 className="font-editorial pt-1 text-lg leading-snug group-hover:underline">
                  {ls.title}
                </h2>
              </div>

              <div
                className="mt-5 flex items-center justify-between border-t pt-3 text-xs font-medium"
                style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
              >
                <span className="transition-colors group-hover:text-[var(--dr-forest)]">Buka modul</span>
                <span
                  aria-hidden="true"
                  className="transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--dr-forest)]"
                >
                  →
                </span>
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
