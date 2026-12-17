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

export default function FarmakologiGolonganPage() {
  let lessons: Array<{ slug: string; title: string }> = [];
  try {
    const fk = getOrganSystem("farmakologi");
    if (Array.isArray(fk?.lessons)) lessons = fk.lessons;
  } catch {
    lessons = [];
  }

  const sections = Array.isArray(FARMAKOLOGI_SECTIONS) ? FARMAKOLOGI_SECTIONS : [];
  const matchedSlugs = new Set<string>();

  const groups: HierarchyCardGroup[] = sections.map((sec, sIdx) => {
    const secId = sec?.id || `sec-${sIdx}`;
    const rawSubnodes = Array.isArray(sec?.subnodes) ? sec.subnodes : [];

    const subgroups = rawSubnodes.map((sub, subIdx) => {
      const subId = sub?.id || `sub-${subIdx}`;
      const rawItems = Array.isArray(sub?.items) ? sub.items : [];

      const items = rawItems.map((raw, idx) => {
        const { cleanLabel, badge } = stripOsceBadge(String(raw ?? ""));
        const label = cleanLabel || String(raw ?? "Golongan");
        const keyNorm = norm(label);
        const found = lessons.find((ls) => {
          const t = norm(ls.title || "");
          return Boolean(keyNorm && t && (t.includes(keyNorm) || keyNorm.includes(t)));
        });
        if (found?.slug) matchedSlugs.add(found.slug);

        return {
          key: `${secId}-${subId}-${idx}`,
          label,
          href: found?.slug
            ? `/materi/farmakologi/${found.slug}`
            : `/materi/farmakologi/${encodeURIComponent(secId)}`,
          badge: badge || undefined,
        };
      });

      return {
        key: `${secId}-${subId}`,
        title: sub?.title || "Subgolongan",
        href: `/materi/farmakologi/${encodeURIComponent(secId)}`,
        items,
      };
    });

    const total = subgroups.reduce((acc, s) => acc + s.items.length, 0);
    return {
      key: secId,
      title: sec?.title || "Farmakologi",
      countLabel: `${total} item`,
      iconKey: "pill",
      subgroups,
    };
  });

  const extra = lessons.filter((ls) => ls?.slug && !matchedSlugs.has(ls.slug));
  if (extra.length > 0) {
    groups.push({
      key: "farmakologi-golongan-tambahan",
      title: "Golongan Obat Lainnya",
      countLabel: `${extra.length} item`,
      iconKey: "pill",
      subgroups: [
        {
          key: "daftar-golongan-tambahan",
          title: "Daftar Golongan",
          items: extra.map((ls) => ({
            key: ls.slug,
            label: ls.title || ls.slug,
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
        <Link href="/materi/farmakologi" className="font-medium hover:underline" style={{ color: "var(--dr-forest)" }}>
          Farmakologi
        </Link>
        <span aria-hidden="true">/</span>
        <span>Golongan</span>
      </nav>

      <OsceStyleHierarchyGrid groups={groups} ariaLabel="Hierarki Golongan Farmakologi" />
    </div>
  );
}
