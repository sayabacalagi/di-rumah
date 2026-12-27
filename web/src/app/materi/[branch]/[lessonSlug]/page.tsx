import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect, notFound } from "next/navigation";
import tree from "@/generated/folder-tree.json";
import { LessonRunner, type GradeResult } from "@/components/materi/LessonRunner";
import { readMarkdownContent } from "@/lib/content/r2-markdown";
import {
  extractLessonMeta,
  markdownToHtml,
  parseFrontmatter,
  parseServerQuizMarkdown,
  toPublicQuizQuestions,
} from "@/lib/content/markdown-runtime";
import { findPrePostest, readPrePostestMarkdown, toCatalogSlug } from "@/lib/prepostest/catalog";
import type { LessonItem } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ADMIN_BYPASS_HANDLES = new Set(["jujubrot"]);

type FileNode = {
  name: string;
  slug: string;
  path: string;
  kind: "md" | "quiz";
};

type GroupedFileNode = FileNode & {
  group: string;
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

function collectFiles(dirs: DirNode[] = [], parentGroup = ""): GroupedFileNode[] {
  const out: GroupedFileNode[] = [];
  for (const d of dirs) {
    const groupLabel = parentGroup ? `${parentGroup} / ${d.name}` : d.name;
    if (Array.isArray(d.files)) {
      for (const f of d.files) out.push({ ...f, group: groupLabel });
    }
    if (Array.isArray(d.dirs)) {
      out.push(...collectFiles(d.dirs, groupLabel));
    }
  }
  return out;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; lessonSlug: string }>;
}): Promise<Metadata> {
  const { branch, lessonSlug } = await params;
  const branches = ((tree as { branches?: BranchNode[] }).branches ?? []);
  const foundBranch = branches.find((b) => b.slug === branch);
  if (!foundBranch) {
    return { title: "Materi tidak ditemukan", robots: { index: false, follow: false } };
  }
  const allFiles: FileNode[] = [
    ...(foundBranch.files ?? []),
    ...collectFiles(foundBranch.dirs ?? []),
  ].filter((f) => f.kind === "md");
  const foundFile = allFiles.find(
    (f) => f.slug === lessonSlug || toCatalogSlug(f.slug) === lessonSlug
  );
  if (!foundFile) {
    return { title: foundBranch.name, robots: { index: false, follow: false } };
  }
  const cleanTitle = foundFile.name.replace(/\.md$/i, "").trim();
  return {
    title: `${cleanTitle} — ${foundBranch.name}`,
    description: `Pelajari ${cleanTitle} (${foundBranch.name}) lengkap dengan pretest, catatan ringkas, dan posttest di di-rumah.`,
    alternates: { canonical: `/materi/${foundBranch.slug}/${foundFile.slug}` },
  };
}

