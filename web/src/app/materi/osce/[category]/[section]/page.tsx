import Link from "next/link";
import { notFound } from "next/navigation";
import { Stethoscope } from "lucide-react";
import { UniformMateriCard } from "@/components/materi/UniformMateriCard";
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
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {sec.subnodes.map((sub) => (
          <UniformMateriCard
            key={sub.id}
            href={`/materi/osce/${meta.key}/${sec.id}/${sub.id}`}
            title={sub.title}
            icon={Stethoscope}
            meta={`${sub.items.length} item`}
          />
        ))}
      </div>
    </div>
  );
}
