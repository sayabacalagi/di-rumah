import Link from "next/link";
import { notFound } from "next/navigation";
import { getOrganSystem } from "@/lib/content/obsidian";

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ system: string }>;
}) {
  const { system } = await params;
  const sys = getOrganSystem(system);
  if (!sys) notFound();

  return (
    <div className="space-y-6">
      <nav className="text-xs" style={{ color: "var(--dr-muted)" }}>
        <Link href="/materi" className="font-semibold hover:underline" style={{ color: "var(--dr-forest)" }}>
          Katalog Materi
        </Link>{" "}
        / <span>{sys.name}</span>
      </nav>

      <header>
        <h1 className="font-editorial text-3xl">Sistem {sys.name}</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
          Pilih submateri untuk memulai Pretest, membaca ringkasan + Broty, lalu mengunci skor Posttest.
        </p>
      </header>

      <div className="space-y-3">
        {sys.lessons.map((ls) => (
          <Link
            key={ls.slug}
            href={`/materi/${sys.slug}/${ls.slug}`}
            className="flex items-center justify-between gap-4 rounded-2xl border p-4 transition-colors hover:border-emerald-700/50"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div>
              <h2 className="text-sm font-bold">{ls.title}</h2>
              <p className="mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                {ls.group} • {ls.questionCount > 0 ? `${ls.questionCount} Soal Pre/Posttest` : "Materi Bacaan"}
              </p>
            </div>
            <span className="shrink-0 text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
              Buka →
            </span>
          </Link>
        ))}
      </div>

      {sys.landingHtml && (
        <details
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <summary className="cursor-pointer text-sm font-bold">
            Peta Kompetensi SKDI &amp; Catatan Pengantar {sys.name}
          </summary>
          <div className="mt-4" dangerouslySetInnerHTML={{ __html: sys.landingHtml }} />
        </details>
      )}
    </div>
  );
}
