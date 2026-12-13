import Link from "next/link";
import { notFound } from "next/navigation";
import { FARMAKOLOGI_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default async function FarmakologiGolonganSubPage({
  params,
}: {
  params: Promise<{ section: string; sub: string }>;
}) {
  const { section, sub } = await params;
  const sec = FARMAKOLOGI_SECTIONS.find((s) => s.id === section);
  const subNode = sec?.subnodes.find((n) => n.id === sub);
  if (!sec || !subNode) notFound();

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
        <Link
          href="/materi/farmakologi/golongan"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Golongan
        </Link>
        <span aria-hidden="true">/</span>
        <span>{subNode.title}</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">{sec.title}</p>
        <h1 className="font-editorial text-3xl sm:text-4xl">{subNode.title}</h1>
      </header>

      <div className="flex flex-wrap gap-2.5">
        {subNode.items.map((rawItem) => {
          const { cleanLabel } = stripOsceBadge(rawItem);
          const target = norm(cleanLabel);
          const matched = lessons.find((ls) => {
            const t = norm(ls.title);
            return t.includes(target) || target.includes(t);
          });
          const href = matched ? `/materi/farmakologi/${matched.slug}` : "/materi/farmakologi/golongan";

          return (
            <Link
              key={rawItem}
              href={href}
              className="inline-flex items-center gap-2 rounded-full border border-black/15 bg-white/75 px-4 py-2 text-sm font-medium transition hover:border-[var(--dr-forest)]"
            >
              <span>{cleanLabel}</span>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
