import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

export default function FarmakologiTopikPage() {
  const fkSys = getOrganSystem("farmakologi");
  if (!fkSys) notFound();

  return (
    <div className="dr-reveal space-y-8">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <Link
          href="/materi/farmakologi"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Farmakologi
        </Link>
        <span aria-hidden="true">/</span>
        <span>Topik</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <h1 className="font-editorial text-3xl sm:text-4xl">Topik</h1>
        <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
          {fkSys.lessons.length} materi Farmakologi
        </p>
      </header>

      <div className="grid gap-3 sm:grid-cols-2">
        {fkSys.lessons.map((ls) => (
          <Link
            key={ls.slug}
            href={`/materi/farmakologi/${ls.slug}`}
            className="dr-card flex items-center justify-between gap-3 rounded-xl border border-black/10 bg-white/75 px-4 py-3 text-sm font-medium transition hover:border-[var(--dr-forest)]"
          >
            <span className="truncate">{ls.title}</span>
            <span className="shrink-0 text-xs" style={{ color: "var(--dr-forest)" }}>
              →
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}
