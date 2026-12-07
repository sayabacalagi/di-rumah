import Link from "next/link";
import { notFound } from "next/navigation";
import { LessonRunner } from "@/components/materi/LessonRunner";
import { getLessonWithPublicQuiz } from "@/lib/content/obsidian";

export default async function LessonDetailPage({
  params,
}: {
  params: Promise<{ system: string; slug: string }>;
}) {
  const { system, slug } = await params;
  const data = getLessonWithPublicQuiz(system, slug);
  if (!data) notFound();

  return (
    <div className="space-y-5">
      <nav className="text-xs" style={{ color: "var(--dr-muted)" }}>
        <Link href="/materi" className="font-semibold hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>{" "}
        /{" "}
        <Link href={`/materi/${data.lesson.systemSlug}`} className="font-semibold hover:underline" style={{ color: "var(--dr-forest)" }}>
          {data.lesson.systemName}
        </Link>{" "}
        / <span>{data.lesson.stem}</span>
      </nav>

      <LessonRunner lesson={data.lesson} quiz={data.publicQuiz} />
    </div>
  );
}
