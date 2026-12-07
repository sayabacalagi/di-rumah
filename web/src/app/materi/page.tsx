import Link from "next/link";
import { getAllOrganSystems } from "@/lib/content/obsidian";

export default function MateriCatalogPage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  return (
    <div className="space-y-6">
      <header>
        <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--dr-terracotta)" }}>
          KATALOG MATERI
        </p>
        <h1 className="font-editorial mt-1 text-3xl">Jelajahi ilmu kedokteran.</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
          {systems.length} sistem organ • {totalLessons} submateri aktif dari catatan Obsidian.
        </p>
      </header>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {systems.map((sys, idx) => (
          <Link
            key={sys.slug}
            href={`/materi/${sys.slug}`}
            className="group rounded-2xl border p-5 transition-colors hover:border-emerald-700/50"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold" style={{ color: "var(--dr-terracotta)" }}>
                {String(idx + 1).padStart(2, "0")}
              </span>
              <span
                className="rounded-full px-2.5 py-0.5 text-xs font-semibold"
                style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
              >
                {sys.lessons.length} Submateri
              </span>
            </div>
            <h2 className="font-editorial mt-3 text-xl">{sys.name}</h2>
            <p className="mt-1 text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
              Buka modul →
            </p>
          </Link>
        ))}
      </div>
    </div>
  );
}
