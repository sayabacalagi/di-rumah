import Link from "next/link";
import { notFound } from "next/navigation";
import { Pill } from "lucide-react";
import {
  OsceStyleHierarchyGrid,
  type HierarchyCardGroup,
} from "@/components/materi/OsceStyleHierarchyGrid";
import { FARMAKOLOGI_SECTIONS, stripOsceBadge } from "@/lib/content/osce-hierarchy";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function norm(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export default function FarmakologiHierarchyPage() {
  const fkSys = getOrganSystem("farmakologi");
  if (!fkSys) notFound();

  const lessons = fkSys.lessons ?? [];
  const usedSlugs = new Set<string>();

  const groups: HierarchyCardGroup[] = FARMAKOLOGI_SECTIONS.map((sec) => {
    const subgroups = sec.subnodes.map((sub) => {
      const items = sub.items.map((rawItem, idx) => {
        const { cleanLabel, badge } = stripOsceBadge(rawItem);
        const target = norm(cleanLabel);
        const matched = lessons.find((ls) => {
          const t = norm(ls.title);
          return t.includes(target) || target.includes(t);
        });
        if (matched) usedSlugs.add(matched.slug);
        return {
          key: `${sec.id}-${sub.id}-${idx}`,
          label: cleanLabel,
          href: matched
            ? `/materi/farmakologi/${matched.slug}`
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

    const totalItems = subgroups.reduce((acc, s) => acc + s.items.length, 0);
    return {
      key: sec.id,
      title: sec.title,
      countLabel: `${totalItems} item`,
      icon: Pill,
      subgroups,
    };
  });

  const extraLessons = lessons.filter((ls) => !usedSlugs.has(ls.slug));
  if (extraLessons.length > 0) {
    groups.push({
      key: "topik-lainnya",
      title: "Topik & Referensi Lainnya",
      countLabel: `${extraLessons.length} item`,
      icon: Pill,
      subgroups: [
        {
          key: "daftar-topik",
          title: "Daftar Topik",
          items: extraLessons.map((ls) => ({
            key: ls.slug,
            label: ls.title,
            href: `/materi/farmakologi/${ls.slug}`,
          })),
        },
      ],
    });
  }

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link href="/materi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>Farmakologi</span>
      </nav>

      <OsceStyleHierarchyGrid groups={groups} ariaLabel="Hierarki Farmakologi" />
    </div>
  );
}
