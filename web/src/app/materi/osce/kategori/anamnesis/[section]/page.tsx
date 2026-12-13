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
        <Link href="/materi/osce" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          OSCE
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
        <span>
          {sec.code}. {sec.title}
        </span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <p className="dr-eyebrow">Bagian {sec.code} · Anamnesis</p>
        <h1 className="font-editorial text-3xl sm:text-4xl">
          {sec.code}. {sec.title}
        </h1>
        <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
          Pilih pil sub-bagian di bawah untuk membuka halaman berikutnya.
        </p>
      </header>

      <div className="flex flex-wrap gap-3">
        {sec.subnodes.map((sub) => (
          <Link
            key={sub.id}
            href={`/materi/osce/kategori/anamnesis/${sec.id}/${sub.id}`}
            className="inline-flex items-center gap-2.5 rounded-full border border-black/15 bg-white/75 px-4 py-2.5 text-sm font-medium transition hover:border-[var(--dr-forest)]"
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
