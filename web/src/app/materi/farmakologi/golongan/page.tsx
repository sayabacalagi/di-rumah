import Link from "next/link";
import { FARMAKOLOGI_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default function FarmakologiGolonganPage() {
  const fkSys = getOrganSystem("farmakologi");
  const lessons = fkSys?.lessons ?? [];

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
        <span>Golongan</span>
      </nav>

      <header className="space-y-2 border-b border-black/10 pb-6">
        <h1 className="font-editorial text-3xl sm:text-4xl">Golongan</h1>
        <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
          Medications / Symptomp(s)
        </p>
      </header>

      <section aria-label="Kartu Golongan Farmakologi" className="grid gap-5 md:grid-cols-2">
        {FARMAKOLOGI_SECTIONS.map((sec) => {
          const totalItems = sec.subnodes.reduce((acc, s) => acc + s.items.length, 0);
          return (
            <article
              key={sec.id}
              className="dr-card flex flex-col justify-between gap-4 rounded-2xl border border-black/10 bg-white/75 p-5"
            >
              <div className="space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-black/10 pb-3">
                  <h2 className="font-editorial text-lg leading-snug">{sec.title}</h2>
                  <span className="dr-tabular shrink-0 text-xs text-black/50">
                    {totalItems} item
                  </span>
                </div>

                <div className="space-y-3">
                  {sec.subnodes.map((sub) => (
                    <div key={sub.id} className="space-y-1.5">
                      <Link
                        href={`/materi/farmakologi/golongan/${sec.id}/${sub.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        <span>{sub.title}</span>
                        <span aria-hidden="true">→</span>
                      </Link>

                      <ul className="space-y-1 pl-1">
                        {sub.items.map((rawItem) => {
                          const { cleanLabel } = stripOsceBadge(rawItem);
                          const target = norm(cleanLabel);
                          const matched = lessons.find((ls) => {
                            const t = norm(ls.title);
                            return t.includes(target) || target.includes(t);
                          });
                          const href = matched
                            ? `/materi/farmakologi/${matched.slug}`
                            : `/materi/farmakologi/golongan/${sec.id}/${sub.id}`;

                          return (
                            <li key={rawItem}>
                              <Link
                                href={href}
                                className="block rounded-lg px-2 py-1 text-sm hover:bg-black/[0.03] hover:underline"
                              >
                                {cleanLabel}
                              </Link>
                            </li>
                          );
                        })}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </article>
          );
        })}
      </section>
    </div>
  );
}
