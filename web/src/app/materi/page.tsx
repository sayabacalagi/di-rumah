import tree from "@/generated/folder-tree.json";
import {
  MirrorCatalogTabs,
  type MirrorBranchCard,
  type PillarRoot,
} from "@/components/materi/MirrorCatalogTabs";

export const dynamic = "force-dynamic";

type RawFile = { kind: "md" | "quiz" };
type RawDir = { files?: RawFile[]; dirs?: RawDir[] };
type RawBranch = {
  root: PillarRoot;
  name: string;
  slug: string;
  route: string;
  files?: RawFile[];
  dirs?: RawDir[];
};

function countFiles(files: RawFile[] = [], dirs: RawDir[] = []): { md: number; quiz: number } {
  let md = 0;
  let quiz = 0;
  for (const f of files) {
    if (f.kind === "quiz") quiz += 1;
    else md += 1;
  }
  for (const d of dirs) {
    const sub = countFiles(d.files ?? [], d.dirs ?? []);
    md += sub.md;
    quiz += sub.quiz;
  }
  return { md, quiz };
}

export default function MateriIndexPage() {
  const rawBranches = ((tree as { branches?: RawBranch[] }).branches ?? []);
  const branches: MirrorBranchCard[] = rawBranches.map((b) => {
    const c = countFiles(b.files ?? [], b.dirs ?? []);
    return {
      root: b.root,
      name: b.name,
      slug: b.slug,
      route: b.route,
      mdCount: c.md,
      quizCount: c.quiz,
    };
  });

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <header className="space-y-1">
        <h1 className="text-2xl font-semibold">Materi</h1>
        <p className="text-sm opacity-75">Mirror 1:1 dari direktori lokal.</p>
      </header>
      <MirrorCatalogTabs branches={branches} />
    </main>
  );
}
