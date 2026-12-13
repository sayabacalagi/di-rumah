import Link from "next/link";
import { notFound } from "next/navigation";
import { ANAMNESIS_SECTIONS } from "@/lib/content/osce-hierarchy";

export const dynamic = "force-dynamic";

export default async function AnamnesisSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const sec = ANAMNESIS_SECTIONS.find((s) => s.id.toLowerCase() === section.toLowerCase());
  if (!sec) notFound();

  return (
    <div className="dr-reveal space-y-8">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>OSCE</span>
        <span aria-hidden="true">/</span>
        <Link
          href="/materi/osce/kategori/anamnesis"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Anamnesis
        </Link>
        <span aria-hidden="true">/</span>
        <span>
          {sec.code}. {sec.title}
        </span>
      </nav>
      <div className="flex flex-wrap gap-3">
        {sec.subnodes.map((sub) => (
          <Link
            key={sub.id}
            href={`/materi/osce/kategori/anamnesis/${sec.id}/${sub.id}`}
            className="inline-flex items-center gap-2.5 rounded-full border  px-4 py-2.5 text-sm font-medium transition hover:border-[var(--dr-forest)]"
          >
            <span
              className="inline-flex h-6 min-w-6 items-center justify-center rounded-full px-1.5 text-xs font-bold"
              style={{ backgroundColor: "rgba(31, 92, 77, 0.12)", color: "var(--dr-forest)" }}
            >
              {sub.code}
            </span>
            <span>
              {sub.code}. {sub.title}
            </span>
            <span className="dr-tabular text-xs text-black/50">{sub.items.length} item</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
