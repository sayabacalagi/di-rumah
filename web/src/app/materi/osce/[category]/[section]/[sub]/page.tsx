import Link from "next/link";
import { notFound } from "next/navigation";
import {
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

export default async function OsceShortSubPage({
  params,
}: {
  params: Promise<{ category: string; section: string; sub: string }>;
}) {
  const { category, section, sub } = await params;
  const meta = OSCE_CATEGORY_PAGES[category as OsceCategoryKey];
  if (!meta) notFound();

  const sections = getSectionsForCategory(meta.key);
  const sec = sections.find((s) => s.id.toLowerCase() === section.toLowerCase());
  const subNode = sec?.subnodes.find((n) => n.id.toLowerCase() === sub.toLowerCase());
  if (!sec || !subNode) notFound();

  const osceSys = getOrganSystem("osce");
  const lessons = osceSys?.lessons ?? [];

  return (
    <div className="dr-reveal space-y-8">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/materi/osce/${meta.key}`}
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          {meta.title}
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/materi/osce/${meta.key}/${sec.id}`}
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          {sec.title}
        </Link>
        <span aria-hidden="true">/</span>
        <span>{subNode.title}</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">
          {meta.title} · {sec.title}
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl">{subNode.title}</h1>
      </header>

      <div className="flex flex-wrap gap-2.5">
        {subNode.items.map((rawItem) => {
          const { cleanLabel, badge } = stripOsceBadge(rawItem);
          const normTarget = normalizeMatchText(cleanLabel);
          const matched = lessons.find((ls) => {
            const normTitle = normalizeMatchText(ls.title);
            return normTitle.includes(normTarget) || normTarget.includes(normTitle);
          });

          const href = matched ? `/materi/osce/${matched.slug}` : `/materi/osce/${meta.key}`;

          return (
            <Link
              key={rawItem}
              href={href}
              className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/75 px-4 py-2 text-sm font-medium transition hover:border-[var(--dr-forest)]"
            >
              <span>{cleanLabel}</span>
              {badge ? (
                <span className="rounded-full bg-black/[0.06] px-2 py-0.5 text-[11px] text-black/65">
                  {badge}
                </span>
              ) : null}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