export default async function MateriLessonPage({
  params,
}: {
  params: Promise<{ branch: string; lessonSlug: string }>;
}) {
  const { branch, lessonSlug } = await params;
  const decodedSlug = decodeURIComponent(lessonSlug);
  const normalizedTarget = toCatalogSlug(decodedSlug);

  const branches = (tree as { branches?: BranchNode[] }).branches ?? [];
  const branchNode = branches.find((b) => b.slug === branch);
  if (!branchNode) notFound();

  const allFiles: GroupedFileNode[] = [
    ...(branchNode.files ?? []).map((f) => ({ ...f, group: branchNode.name })),
    ...collectFiles(branchNode.dirs ?? []),
  ];

  const matched =
    allFiles.find(
      (f) =>
        f.kind === "md" &&
        (toCatalogSlug(f.slug) === normalizedTarget || toCatalogSlug(f.name) === normalizedTarget)
    ) ?? null;

  if (!matched) notFound();

  const defaultQuizEntry = findPrePostest(branchNode.slug, matched.slug, matched.name);
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  const [rawMd, defaultRawQuizMd, authUser] = await Promise.all([
    readMarkdownContent(matched.path),
    defaultQuizEntry ? readPrePostestMarkdown(defaultQuizEntry) : Promise.resolve(""),
    hasAuthCookie
      ? createClient()
          .then((sb) => sb.auth.getUser().then((r) => ({ sb, user: r.data.user })))
          .catch(() => null)
      : Promise.resolve(null),
  ]);
  if (!authUser?.user) {
    redirect("/auth");
  }


  const { meta: fm } = parseFrontmatter(rawMd);
  const lessonMeta = extractLessonMeta(fm, matched.name);
  const html = rawMd
    ? markdownToHtml(rawMd, {
        branchSlug: branchNode.slug,
        lessonSlug: matched.slug,
        rootSlug: branchNode.root.toLowerCase(),
      })
    : "<p>Konten Markdown belum terbaca dari penyimpanan.</p>";

  const pairedQuizEntry = lessonMeta.quiz
    ? findPrePostest(branchNode.slug, matched.slug, lessonMeta.quiz)
    : defaultQuizEntry;
  const rawQuizMd =
    pairedQuizEntry && pairedQuizEntry.path !== defaultQuizEntry?.path
      ? await readPrePostestMarkdown(pairedQuizEntry)
      : defaultRawQuizMd;
  const serverQuiz = rawQuizMd ? parseServerQuizMarkdown(rawQuizMd) : [];
  const publicQuiz = toPublicQuizQuestions(serverQuiz);

  const fullSlug = `${branchNode.slug}/${matched.slug}`;
  const lesson: LessonItem = {
    systemSlug: branchNode.slug,
    systemName: branchNode.name,
    slug: matched.slug,
    fullSlug,
    stem: matched.name,
    title: lessonMeta.title || matched.name,
    group: matched.group || branchNode.name,
    meta: lessonMeta,
    html,
    questionCount: publicQuiz.length,
  };

  let initialPreResult: GradeResult | null = null;
  let initialPostResult: GradeResult | null = null;
  let initialPostAnswers: Record<string, string> = {};
  let initialCompleted = false;
  let initialReflection = "";
  let isAdminBypass = false;

  try {
    const supabase = authUser?.sb;
    const user = authUser?.user ?? null;

    if (supabase && user) {
      const [{ data: profile }, { data: progress }] = await Promise.all([
        supabase.from("profiles").select("handle").eq("id", user.id).maybeSingle(),
        supabase
          .from("learning_progress")
          .select(
            "pretest_score, pretest_correct, pretest_total, pretest_timed_out, pretest_submitted_at, posttest_score, posttest_correct, posttest_total, posttest_timed_out, posttest_submitted_at, completed, raw_record"
          )
          .eq("user_id", user.id)
          .eq("module_slug", fullSlug)
          .maybeSingle(),
      ]);

      const cleanHandle = String(profile?.handle ?? "")
        .trim()
        .replace(/^@+/, "")
        .toLowerCase();
      const metaHandle = String(
        (user.user_metadata as Record<string, unknown> | undefined)?.handle ?? ""
      )
        .trim()
        .replace(/^@+/, "")
        .toLowerCase();

      isAdminBypass =
        ADMIN_BYPASS_HANDLES.has(cleanHandle) || ADMIN_BYPASS_HANDLES.has(metaHandle);

      if (progress) {
        const raw =
          progress.raw_record && typeof progress.raw_record === "object"
            ? (progress.raw_record as Record<string, unknown>)
            : {};

        if (progress.pretest_submitted_at || typeof progress.pretest_score === "number") {
          initialPreResult = {
            score: Number(progress.pretest_score ?? 0),
            correct: Number(progress.pretest_correct ?? 0),
            total: Number(progress.pretest_total ?? publicQuiz.length),
            wrongNums: Array.isArray(raw.pretestWrongNums)
              ? (raw.pretestWrongNums as number[])
              : [],
            idkNums: Array.isArray(raw.pretestIdkNums)
              ? (raw.pretestIdkNums as number[])
              : [],
            timedOut: Boolean(progress.pretest_timed_out),
            saved: true,
            alreadyLocked: true,
          };
        }

        if (progress.posttest_submitted_at || typeof progress.posttest_score === "number") {
          const answerKey: Record<number, string> = {};
          const explanationMap: Record<number, string> = {};
          for (const q of serverQuiz) {
            if (q.answer) answerKey[q.num] = q.answer;
            if (q.explanation) explanationMap[q.num] = q.explanation;
          }

          initialPostResult = {
            score: Number(progress.posttest_score ?? 0),
            correct: Number(progress.posttest_correct ?? 0),
            total: Number(progress.posttest_total ?? publicQuiz.length),
            wrongNums: Array.isArray(raw.posttestWrongNums)
              ? (raw.posttestWrongNums as number[])
              : [],
            timedOut: Boolean(progress.posttest_timed_out),
            saved: true,
            alreadyLocked: Boolean(progress.completed || raw.posttestFinishedAt),
            correctAnswers: Object.keys(answerKey).length > 0 ? answerKey : undefined,
            explanations: Object.keys(explanationMap).length > 0 ? explanationMap : undefined,
          };

          if (raw.posttestAnswers && typeof raw.posttestAnswers === "object") {
            initialPostAnswers = raw.posttestAnswers as Record<string, string>;
          }
          initialCompleted = Boolean(progress.completed || raw.posttestFinishedAt);
          if (typeof raw.posttestReflection === "string") {
            initialReflection = raw.posttestReflection;
          }
        }
      }
    }
  } catch {
    // Tetap tampilkan materi jika sesi auth belum aktif
  }

  return (
    <div className="space-y-5">

      <LessonRunner initialCompleted={initialCompleted} initialPostAnswers={initialPostAnswers} initialPostResult={initialPostResult} initialPreResult={initialPreResult} initialReflection={initialReflection} isAdminBypass={isAdminBypass} lesson={lesson} quiz={publicQuiz}/>
    </div>
  );
}
