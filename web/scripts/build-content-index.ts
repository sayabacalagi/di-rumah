import fs from "node:fs";
import path from "node:path";
import { buildSerializedSystems } from "./obsidian-builder";

const genDir = path.join(process.cwd(), "src", "generated");
const staticContentDir = path.join(process.cwd(), "public", "_content");
const systemsOutDir = path.join(staticContentDir, "systems");
const lessonsOutDir = path.join(staticContentDir, "lessons");

fs.rmSync(staticContentDir, { recursive: true, force: true });
fs.mkdirSync(genDir, { recursive: true });
fs.mkdirSync(systemsOutDir, { recursive: true });
fs.mkdirSync(lessonsOutDir, { recursive: true });

const data = buildSerializedSystems();

const catalog = [];
const quizKeys: Record<string, Array<[number, string] | [number, string, string]>> = {};

let totalLessons = 0;
let totalQuizPacks = 0;

for (const sys of data) {
  fs.writeFileSync(
    path.join(systemsOutDir, `${sys.slug}.json`),
    JSON.stringify({ landingHtml: sys.landingHtml ?? null })
  );

  const sysLessonDir = path.join(lessonsOutDir, sys.slug);
  fs.mkdirSync(sysLessonDir, { recursive: true });

  const slimLessons = [];
  for (const lesson of sys.lessons) {
    totalLessons += 1;
    const serverQuiz = sys.quizzes[lesson.slug] ?? [];
    const publicQuiz = serverQuiz.map(({ num, question, options }) => ({
      num,
      question,
      options,
    }));

    fs.writeFileSync(
      path.join(sysLessonDir, `${lesson.slug}.json`),
      JSON.stringify({ html: lesson.html, publicQuiz })
    );

    if (serverQuiz.length > 0) {
      totalQuizPacks += 1;
      quizKeys[`${sys.slug}/${lesson.slug}`] = serverQuiz.map((q) =>
        q.explanation ? [q.num, q.answer, q.explanation] : [q.num, q.answer]
      );
    }

    slimLessons.push({
      ...lesson,
      html: "",
    });
  }

  catalog.push({
    slug: sys.slug,
    name: sys.name,
    lessons: slimLessons,
    landingHtml: null,
  });
}

// Hapus file raksasa lama agar tidak ikut terbundel ke Worker
const legacyPath = path.join(genDir, "content-index.json");
if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);

fs.writeFileSync(path.join(genDir, "catalog-index.json"), JSON.stringify(catalog));
fs.writeFileSync(path.join(genDir, "quiz-keys.json"), JSON.stringify(quizKeys));
fs.writeFileSync(
  path.join(genDir, "home-stats.json"),
  JSON.stringify({ systemCount: data.length, totalLessons })
);

const mb = (p: string) => (fs.statSync(p).size / 1024 / 1024).toFixed(2) + " MB";
console.log(
  `[build-content-index] OK: ${data.length} sistem, ${totalLessons} submateri, ${totalQuizPacks} kuis | ` +
    `catalog=${mb(path.join(genDir, "catalog-index.json"))}, ` +
    `quiz-keys=${mb(path.join(genDir, "quiz-keys.json"))}`
);
