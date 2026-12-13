import fs from "node:fs";
import path from "node:path";
import { buildSerializedSystems } from "./obsidian-builder";

const MIN_OPEN_BETA_TEXT_CHARS = 800; // Ubah ke 3000 jika hanya ingin 333 modul paling utuh

function getPlainTextLength(html: string): number {
  return html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim().length;
}

function getClinicalOrderRank(title: string, slug: string): number {
  const t = title.trim().toLowerCase();
  const s = slug.trim().toLowerCase();

  const anMatch = t.match(/^an(\d+)(?:-(\d+))?(?:[\s,.:-]|$)/i);
  if (anMatch) {
    const major = Number(anMatch[1]);
    const minor = anMatch[2] ? Number(anMatch[2]) : 0;
    return major * 100 + minor;
  }

  const slugOrder: Array<[number, RegExp]> = [
    [100, /^informasi-awal$/],
    [105, /^informasi-awal-keluhan-utama$/],
    [200, /^(keluhan-utama|menggali-keluhan-utama)$/],
    [300, /^riwayat-penyakit-sekarang$/],
    [301, /^dokumentasi-riwayat-penyakit-sekarang$/],
    [400, /^(riwayat-penyakit-dahulu|riwayat-medis)$/],
    [401, /^dokumentasi-riwayat-kesehatan-masa-lalu$/],
    [500, /^riwayat-penyakit-keluarga$/],
    [600, /^riwayat-sosial-personal-ekonomi$/],
    [601, /^riwayat-spiritual$/],
    [602, /^riwayat-seksual$/],
    [603, /^riwayat-adiksi$/],
    [604, /^riwayat-konsumsi-alkohol$/],
    [605, /^hubungan-keluarga-sosial$/],
    [606, /^orientasi-seksual-identitas-gender$/],
    [700, /^review-of-systems$/],
    [800, /^mencatat-anamnesis$/],
  ];

  for (const [rank, rx] of slugOrder) {
    if (rx.test(s)) return rank;
  }

  return 999999;
}

function compareLessons(
  a: { title: string; slug: string },
  b: { title: string; slug: string }
): number {
  const ra = getClinicalOrderRank(a.title, a.slug);
  const rb = getClinicalOrderRank(b.title, b.slug);
  if (ra !== rb) return ra - rb;
  return a.title.localeCompare(b.title, "id", { numeric: true, sensitivity: "base" });
}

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
  const orderedLessons = [...sys.lessons]
    .filter((lesson) => getPlainTextLength(lesson.html || "") >= MIN_OPEN_BETA_TEXT_CHARS)
    .sort(compareLessons);

  if (orderedLessons.length === 0) continue;

  fs.writeFileSync(
    path.join(systemsOutDir, `${sys.slug}.json`),
    JSON.stringify({ landingHtml: sys.landingHtml ?? null })
  );

  const sysLessonDir = path.join(lessonsOutDir, sys.slug);
  fs.mkdirSync(sysLessonDir, { recursive: true });

  const slimLessons = [];
  for (const lesson of orderedLessons) {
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

const legacyPath = path.join(genDir, "content-index.json");
if (fs.existsSync(legacyPath)) fs.unlinkSync(legacyPath);

fs.writeFileSync(path.join(genDir, "catalog-index.json"), JSON.stringify(catalog));
fs.writeFileSync(path.join(genDir, "quiz-keys.json"), JSON.stringify(quizKeys));
fs.writeFileSync(
  path.join(genDir, "home-stats.json"),
  JSON.stringify({ systemCount: catalog.length, totalLessons })
);

const mb = (p: string) => (fs.statSync(p).size / 1024 / 1024).toFixed(2) + " MB";
console.log(
  `[build-content-index] OK: ${catalog.length} sistem, ${totalLessons} submateri, ${totalQuizPacks} kuis | ` +
    `catalog=${mb(path.join(genDir, "catalog-index.json"))}, ` +
    `quiz-keys=${mb(path.join(genDir, "quiz-keys.json"))}`
);
