import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, ChevronRight } from "lucide-react";
import tree from "@/generated/folder-tree.json";
import { hasActivePrePostest } from "@/lib/prepostest/catalog";


type FileItem = { name: string; slug: string; path: string; kind: "md" | "quiz" };
type DirNode = { name: string; slug: string; files?: FileItem[]; dirs?: DirNode[] };
type BranchNode = {
  root: string;
  name: string;
  slug: string;
  route: string;
  files: FileItem[];
  dirs: DirNode[];
};

function collectFiles(dirs: DirNode[] = []): FileItem[] {
  const out: FileItem[] = [];
  for (const d of dirs) {
    if (Array.isArray(d.files)) out.push(...d.files);
    if (Array.isArray(d.dirs)) out.push(...collectFiles(d.dirs));
  }
  return out;
}

export function generateStaticParams() {
  const branches = (tree.branches as BranchNode[]) ?? [];
  return branches.map((b) => ({ branch: b.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string }>;
}): Promise<Metadata> {
  const { branch } = await params;
  const branches = (tree.branches as BranchNode[]) ?? [];
  const found = branches.find((b) => b.slug === branch);
  if (!found) {
    return { title: "Materi tidak ditemukan", robots: { index: false, follow: false } };
  }
  return {
    title: `Materi ${found.name}`,
    description: `Kumpulan catatan belajar, pretest, dan posttest kedokteran untuk cabang ${found.name} di di-rumah.`,
    alternates: { canonical: `/materi/${found.slug}` },
  };
}

export default async function MateriBranchPage({
  params,
}: {
  params: Promise<{ branch: string }>;
}) {
  const { branch } = await params;
  const branches = (tree.branches as BranchNode[]) ?? [];
  const found = branches.find((b) => b.slug === branch);
  if (!found) notFound();

  const allFiles = [...(found.files ?? []), ...collectFiles(found.dirs ?? [])];
  const activeLessons = allFiles.filter(
    (f) => f.kind === "md" && hasActivePrePostest(found.slug, f.slug, f.name)
  );

  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10 sm:py-12">
      <header
        className="space-y-4 pb-6"
        style={{ borderBottom: "1px solid var(--dr-border)" }}
      >
        <nav
          aria-label="Breadcrumb"
          className="inline-flex items-center gap-1.5 text-xs font-medium"
          style={{ color: "var(--dr-muted)" }}
        >
          <Link
            href="/materi"
            className="transition-colors hover:text-[var(--dr-forest)] hover:underline"
          >
            Materi
          </Link>
          <ChevronRight className="h-3.5 w-3.5 opacity-50" aria-hidden="true" />
          <span style={{ color: "var(--dr-ink)" }}>{found.name}</span>
        </nav>

        <div className="flex flex-wrap items-end justify-between gap-4">
          <h1
            className="font-editorial text-3xl tracking-tight sm:text-4xl"
            style={{ color: "var(--dr-ink)" }}
          >
            {found.name}
          </h1>
          <Link
            href="/materi"
            className="inline-flex items-center gap-1.5 text-xs font-medium transition-colors hover:text-[var(--dr-forest)]"
            style={{ color: "var(--dr-muted)" }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Katalog</span>
          </Link>
        </div>
      </header>

      {activeLessons.length === 0 ? (
        <div
          className="px-6 py-14 text-center text-sm"
          style={{
            borderRadius: "var(--dr-radius-card)",
            border: "1px dashed var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-muted)",
          }}
        >
          <p>Materi pada bagian ini sedang disiapkan.</p>
          <Link
            href="/materi"
            className="mt-4 inline-flex items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors hover:border-[var(--dr-forest)] hover:text-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-border)",
              color: "var(--dr-ink)",
            }}
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Kembali ke katalog</span>
          </Link>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeLessons.map((f, idx) => (
            <Link
              key={f.path}
              href={`${found.route}/${encodeURIComponent(f.slug)}`}
              className="group relative flex min-h-[124px] flex-col justify-between overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--dr-forest)] hover:shadow-[0_14px_32px_-18px_rgba(37,76,67,0.28)]"
              style={{
                borderRadius: "var(--dr-radius-card)",
                border: "1px solid var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="dr-tabular text-[11px] font-medium tracking-[0.14em]"
                  style={{ color: "var(--dr-muted)", opacity: 0.7 }}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 group-hover:border-[var(--dr-forest)] group-hover:bg-[var(--dr-forest)] group-hover:text-[var(--dr-on-primary)]"
                  style={{
                    borderColor: "var(--dr-border)",
                    color: "var(--dr-muted)",
                  }}
                  aria-hidden="true"
                >
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>

              <h2
                className="font-editorial mt-5 text-xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)]"
                style={{ color: "var(--dr-ink)" }}
              >
                {f.name}
              </h2>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
