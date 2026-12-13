import Link from "next/link";
import { notFound } from "next/navigation";
import { Pill } from "lucide-react";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

export default function FarmakologiTopikPage() {
  const fkSys = getOrganSystem("farmakologi");
  if (!fkSys) notFound();

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>Farmakologi</span>
      </nav>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {fkSys.lessons.map((ls) => (
          <Link
            key={ls.slug}
            href={`/materi/farmakologi/${ls.slug}`}
            className="group flex flex-col justify-between rounded-xl border p-5 transition hover:border-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex items-start gap-3.5">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
                aria-hidden="true"
              >
                <Pill className="h-5 w-5" strokeWidth={1.6} />
              </span>
              <h2 className="font-editorial pt-1 text-lg leading-snug group-hover:underline">
                {ls.title}
              </h2>
            </div>

            <div
              className="mt-5 flex items-center justify-between border-t pt-3 text-xs font-medium"
              style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
            >
              <span className="transition-colors group-hover:text-[var(--dr-forest)]">
                Buka referensi
              </span>
              <span
                aria-hidden="true"
                className="transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--dr-forest)]"
              >
                →
              </span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
