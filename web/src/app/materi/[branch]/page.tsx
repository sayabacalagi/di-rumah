import Link from "next/link";
import { notFound } from "next/navigation";
import tree from "@/generated/folder-tree.json";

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

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <nav className="text-sm opacity-75">
        <Link href="/materi" className="hover:underline">Materi</Link>
        <span> / </span>
        <span>{found.name}</span>
      </nav>
      <h1 className="text-2xl font-semibold">{found.name}</h1>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {allFiles.map((f) => (
          <Link
            key={f.path}
            href={`${found.route}/${encodeURIComponent(f.slug)}`}
            className="rounded-xl border p-5 transition hover:border-black/40"
          >
            <div className="text-xs uppercase opacity-60">
              {f.kind === "quiz" ? "Pre / Postest" : "MD"}
            </div>
            <div className="mt-1 text-base font-medium">{f.name}</div>
          </Link>
        ))}
      </section>
    </main>
  );
}
