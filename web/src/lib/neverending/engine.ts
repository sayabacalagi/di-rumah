import {
  getAllPrePostest,
  readPrePostestMarkdown,
  type PrePostestEntry,
} from "@/lib/prepostest/catalog";
import { parseServerQuizMarkdown } from "@/lib/content/markdown-runtime";
import { RANKING_SUBJECTS, resolveSubjectCode } from "@/lib/ranking/leaderboard";

export type NeverendingMode = "mixed" | "discipline" | "mistakes" | "due" | "bookmarked";
export type MasteryState = "new" | "learning" | "review" | "mastered";

export interface PublicNeverendingQuestion {
  questionKey: string;
  disciplineCode: string;
  disciplineLabel: string;
  branchName: string;
  topicTitle: string;
  questionNum: number;
  questionHtml: string;
  options: Record<string, string>;
  bookmarked?: boolean;
  masteryState?: MasteryState;
}

const SPACED_INTERVAL_DAYS = [3, 7, 14, 30, 60] as const;

export function makeQuestionKey(entry: PrePostestEntry, questionNum: number): string {
  return `${entry.branchSlug}/${entry.slug}#${questionNum}`;
}

export function parseQuestionKey(
  questionKey: string
): { branchSlug: string; quizSlug: string; entrySlug: string; questionNum: number } | null {
  const hashIdx = questionKey.lastIndexOf("#");
  if (hashIdx <= 0) return null;
  const entrySlug = questionKey.slice(0, hashIdx);
  const questionNum = Number(questionKey.slice(hashIdx + 1));
  const slashIdx = entrySlug.indexOf("/");
  if (slashIdx <= 0 || !Number.isInteger(questionNum) || questionNum <= 0) return null;
  return {
    branchSlug: entrySlug.slice(0, slashIdx),
    quizSlug: entrySlug.slice(slashIdx + 1),
    entrySlug,
    questionNum,
  };
}

export function getEntryDiscipline(entry: PrePostestEntry): { code: string; label: string } {
  const code =
    resolveSubjectCode(`${entry.branchSlug}/${entry.slug}`) ||
    (entry.tab === "FARMAKOLOGI"
      ? "DRUG"
      : entry.tab === "OSCE"
        ? "OSCE"
        : entry.tab === "PENELITIAN"
          ? "RSET"
          : "BASE");
  const found = RANKING_SUBJECTS.find((s) => s.code === code);
  return { code, label: found?.label || entry.branch };
}

export function listAvailableDisciplines(): Array<{
  code: string;
  label: string;
  packCount: number;
}> {
  const counts = new Map<string, number>();
  for (const entry of getAllPrePostest()) {
    const { code } = getEntryDiscipline(entry);
    counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  return RANKING_SUBJECTS.filter((s) => (counts.get(s.code) ?? 0) > 0).map((s) => ({
    code: s.code,
    label: s.label,
    packCount: counts.get(s.code) ?? 0,
  }));
}

export function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function computeNextReview(params: {
  isCorrect: boolean;
  prevStreak: number;
  prevCorrectCount: number;
  prevIncorrectCount: number;
}): {
  nextStreak: number;
  masteryState: MasteryState;
  nextReviewAt: string;
} {
  const nowMs = Date.now();
  if (!params.isCorrect) {
    // Jadwalkan ulang segera (1 hari) tanpa hukuman
    return {
      nextStreak: 0,
      masteryState: "learning",
      nextReviewAt: new Date(nowMs + 1 * 24 * 60 * 60 * 1000).toISOString(),
    };
  }

  const nextStreak = params.prevStreak + 1;
  const hadMistakes = params.prevIncorrectCount > 0;
  const intervalIdx = Math.min(
    SPACED_INTERVAL_DAYS.length - 1,
    Math.max(0, hadMistakes ? nextStreak - 1 : nextStreak - 1)
  );
  const days = SPACED_INTERVAL_DAYS[intervalIdx];

  let masteryState: MasteryState = "learning";
  if (nextStreak >= 3 && params.prevCorrectCount + 1 >= 3) {
    masteryState = "mastered";
  } else if (nextStreak >= 2) {
    masteryState = "review";
  }

  return {
    nextStreak,
    masteryState,
    nextReviewAt: new Date(nowMs + days * 24 * 60 * 60 * 1000).toISOString(),
  };
}

type LoadedNeverendingItem = {
  publicQuestion: PublicNeverendingQuestion;
  answer: string;
  explanation: string;
};

const PARSED_ENTRY_CACHE = new Map<string, LoadedNeverendingItem[]>();

export async function loadQuestionsFromEntries(
  entries: PrePostestEntry[]
): Promise<
  Array<{
    publicQuestion: PublicNeverendingQuestion;
    answer: string;
    explanation: string;
  }>
> {
  const results = await Promise.all(
    entries.map(async (entry) => {
      const cached = PARSED_ENTRY_CACHE.get(entry.path);
      if (cached) return cached;
      try {
        const md = await readPrePostestMarkdown(entry);
        if (!md) return [];
        const parsed = parseServerQuizMarkdown(md);
        const { code, label } = getEntryDiscipline(entry);
        const items: LoadedNeverendingItem[] = parsed
          .filter((q) => Boolean(q.answer) && Object.keys(q.options).length >= 2)
          .map((q) => ({
            publicQuestion: {
              questionKey: makeQuestionKey(entry, q.num),
              disciplineCode: code,
              disciplineLabel: label,
              branchName: entry.branch,
              topicTitle: entry.title,
              questionNum: q.num,
              questionHtml: q.question,
              options: q.options,
            },
            answer: q.answer.toUpperCase(),
            explanation: q.explanation || "",
          }));
        if (items.length > 0) {
          if (PARSED_ENTRY_CACHE.size > 120) {
            const firstKey = PARSED_ENTRY_CACHE.keys().next().value;
            if (firstKey) PARSED_ENTRY_CACHE.delete(firstKey);
          }
          PARSED_ENTRY_CACHE.set(entry.path, items);
        }
        return items;
      } catch {
        return [];
      }
    })
  );
  return results.flat();
}

export function findEntryBySlug(branchSlug: string, quizSlug: string): PrePostestEntry | null {
  return (
    getAllPrePostest().find(
      (e) => e.branchSlug === branchSlug && e.slug === quizSlug
    ) ?? null
  );
}
