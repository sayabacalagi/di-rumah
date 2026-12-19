import fs from "node:fs";
import path from "node:path";

const repoRoot = path.resolve(process.cwd(), "..");
const roots = ["FARMAKOLOGI", "MATERI", "OSCE", "PENELITIAN"];

const toSlug = (v) =>
  v
    .toLowerCase()
    .replace(/\.md$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function scanDir(dir, depth = 0, maxDepth = 4) {
  if (!fs.existsSync(dir) || depth > maxDepth) return { dirs: [], files: [] };
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  const dirs = [];
  const files = [];

  for (const e of entries) {
    if (e.name.startsWith(".")) continue;
    const full = path.join(dir, e.name);
    const rel = path.relative(repoRoot, full);
    if (e.isDirectory()) {
      dirs.push({
        name: e.name,
        slug: toSlug(e.name),
        path: rel,
        ...scanDir(full, depth + 1, maxDepth),
      });
    } else if (e.isFile() && e.name.toLowerCase().endsWith(".md")) {
      const cleanName = e.name.replace(/\.md$/i, "");
      const isQuiz = /pre-?postest|pretest|postest/i.test(rel);
      files.push({
        name: cleanName,
        slug: toSlug(cleanName),
        path: rel,
        kind: isQuiz ? "quiz" : "md",
      });
    }
  }

  dirs.sort((a, b) => a.name.localeCompare(b.name, "id"));
  files.sort((a, b) => a.name.localeCompare(b.name, "id"));
  return { dirs, files };
}

const branches = [];
for (const root of roots) {
  const rootPath = path.join(repoRoot, root);
  if (!fs.existsSync(rootPath)) continue;
  const top = scanDir(rootPath, 0, 4);

  for (const d of top.dirs) {
    const branchSlug =
      root === "PENELITIAN" && d.slug === "evidence-based-medicine"
        ? "ebcr"
        : d.slug;

    branches.push({
      root,
      name: d.name,
      slug: branchSlug,
      route: `/materi/${branchSlug}`,
      path: d.path,
      dirs: d.dirs,
      files: d.files,
    });
  }
}

const outFile = path.join(process.cwd(), "src/generated/folder-tree.json");
fs.mkdirSync(path.dirname(outFile), { recursive: true });
fs.writeFileSync(outFile, JSON.stringify({ generatedAt: new Date().toISOString(), branches }, null, 2) + "\n", "utf8");
console.log(`WROTE ${outFile} (${branches.length} branches)`);
