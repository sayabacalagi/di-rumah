import Link from "next/link";
import { notFound } from "next/navigation";
import {
  SystemDetailTabs,
  type SystemLessonGroup,
} from "@/components/materi/SystemDetailTabs";
import { getOrganSystem, type LessonItem } from "@/lib/content/obsidian";

function groupLessons(lessons: LessonItem[]): SystemLessonGroup[] {
  const map = new Map<string, SystemLessonGroup["items"]>();
  for (const ls of lessons) {
    const key = (ls.group || "Umum").trim();
    const list = map.get(key) ?? [];
    list.push({
      slug: ls.slug,
      title: ls.title,
      group: ls.group,
      questionCount: ls.questionCount,
    });
    map.set(key, list);
  }
  return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
}

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ system: string }>;
}) {
  const { system } = await params;
  const sys = getOrganSystem(system);
  if (!sys) notFound();

  const groups = groupLessons(sys.lessons);
  const showGroupHeadings =
    groups.length > 1 ||
    (groups.length === 1 &&
      groups[0].name.toLowerCase() !== "umum" &&
      groups[0].name.toLowerCase() !== sys.name.toLowerCase());

  return (
    <div className="space-y-10">
      <header className="space-y-3 pt-4 sm:pt-8">
        <nav aria-label="Breadcrumb" className="dr-meta-row">
          <Link
            href="/materi"
            className="font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Materi
          </Link>
          <span aria-hidden="true">/</span>
          <span>{sys.name}</span>
        </nav>

        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Sistem {sys.name}
        </h1>

        <p className="dr-meta-row dr-tabular pt-0.5">
          <span>{sys.lessons.length} submateri</span>
          <span aria-hidden="true">·</span>
          <span>Preklinik &amp; Koas</span>
        </p>
      </header>

      <SystemDetailTabs
        systemSlug={sys.slug}
        groups={groups}
        showGroupHeadings={showGroupHeadings}
        totalLessons={sys.lessons.length}
        landingHtml={sys.landingHtml ?? null}
      />
    </div>
  );
}
