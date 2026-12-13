import Link from "next/link";
import { FARMAKOLOGI_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";
import LessonDetailPage from "@/app/materi/[system]/[slug]/page";

export const dynamic = "force-dynamic";

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default async function FarmakologiSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const sec = FARMAKOLOGI_SECTIONS.find((s) => s.id === section);
  if (!sec) {
    return LessonDetailPage({ params: Promise.resolve({ system: "farmakologi", slug: section }) });
  }

  const fkSys = getOrganSystem("farmakologi");
  const lessons = fkSys?.lessons ?? [];

  return (
    <div className="dr-reveal space-y-8">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/materi/farmakologi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Farmakologi
        </Link>
        <span aria-hidden="true">/</span>
        <span>{sec.title}</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">Medications / Symptomp(s)</p>
        <h1 className="font-editorial text-3xl sm:text-4xl">{sec.title}</h1>
      </header>

      <div className="grid gap-4 sm:grid-cols-2">
        {sec.subnodes.map((sub) => (
          <div
            key={sub.id}
            className="dr-card rounded-2xl border border-black/10 bg-white/75 p-5 space-y-3"
          >
            <Link
              href={`/materi/farmakologi/${sec.id}/${sub.id}`}
              className="inline-flex items-center gap-1.5 text-sm font-semibold hover:underline"
              style={{ color: "var(--dr-forest)" }}
            >
              <span>{sub.title}</span>
              <span aria-hidden="true">→</span>
            </Link>

            <ul className="space-y-1">
              {sub.items.map((rawItem) => {
                const { cleanLabel } = stripOsceBadge(rawItem);
                const target = norm(cleanLabel);
                const matched = lessons.find((ls) => {
                  const t = norm(ls.title);
                  return t.includes(target) || target.includes(t);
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
  );
}
