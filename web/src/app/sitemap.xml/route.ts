import tree from "@/generated/folder-tree.json";
import { hasActivePrePostest } from "@/lib/prepostest/catalog";

export const dynamic = "force-dynamic";

const BASE_URL = "https://di-rumah.com";

type FileItem = { name: string; slug: string; path: string; kind: "md" | "quiz" };
type DirNode = { name: string; slug: string; files?: FileItem[]; dirs?: DirNode[] };
type BranchNode = {
  root: string;
  name: string;
  slug: string;
  route: string;
  files?: FileItem[];
  dirs?: DirNode[];
};

function collectMdFiles(dirs: DirNode[] = []): FileItem[] {
  const out: FileItem[] = [];
  for (const d of dirs) {
    if (Array.isArray(d.files)) {
      out.push(...d.files.filter((f) => f.kind === "md"));
    }
    if (Array.isArray(d.dirs)) {
      out.push(...collectMdFiles(d.dirs));
    }
  }
  return out;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export async function GET() {
  const lastmod = new Date().toISOString();
  const seen = new Set<string>();
  const urls: Array<{ loc: string; changefreq: string; priority: string }> = [];

  const pushUrl = (loc: string, changefreq: string, priority: string) => {
    if (seen.has(loc)) return;
    seen.add(loc);
    urls.push({ loc, changefreq, priority });
  };

  pushUrl(BASE_URL, "daily", "1.0");
  pushUrl(`${BASE_URL}/materi`, "weekly", "0.9");
  pushUrl(`${BASE_URL}/neverending`, "weekly", "0.8");
  pushUrl(`${BASE_URL}/feed`, "daily", "0.8");
  pushUrl(`${BASE_URL}/communities`, "weekly", "0.7");
  pushUrl(`${BASE_URL}/ranking`, "daily", "0.6");

  const branches = ((tree as { branches?: BranchNode[] }).branches ?? []);
  for (const branch of branches) {
    pushUrl(`${BASE_URL}/materi/${encodeURIComponent(branch.slug)}`, "weekly", "0.85");

    const mdFiles = [
      ...(branch.files ?? []).filter((f) => f.kind === "md"),
      ...collectMdFiles(branch.dirs ?? []),
    ];

    for (const file of mdFiles) {
      if (!hasActivePrePostest(branch.slug, file.slug, file.name)) continue;
      pushUrl(
        `${BASE_URL}/materi/${encodeURIComponent(branch.slug)}/${encodeURIComponent(file.slug)}`,
        "monthly",
        "0.75"
      );
    }
  }

  const body = urls
    .map(
      (u) =>
        `  <url>\n    <loc>${escapeXml(u.loc)}</loc>\n    <lastmod>${lastmod}</lastmod>\n    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    )
    .join("\n");

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>`;

  return new Response(xml, {
    status: 200,
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600, s-maxage=3600",
    },
  });
}
