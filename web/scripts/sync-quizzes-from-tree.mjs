import fs from "node:fs";
import path from "node:path";

const treePath = path.join(process.cwd(), "src/generated/folder-tree.json");
const tree = JSON.parse(fs.readFileSync(treePath, "utf8"));

const toSlug = (v) =>
  String(v || "")
    .toLowerCase()
    .replace(/\.md$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

function isQuizDir(name) {
  return /^pre-?postest$/i.test(String(name || "").trim());
}

function collectMarkdownFiles(dirNode, acc = []) {
  if (!dirNode) return acc;
  for (const f of dirNode.files || []) {
    acc.push(f);
  }
  for (const d of dirNode.dirs || []) {
    collectMarkdownFiles(d, acc);
  }
  return acc;
}

const quizzes = [];

function scanSubtree(node, ctx, insideQuizFolder) {
  if (!node) return;

  for (const d of node.dirs || []) {
    const enteringQuiz = insideQuizFolder || isQuizDir(d.name);
    if (enteringQuiz && !insideQuizFolder) {
      const quizFiles = collectMarkdownFiles(d, []);
      for (const f of quizFiles) {
        const cleanName = String(f.name || "").replace(/\.md$/i, "");
        const slug = f.slug || toSlug(cleanName);
        quizzes.push({
          id: `${ctx.root}/${f.path}`,
          tab: ctx.root,
          branch: ctx.branchName,
          branchSlug: ctx.branchSlug,
          submateri: ctx.submateri,
          quizFolder: d.path,
          title: cleanName,
          slug,
          path: f.path,
          route: `/materi/${ctx.branchSlug}/quiz/${encodeURIComponent(slug)}`,
        });
      }
    }
    scanSubtree(
      d,
      {
        ...ctx,
        submateri: isQuizDir(d.name) ? ctx.submateri : d.name,
      },
      enteringQuiz
    );
  }
}

for (const b of tree.branches || []) {
  scanSubtree(
    b,
    {
      root: b.root,
      branchName: b.name,
      branchSlug: b.slug,
      submateri: b.name,
    },
    false
  );
}

quizzes.sort((a, b) => a.path.localeCompare(b.path, "id"));
tree.quizzes = quizzes;
fs.writeFileSync(treePath, JSON.stringify(tree, null, 2) + "\n", "utf8");
console.log(`SYNCED ${quizzes.length} QUIZZES FROM Pre-postest FOLDERS`);
