import Link from "next/link";
import { notFound } from "next/navigation";
import { ANAMNESIS_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function normalizeMatchText(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default async function AnamnesisSubPage({
  params,
}: {
  params: Promise<{ section: string; sub: string }>;
}) {
  const { section, sub } = await params;
  const sec = ANAMNESIS_SECTIONS.find((s) => s.id.toLowerCase() === section.toLowerCase());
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
          href="/materi/osce/kategori/anamnesis"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Anamnesis
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href={`/materi/osce/kategori/anamnesis/${sec.id}`}
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          {sec.code}. {sec.title}
        </Link>
        <span aria-hidden="true">/</span>
        <span>
          {subNode.code}. {subNode.title}
        </span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">
          {sec.code} → {subNode.code} · Anamnesis
        </p>
        <h1 className="font-editorial text-3xl sm:text-4xl">
          {subNode.code}. {subNode.title}
        </h1>
      </header>

      <div className="flex flex-wrap gap-2.5">
        {subNode.items.map((rawItem) => {
          const { cleanLabel, badge } = stripOsceBadge(rawItem);
          const normTarget = normalizeMatchText(cleanLabel);
          const matched = lessons.find((ls) => {
            const normTitle = normalizeMatchText(ls.title);
            return normTitle.includes(normTarget) || normTarget.includes(normTitle);
          });

          const href = matched ? `/materi/osce/${matched.slug}` : "/materi/osce/kategori/anamnesis";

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
