import Link from "next/link";
import { Pill } from "lucide-react";
import {
  OsceStyleHierarchyGrid,
  type HierarchyCardGroup,
} from "@/components/materi/OsceStyleHierarchyGrid";
import { FARMAKOLOGI_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function norm(v: string): string {
  return (v || "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default async function FarmakologiSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  let lessons: Array<{ slug: string; title: string }> = [];
  try {
    const fk = getOrganSystem("farmakologi");
    if (fk?.lessons) lessons = fk.lessons;
  } catch {
    lessons = [];
  }

  const matched = FARMAKOLOGI_SECTIONS.find(
    (s) => s.id === section || norm(s.title) === norm(section)
  );
  const sectionsToRender = matched ? [matched] : FARMAKOLOGI_SECTIONS;

  const groups: HierarchyCardGroup[] = sectionsToRender.map((sec) => {
    const subgroups = (sec.subnodes ?? []).map((sub) => {
      const items = (sub.items ?? []).map((raw, idx) => {
        const { cleanLabel, badge } = stripOsceBadge(raw);
        const keyNorm = norm(cleanLabel);
        const found = lessons.find((ls) => {
          const t = norm(ls.title);
          return t.includes(keyNorm) || keyNorm.includes(t);
        });
        return {
          key: `${sec.id}-${sub.id}-${idx}`,
          label: cleanLabel,
          href: found
            ? `/materi/farmakologi/${found.slug}`
            : `/materi/farmakologi/${sec.id}/${sub.id}`,
          badge: badge || undefined,
        };
      });
      return {
        key: sub.id,
        title: sub.title,
        href: `/materi/farmakologi/${sec.id}/${sub.id}`,
        items,
      };
    });

    const total = subgroups.reduce((acc, s) => acc + s.items.length, 0);
    return {
      key: sec.id,
      title: sec.title,
      countLabel: `${total} item`,
      iconKey: "pill",
      subgroups,
    };
  });

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <Link href="/materi/farmakologi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Farmakologi
        </Link>
        <span aria-hidden="true">/</span>
        <span>{matched ? matched.title : section}</span>
      </nav>

      <OsceStyleHierarchyGrid groups={groups} ariaLabel="Hierarki Bagian Farmakologi" />
    </div>
  );
}
