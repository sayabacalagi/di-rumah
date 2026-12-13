import Link from "next/link";
import { notFound } from "next/navigation";
import {
  getSectionsForCategory,
  OSCE_CATEGORY_PAGES,
  type OsceCategoryKey,
} from "@/lib/content/osce-hierarchy";

export const dynamic = "force-dynamic";

export default async function OsceShortSectionPage({
  params,
}: {
  params: Promise<{ category: string; section: string }>;
}) {
  const { category, section } = await params;
  const meta = OSCE_CATEGORY_PAGES[category as OsceCategoryKey];
  if (!meta) notFound();

  const sections = getSectionsForCategory(meta.key);
  const sec = sections.find((s) => s.id.toLowerCase() === section.toLowerCase());
  if (!sec) notFound();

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
        <span>{sec.title}</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">{meta.title}</p>
        <h1 className="font-editorial text-3xl sm:text-4xl">{sec.title}</h1>
      </header>

      <div className="flex flex-wrap gap-3">
        {sec.subnodes.map((sub) => (
          <Link
            key={sub.id}
            href={`/materi/osce/${meta.key}/${sec.id}/${sub.id}`}
            className="inline-flex items-center gap-2.5 rounded-full border border-black/15 bg-white/75 px-4 py-2.5 text-sm font-medium transition hover:border-[var(--dr-forest)]"
          >
            <span>{sub.title}</span>
            <span className="dr-tabular text-xs text-black/50">{sub.items.length} item</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
