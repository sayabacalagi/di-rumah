import fs from "node:fs";
import path from "node:path";
import rawCatalogIndex from "@/generated/catalog-index.json";
import rawQuizKeys from "@/generated/quiz-keys.json";

export interface ServerQuizQuestion {
  num: number;
  question: string;
  options: Record<string, string>;
  answer: string;
  explanation?: string;
}

export interface PublicQuizQuestion {
  num: number;
  question: string;
  options: Record<string, string>;
}

export interface LessonMeta {
  title: string;
  authors: string;
  updated: string;
  quiz?: string;
  sectionEditors?: string;
}

export interface LessonItem {
  systemSlug: string;
  systemName: string;
  slug: string;
  fullSlug: string;
  stem: string;
  title: string;
  group: string;
  meta: LessonMeta;
  html: string;
  questionCount: number;
}

export interface OrganSystem {
  slug: string;
  name: string;
  lessons: LessonItem[];
  landingHtml: string | null;
}

type CompactKeyEntry = [number, string] | [number, string, string];

const RAW_SYSTEMS = rawCatalogIndex as unknown as OrganSystem[];
const SYSTEMS: OrganSystem[] = RAW_SYSTEMS
  .filter((sys) => sys.slug !== "osce-keterampilan-klinis")
  .map((sys) => ({
    ...sys,
    lessons:
      sys.slug === "farmakologi"
        ? sys.lessons
        : sys.lessons.filter((l) => l.questionCount > 0),
  }))
  .filter((sys) => sys.lessons.length > 0);
const QUIZ_KEYS = rawQuizKeys as unknown as Record<string, CompactKeyEntry[]>;

async function readStaticAssetJson<T>(relPath: string): Promise<T | null> {
  // 1. Coba filesystem lokal (next dev / next build)
  try {
    const localFile = path.join(process.cwd(), "public", "_content", relPath);
    if (fs.existsSync(localFile)) {
      return JSON.parse(fs.readFileSync(localFile, "utf-8")) as T;
    }
  } catch {
    // Abaikan di runtime Cloudflare Workers
  }

  // 2. Baca dari Cloudflare ASSETS binding (internal edge, 0 MB Worker RAM)
  try {
    const mod = await import("@opennextjs/cloudflare");
    const ctx = await mod.getCloudflareContext({ async: true });
    const env = ctx?.env as { ASSETS?: { fetch: (input: RequestInfo | URL) => Promise<Response> } } | undefined;
    if (env?.ASSETS) {
      const res = await env.ASSETS.fetch(new Request(`https://assets.local/_content/${relPath}`));
      if (res.ok) {
        return (await res.json()) as T;
      }
    }
  } catch {
    // Fallback terakhir
  }

  return null;
}

export function getAllOrganSystems(): OrganSystem[] {
  return SYSTEMS;
}

export function getOrganSystem(systemSlug: string): OrganSystem | null {
  return SYSTEMS.find((s) => s.slug === systemSlug) ?? null;
}

export async function getOrganSystemWithLanding(systemSlug: string): Promise<OrganSystem | null> {
  const sys = getOrganSystem(systemSlug);
  if (!sys) return null;
  const payload = await readStaticAssetJson<{ landingHtml: string | null }>(`systems/${sys.slug}.json`);
  return {
    ...sys,
    landingHtml: payload?.landingHtml ?? sys.landingHtml ?? null,
  };
}

export async function getLessonWithPublicQuiz(
  systemSlug: string,
  lessonSlug: string
): Promise<{ lesson: LessonItem; publicQuiz: PublicQuizQuestion[] } | null> {
  const sys = SYSTEMS.find((s) => s.slug === systemSlug);
  if (!sys) return null;
  const baseLesson = sys.lessons.find((l) => l.slug === lessonSlug);
  if (!baseLesson) return null;

  const payload = await readStaticAssetJson<{ html: string; publicQuiz: PublicQuizQuestion[] }>(
    `lessons/${sys.slug}/${baseLesson.slug}.json`
  );

  return {
    lesson: {
      ...baseLesson,
      html: payload?.html ?? baseLesson.html ?? "",
    },
    publicQuiz: payload?.publicQuiz ?? [],
  };
}

export function getServerQuizAnswers(
  systemSlug: string,
  lessonSlug: string
): ServerQuizQuestion[] | null {
  const entries = QUIZ_KEYS[`${systemSlug}/${lessonSlug}`];
  if (!entries) return null;
  return entries.map((entry) => ({
    num: entry[0],
    answer: entry[1],
    explanation: entry[2],
    question: "",
    options: {},
  }));
}
