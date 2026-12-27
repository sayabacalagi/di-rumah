import tree from "@/generated/folder-tree.json";

export interface ResolvedCatalogLesson {
  fullSlug: string;
  href: string;
  title: string;
  systemName: string;
}

type FileNode = {
  name: string;
  slug: string;
  path: string;
  kind: "md" | "quiz";
};

type DirNode = {
  name: string;
  slug: string;
  path: string;
  files?: FileNode[];
  dirs?: DirNode[];
};

type BranchNode = {
  root: string;
  name: string;
  slug: string;
  route: string;
  files?: FileNode[];
  dirs?: DirNode[];
};

function collectMdFiles(
  dirs: DirNode[] = [],
  parentGroup = ""
): Array<FileNode & { group: string }> {
  const out: Array<FileNode & { group: string }> = [];
  for (const d of dirs) {
    const groupLabel = parentGroup ? `${parentGroup} / ${d.name}` : d.name;
    for (const f of d.files ?? []) {
      if (f.kind === "md") out.push({ ...f, group: groupLabel });
    }
    if (d.dirs) out.push(...collectMdFiles(d.dirs, groupLabel));
  }
  return out;
}

const byFullSlug = new Map<string, ResolvedCatalogLesson>();
const byLessonSlug = new Map<string, ResolvedCatalogLesson[]>();

const branches = (tree as { branches?: BranchNode[] }).branches ?? [];
for (const b of branches) {
  const files: Array<FileNode & { group: string }> = [
    ...(b.files ?? [])
      .filter((f) => f.kind === "md")
      .map((f) => ({ ...f, group: b.name })),
    ...collectMdFiles(b.dirs ?? []),
  ];

  for (const f of files) {
    const fullSlug = `${b.slug}/${f.slug}`;
    const resolved: ResolvedCatalogLesson = {
      fullSlug,
      href: `/materi/${b.slug}/${f.slug}`,
      title: f.name.replace(/\.md$/i, ""),
      systemName: f.group || b.name,
    };
    byFullSlug.set(fullSlug, resolved);
    const list = byLessonSlug.get(f.slug) ?? [];
    list.push(resolved);
    byLessonSlug.set(f.slug, list);
  }
}

export function resolveCatalogLesson(moduleSlug: string): ResolvedCatalogLesson | null {
  const clean = String(moduleSlug || "").trim().replace(/^\/+|\/+$/g, "");
  if (!clean) return null;

  const exact = byFullSlug.get(clean);
  if (exact) return exact;

  const parts = clean.split("/").filter(Boolean);
  const lessonSlug = parts[parts.length - 1];
  if (!lessonSlug) return null;

  const candidates = byLessonSlug.get(lessonSlug);
  if (candidates && candidates.length === 1) {
    return candidates[0];
  }

  return null;
}
