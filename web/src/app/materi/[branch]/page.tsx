import Link from "next/link";
import { notFound } from "next/navigation";
import tree from "@/generated/folder-tree.json";
import { hasActivePrePostest } from "@/lib/prepostest/catalog";

export const dynamic = "force-dynamic";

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
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <nav className="text-sm opacity-75">
        <Link href="/materi" className="hover:underline">
          Materi
        </Link>
        <span> / </span>
        <span>{found.name}</span>
      </nav>
      <h1 className="text-2xl font-semibold">{found.name}</h1>

      {activeLessons.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center text-sm"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-muted)",
          }}
        >
          Materi pada cabang ini sedang dilengkapi soal Pre-postest.{" "}
          <Link
            href="/materi"
            className="font-semibold underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Kembali ke katalog
          </Link>
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {activeLessons.map((f) => (
            <Link
              key={f.path}
              href={`${found.route}/${encodeURIComponent(f.slug)}`}
              className="rounded-xl border p-5 transition hover:border-black/40"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
              }}
            >
              <div className="text-xs uppercase opacity-60">Pretest · Materi · Posttest</div>
              <div className="mt-1 text-base font-medium">{f.name}</div>
            </Link>
          ))}
        </section>
      )}
    </main>
  );
}
