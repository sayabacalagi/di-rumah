import tree from "@/generated/folder-tree.json";
import {
  readMarkdownContent,
  readMarkdownWithMeta,
  type MarkdownReadResult,
} from "@/lib/content/r2-markdown";
import { parseServerQuizMarkdown } from "@/lib/content/markdown-runtime";
import type { ServerQuizQuestion } from "@/lib/content/obsidian";

export interface PrePostestEntry {
  id: string;
  tab: "FARMAKOLOGI" | "MATERI" | "OSCE" | "PENELITIAN";
  branch: string;
  branchSlug: string;
  submateri: string;
  title: string;
  slug: string;
  path: string;
  route: string;
}

export interface ParsedQuizQuestion {
  index: number;
  question: string;
  options: string[];
  answer?: string;
  explanation?: string;
}

export function toCatalogSlug(v: string): string {
  return v
    .toLowerCase()
    .replace(/\.md$/i, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function stripQuizAffixes(slug: string): string {
  return slug
    .replace(/^pre-?postest-+/i, "")
    .replace(/-+pre-?postest$/i, "")
    .replace(/^pretest-?posttest-+/i, "")
    .replace(/-+pretest-?posttest$/i, "")
    .replace(/^-+|-+$/g, "");
}

/** Hanya kuis resmi yang berada di dalam folder Pre-postest/ */
export function getAllPrePostest(): PrePostestEntry[] {
  const raw = (tree as { quizzes?: PrePostestEntry[] }).quizzes ?? [];
  return raw.filter((q) => /(?:^|\/)pre-?postest\//i.test(q.path));
}

export function findPrePostest(
  branchSlug: string,
  quizOrLessonSlug: string,
  hintTitle?: string
): PrePostestEntry | null {
  const targetBranch = toCatalogSlug(branchSlug);
  const targetSlug = toCatalogSlug(decodeURIComponent(quizOrLessonSlug));
  const targetBase = stripQuizAffixes(targetSlug);
  const hintBase = hintTitle ? stripQuizAffixes(toCatalogSlug(hintTitle)) : "";
  const inBranch = getAllPrePostest().filter(
    (q) => toCatalogSlug(q.branchSlug) === targetBranch
  );

  return (
    inBranch.find((q) => {
      const qSlug = toCatalogSlug(q.slug);
      const qTitle = toCatalogSlug(q.title);
      const qSlugBase = stripQuizAffixes(qSlug);
      const qTitleBase = stripQuizAffixes(qTitle);
      return (
        qSlug === targetSlug ||
        qTitle === targetSlug ||
        qSlugBase === targetBase ||
        qTitleBase === targetBase ||
        (Boolean(hintBase) && (qSlugBase === hintBase || qTitleBase === hintBase))
      );
    }) ?? null
  );
}

export function hasActivePrePostest(
  branchSlug: string,
  lessonSlug: string,
  lessonName?: string
): boolean {
  return Boolean(findPrePostest(branchSlug, lessonSlug, lessonName));
}

export async function readPrePostestMarkdown(entry: PrePostestEntry): Promise<string> {
  return await readMarkdownContent(entry.path);
}

export async function readPrePostestMarkdownWithMeta(
  entry: PrePostestEntry
): Promise<MarkdownReadResult> {
  return await readMarkdownWithMeta(entry.path);
}

export function parseServerQuizQuestions(markdown: string): ServerQuizQuestion[] {
  return parseServerQuizMarkdown(markdown);
}

export function parseQuizQuestions(markdown: string): ParsedQuizQuestion[] {
  return parseServerQuizMarkdown(markdown).map((q) => ({
    index: q.num,
    question: q.question,
    options: Object.entries(q.options).map(([k, v]) => `${k}. ${v}`),
    answer: q.answer || undefined,
    explanation: q.explanation,
  }));
}
