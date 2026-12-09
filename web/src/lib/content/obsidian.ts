import rawContentIndex from "@/generated/content-index.json";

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

interface SerializedOrganSystem extends OrganSystem {
  quizzes: Record<string, ServerQuizQuestion[]>;
}

const SYSTEMS = rawContentIndex as unknown as SerializedOrganSystem[];

export function getAllOrganSystems(): OrganSystem[] {
  return SYSTEMS.map(({ slug, name, lessons, landingHtml }) => ({
    slug,
    name,
    lessons,
    landingHtml,
  }));
}

export function getOrganSystem(systemSlug: string): OrganSystem | null {
  return getAllOrganSystems().find((s) => s.slug === systemSlug) ?? null;
}

export function getLessonWithPublicQuiz(
  systemSlug: string,
  lessonSlug: string
): { lesson: LessonItem; publicQuiz: PublicQuizQuestion[] } | null {
  const sys = SYSTEMS.find((s) => s.slug === systemSlug);
  if (!sys) return null;
  const lesson = sys.lessons.find((l) => l.slug === lessonSlug);
  if (!lesson) return null;

  const serverQuiz = sys.quizzes[lessonSlug] ?? [];
  const publicQuiz: PublicQuizQuestion[] = serverQuiz.map(({ num, question, options }) => ({
    num,
    question,
    options,
  }));
  return { lesson, publicQuiz };
}

export function getServerQuizAnswers(
  systemSlug: string,
  lessonSlug: string
): ServerQuizQuestion[] | null {
  const sys = SYSTEMS.find((s) => s.slug === systemSlug);
  if (!sys) return null;
  return sys.quizzes[lessonSlug] ?? null;
}
