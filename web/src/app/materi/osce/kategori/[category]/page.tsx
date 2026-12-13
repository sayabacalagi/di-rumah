import Link from "next/link";
import { notFound } from "next/navigation";
import {
  classifyOsceLessonCategory,
  getSectionsForCategory,
  OSCE_CATEGORY_PAGES,
  stripOsceBadge,
  type OsceCategoryKey,
} from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function normalizeMatchText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default async function OsceCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const meta = OSCE_CATEGORY_PAGES[category as OsceCategoryKey];
  if (!meta) notFound();

  const osceSys = getOrganSystem("osce");
  const lessons = osceSys?.lessons ?? [];
  const sections = getSectionsForCategory(meta.key);

  const matchingLessons = lessons.filter(
    (ls) => classifyOsceLessonCategory(ls.group, ls.title) === meta.key
  );

  return (
    <div className="dr-reveal space-y-8">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link
          href="/materi"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href="/materi/osce"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          OSCE &amp; Keterampilan Klinis
        </Link>
        <span aria-hidden="true">/</span>
        <span>{meta.title}</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <h1 className="font-editorial text-3xl sm:text-4xl">{meta.title}</h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          {meta.description}
        </p>
      </header>

      {sections.length > 0 ? (
        <section aria-label={`Kartu ${meta.title}`} className="grid gap-5 md:grid-cols-2">
          {sections.map((sec) => {
            const totalItems = sec.subnodes.reduce((acc, s) => acc + s.items.length, 0);
            return (
              <article
                key={sec.id}
                className="dr-card flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white/75 p-5"
              >
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="inline-flex h-7 items-center justify-center rounded-full px-2.5 text-xs font-bold"
                        style={{
                          backgroundColor: "rgba(31, 92, 77, 0.12)",
                          color: "var(--dr-forest)",
                        }}
                      >
                        {sec.code}
                      </span>
                      <h2 className="font-editorial text-lg leading-snug">
                        <Link
                          href={`/materi/osce/kategori/${meta.key}/${sec.id}`}
                          className="hover:underline"
                        >
                          {sec.code}. {sec.title}
                        </Link>
                      </h2>
                    </div>
                    <span className="dr-tabular shrink-0 text-xs text-black/50">
                      {totalItems} materi
                    </span>
                  </div>

                  <div className="space-y-3.5">
                    {sec.subnodes.map((sub) => (
                      <div key={sub.id} className="space-y-1.5">
                        <Link
                          href={`/materi/osce/kategori/${meta.key}/${sec.id}/${sub.id}`}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          <span>
                            {sub.code}. {sub.title}
                          </span>
                          <span aria-hidden="true">→</span>
                        </Link>

                        <ul className="space-y-1 pl-1">
                          {sub.items.map((rawItem) => {
                            const { cleanLabel, badge } = stripOsceBadge(rawItem);
                            const normTarget = normalizeMatchText(cleanLabel);
                            const matched = lessons.find((ls) => {
                              const normTitle = normalizeMatchText(ls.title);
                              return (
                                normTitle.includes(normTarget) ||
                                normTarget.includes(normTitle)
                              );
                            });

                            const href = matched
                              ? `/materi/osce/${matched.slug}`
                              : `/materi/osce/kategori/${meta.key}/${sec.id}/${sub.id}`;

                            return (
                              <li key={rawItem}>
                                <Link
                                  href={href}
                                  className="group flex items-center justify-between gap-2 rounded-lg px-2 py-1 text-sm transition hover:bg-black/[0.03]"
                                >
                                  <span className="truncate group-hover:underline">
                                    {cleanLabel}
                                  </span>
                                  {badge ? (
                                    <span className="shrink-0 rounded bg-black/[0.06] px-1.5 py-0.5 text-[10px] font-medium text-black/60">
                                      {badge}
                                    </span>
                                  ) : null}
                                </Link>
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-2">
                  <Link
                    href={`/materi/osce/kategori/${meta.key}/${sec.id}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    <span>Lihat bagian {sec.code}</span>
                    <span aria-hidden="true">→</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </section>
      ) : (
        <section aria-label={`Daftar materi ${meta.title}`} className="grid gap-3 sm:grid-cols-2">
          {matchingLessons.map((ls) => (
            <Link
              key={ls.slug}
              href={`/materi/osce/${ls.slug}`}
              className="dr-card flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white/75 px-4 py-3 text-sm font-medium transition hover:border-[var(--dr-forest)]"
            >
              <span className="truncate">{ls.title}</span>
              <span className="shrink-0 text-xs" style={{ color: "var(--dr-forest)" }}>
                →
              </span>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
