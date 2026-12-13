import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ANAMNESIS_SECTIONS,
  classifyOsceLessonCategory,
  OSCE_CATEGORY_PAGES,
  type OsceCategoryKey,
} from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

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
        <p className="dr-eyebrow">Halaman Kategori OSCE</p>
        <h1 className="font-editorial text-3xl sm:text-4xl">{meta.title}</h1>
        <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          {meta.description}
        </p>
      </header>

      {meta.key === "anamnesis" ? (
        <section aria-label="Pil Bagian Anamnesis" className="space-y-4">
          <h2 className="font-editorial text-xl">Pilih Bagian Anamnesis</h2>
          <div className="flex flex-wrap gap-2.5">
            {ANAMNESIS_SECTIONS.map((sec) => {
              const totalItems = sec.subnodes.reduce((acc, s) => acc + s.items.length, 0);
              return (
                <Link
                  key={sec.id}
                  href={`/materi/osce/kategori/anamnesis/${sec.id}`}
                  className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/70 px-4 py-2 text-sm font-medium transition hover:border-[var(--dr-forest)]"
                >
                  <span
                    className="inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-bold"
                    style={{ backgroundColor: "rgba(31, 92, 77, 0.12)", color: "var(--dr-forest)" }}
                  >
                    {sec.code}
                  </span>
                  <span>
                    {sec.code}. {sec.title}
                  </span>
                  <span className="dr-tabular text-xs text-black/50">
                    {sec.subnodes.length} pil · {totalItems} materi
                  </span>
                </Link>
              );
            })}
          </div>
        </section>
      ) : null}

      <section aria-label={`Daftar materi ${meta.title}`} className="space-y-3">
        <h2 className="font-editorial text-xl">
          Daftar Materi {meta.title} ({matchingLessons.length})
        </h2>
        {matchingLessons.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
            Belum ada file materi terpetakan di kategori ini.
          </p>
        ) : (
          <div className="divide-y divide-black/10 rounded-2xl border border-black/10 bg-white/60">
            {matchingLessons.map((ls) => (
              <Link
                key={ls.slug}
                href={`/materi/osce/${ls.slug}`}
                className="flex items-center justify-between gap-4 px-5 py-3.5 text-sm transition hover:bg-black/[0.02]"
              >
                <div className="min-w-0">
                  <p className="truncate font-medium">{ls.title}</p>
                  <p className="truncate text-xs text-black/50">{ls.group}</p>
                </div>
                <span className="shrink-0 text-xs font-medium" style={{ color: "var(--dr-forest)" }}>
                  Buka →
                </span>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
