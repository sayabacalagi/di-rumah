import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import tree from "@/generated/folder-tree.json";
import { LessonRunner } from "@/components/materi/LessonRunner";
import {
  findPrePostest,
  readPrePostestMarkdown,
  stripQuizAffixes,
  toCatalogSlug,
} from "@/lib/prepostest/catalog";
import {
  parseServerQuizMarkdown,
  toPublicQuizQuestions,
} from "@/lib/content/markdown-runtime";
import type { LessonItem } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const ADMIN_BYPASS_HANDLES = new Set(["jujubrot"]);

type FileNode = { name: string; slug: string; path: string; kind: "md" | "quiz" };
type DirNode = { name: string; slug: string; files?: FileNode[]; dirs?: DirNode[] };
type BranchNode = { name: string; slug: string; files?: FileNode[]; dirs?: DirNode[] };

function collectMdFiles(dirs: DirNode[] = []): FileNode[] {
  const out: FileNode[] = [];
  for (const d of dirs) {
    if (Array.isArray(d.files)) out.push(...d.files.filter((f) => f.kind === "md"));
    if (Array.isArray(d.dirs)) out.push(...collectMdFiles(d.dirs));
  }
  return out;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ branch: string; quizSlug: string }>;
}): Promise<Metadata> {
  const { branch, quizSlug } = await params;
  const entry = findPrePostest(branch, quizSlug);
  const title = entry ? `Kuis ${stripQuizAffixes(entry.title)}` : "Kuis Materi";
  return {
    title,
    robots: { index: false, follow: false },
  };
}

export default async function BranchQuizPage({
  params,
}: {
  params: Promise<{ branch: string; quizSlug: string }>;
}) {
  const { branch, quizSlug } = await params;
  const entry = findPrePostest(branch, quizSlug);
  if (!entry) notFound();

  const branches = (tree as { branches?: BranchNode[] }).branches ?? [];
  const branchNode = branches.find((b) => b.slug === entry.branchSlug);
  if (branchNode) {
    const mdFiles = [
      ...(branchNode.files ?? []).filter((f) => f.kind === "md"),
      ...collectMdFiles(branchNode.dirs ?? []),
    ];
    const targetBase = stripQuizAffixes(toCatalogSlug(entry.slug));
    const pairedLesson = mdFiles.find(
      (f) =>
        toCatalogSlug(f.slug) === targetBase || toCatalogSlug(f.name) === targetBase
    );
    if (pairedLesson) {
      redirect(`/materi/${branchNode.slug}/${pairedLesson.slug}`);
    }
  }

  let isAdminBypass = false;
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/auth?next=${encodeURIComponent(`/materi/${branch}/quiz/${quizSlug}`)}`);
  }
    if (user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("handle")
        .eq("id", user.id)
        .maybeSingle();
      const cleanHandle = String(profile?.handle ?? "")
        .trim()
        .replace(/^@+/, "")
        .toLowerCase();
      isAdminBypass = ADMIN_BYPASS_HANDLES.has(cleanHandle);
    }
  } catch {
    // Abaikan bila belum login
  }

  const rawMarkdown = await readPrePostestMarkdown(entry);
  const serverQuiz = parseServerQuizMarkdown(rawMarkdown);
  const publicQuiz = toPublicQuizQuestions(serverQuiz);

  const standaloneLesson: LessonItem = {
    systemSlug: entry.branchSlug,
    systemName: entry.branch,
    slug: entry.slug,
    fullSlug: `${entry.branchSlug}/${entry.slug}`,
    stem: entry.title,
    title: entry.title,
    group: entry.submateri || entry.branch,
    meta: { title: entry.title, authors: "Tim di-rumah", updated: "" },
    html: `<p>Bank soal Pre-test &amp; Post-test untuk <strong>${entry.title}</strong>.</p>`,
    questionCount: publicQuiz.length,
  };

  const mutedStyle = { color: "var(--dr-muted)" };
  const forestStyle = { color: "var(--dr-forest)" };
  const branchHref = `/materi/${entry.branchSlug}`;

  return (
    <div className="space-y-5">
      <nav className="text-xs" style={mutedStyle}>
        <Link className="font-semibold hover:underline" href="/materi" style={forestStyle}>
          Materi
        </Link>{" "}
        /{" "}
        <Link className="font-semibold hover:underline" href={branchHref} style={forestStyle}>
          {entry.branch}
        </Link>{" "}
        / <span>{entry.title}</span>
      </nav>

      <LessonRunner isAdminBypass={isAdminBypass} lesson={standaloneLesson} quiz={publicQuiz}/>
    </div>
  );
}
