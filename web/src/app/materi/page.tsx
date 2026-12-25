import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";
import tree from "@/generated/folder-tree.json";
import { hasActivePrePostest } from "@/lib/prepostest/catalog";
import {
  MirrorCatalogTabs,
  type MirrorBranchCard,
  type PillarRoot,
} from "@/components/materi/MirrorCatalogTabs";


type RawFile = { name: string; slug: string; path: string; kind: "md" | "quiz" };
type RawDir = { files?: RawFile[]; dirs?: RawDir[] };
type RawBranch = {
  root: PillarRoot;
  name: string;
  slug: string;
  route: string;
  files?: RawFile[];
  dirs?: RawDir[];
};

function collectMdFiles(files: RawFile[] = [], dirs: RawDir[] = []): RawFile[] {
  const out = files.filter((f) => f.kind === "md");
  for (const d of dirs) {
    out.push(...collectMdFiles(d.files ?? [], d.dirs ?? []));
  }
  return out;
}

export const dynamic = "force-dynamic";

export default async function MateriIndexPage() {
  await requireCompleteProfile();
  const rawBranches = (tree as { branches?: RawBranch[] }).branches ?? [];
  const branches: MirrorBranchCard[] = [];

  for (const b of rawBranches) {
    const activeMd = collectMdFiles(b.files ?? [], b.dirs ?? []).filter((f) =>
      hasActivePrePostest(b.slug, f.slug, f.name)
    );
    if (activeMd.length === 0) continue;
    branches.push({
      root: b.root,
      name: b.name,
      slug: b.slug,
      route: b.route,
      mdCount: activeMd.length,
      quizCount: activeMd.length,
    });
  }

  return (
    <main className="mx-auto max-w-6xl space-y-6 px-6 py-10">
      <MirrorCatalogTabs branches={branches} />
    </main>
  );
}
