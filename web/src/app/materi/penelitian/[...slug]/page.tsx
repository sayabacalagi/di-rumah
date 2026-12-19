import Link from "next/link";
import { FlaskConical } from "lucide-react";
import {
  OsceStyleHierarchyGrid,
  type HierarchyCardGroup,
} from "@/components/materi/OsceStyleHierarchyGrid";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

const RESEARCH_SECTIONS = [
  "Biostatistik & Analisis Data",
  "Evidence-Based Medicine",
  "Metodologi Penelitian",
];

function slugify(v: string): string {
  return (v || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default async function PenelitianSlugPage({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}) {
  const { slug } = await params;
  const joined = (slug ?? []).join("/");
  const targetSlug = slugify(joined);

  let lessons: Array<{ slug: string; title: string; group: string; questionCount?: number }> = [];
  try {
    const pen = getOrganSystem("penelitian");
    if (pen?.lessons) lessons = pen.lessons;
  } catch {
    lessons = [];
  }

  const matchedSections = RESEARCH_SECTIONS.filter((sec) => {
    const sSlug = slugify(sec);
    return targetSlug.includes(sSlug) || sSlug.includes(targetSlug);
  });

  const sectionsToRender = matchedSections.length > 0 ? matchedSections : RESEARCH_SECTIONS;

  const groups: HierarchyCardGroup[] = sectionsToRender.map((secTitle, idx) => {
    const sSlug = slugify(secTitle);
    const secLessons = lessons.filter((ls) => {
      const gSlug = slugify(ls.group || "");
      return gSlug.includes(sSlug) || sSlug.includes(gSlug);
    });

    const subMap = new Map<string, Array<{ slug: string; title: string; questionCount: number }>>();
    for (const ls of secLessons) {
      const parts = (ls.group || "")
        .split("/")
        .map((p) => p.trim())
        .filter(Boolean);
      const subLabel = parts.slice(1).join(" · ") || secTitle;
      const arr = subMap.get(subLabel) ?? [];
      arr.push({
        slug: ls.slug,
        title: ls.title,
        questionCount: ls.questionCount ?? 0,
      });
      subMap.set(subLabel, arr);
    }

    const subgroups =
      subMap.size > 0
        ? Array.from(subMap.entries()).map(([subTitle, items], sIdx) => ({
            key: `${sSlug}-${idx}-${sIdx}`,
            title: subTitle,
            items: items.map((it) => ({
              key: it.slug,
              label: it.title,
              href: `/materi/penelitian/${it.slug}`,
              meta: it.questionCount > 0 ? `${it.questionCount} soal` : undefined,
            })),
          }))
        : [];

    return {
      key: `${sSlug}-${idx}`,
      title: secTitle,
      countLabel: `${secLessons.length} item`,
      icon: FlaskConical,
      subgroups,
    };
  });

  const activeLabel = matchedSections[0] || joined || "Penelitian & EBM";

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>Penelitian &amp; EBM</span>
        <span aria-hidden="true">/</span>
        <span>{activeLabel}</span>
      </nav>

      <OsceStyleHierarchyGrid groups={groups} ariaLabel="Hierarki Penelitian & EBM" />
    </div>
  );
}
