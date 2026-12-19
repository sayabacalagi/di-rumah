import Link from "next/link";
import {
  OsceStyleHierarchyGrid,
  type HierarchyCardGroup,
} from "@/components/materi/OsceStyleHierarchyGrid";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

type FarmLesson = {
  slug: string;
  title?: string;
  group?: string;
};

const ALLOWED_FARM_DASAR_KEYS = [
  "farmako (kinetika + dinamika)",
  "pengantar farmakologi",
];

function toFolderSlug(name: string): string {
  return (name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function normalizeTitle(v: string): string {
  return (v || "")
    .replace(/\.md$/i, "")
    .replace(/^(farmakologi dasar\/)+/i, "")
    .trim()
    .toLowerCase();
}

export default async function FarmakologiSectionPage({
  params,
}: {
  params: Promise<{ section: string }>;
}) {
  const { section } = await params;
  const decodedSection = decodeURIComponent(section || "");
  const targetSlug = toFolderSlug(decodedSection);

  let lessons: FarmLesson[] = [];
  try {
    const fk = getOrganSystem("farmakologi");
    if (Array.isArray(fk?.lessons)) lessons = fk.lessons;
  } catch {
    lessons = [];
  }

  const isFarmDasar = targetSlug === "farmakologi-dasar";

  const filteredLessons = isFarmDasar
    ? lessons.filter((ls) => {
        if (!ls?.slug) return false;
        const normTitle = normalizeTitle(ls.title || ls.slug);
        const normGroup = (ls.group || "").toLowerCase();
        if (normGroup.includes("pre-postest") || normTitle.includes("pre-postest")) {
          return false;
        }
        return ALLOWED_FARM_DASAR_KEYS.some(
          (k) => normTitle === k || normTitle.includes(k)
        );
      })
    : lessons;

  const folders = new Map<
    string,
    {
      title: string;
      slug: string;
      items: FarmLesson[];
    }
  >();

  for (const ls of filteredLessons) {
    if (!ls?.slug) continue;
    const rawGroup = (ls.group || "Farmakologi Dasar").trim();
    const topTitle = rawGroup.split("/")[0]?.trim() || "Farmakologi Dasar";
    const topSlug = toFolderSlug(topTitle) || "farmakologi-dasar";

    if (!folders.has(topSlug)) {
      folders.set(topSlug, {
        title: topTitle,
        slug: topSlug,
        items: [],
      });
    }
    folders.get(topSlug)!.items.push(ls);
  }

  const matched = folders.get(targetSlug);
  const foldersToRender = matched ? [matched] : Array.from(folders.values());

  const groups: HierarchyCardGroup[] = foldersToRender.map((folder) => {
    const sortedItems = [...folder.items].sort((a, b) => {
      const na = normalizeTitle(a.title || a.slug);
      const nb = normalizeTitle(b.title || b.slug);
      const ia = ALLOWED_FARM_DASAR_KEYS.findIndex((k) => na.includes(k));
      const ib = ALLOWED_FARM_DASAR_KEYS.findIndex((k) => nb.includes(k));
      if (ia !== -1 || ib !== -1) {
        return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
      }
      return (a.title || a.slug).localeCompare(b.title || b.slug, "id");
    });

    return {
      key: folder.slug,
      title: folder.title,
      countLabel: `${sortedItems.length} item`,
      iconKey: "pill",
      subgroups: [
        {
          key: `${folder.slug}-items`,
          title: folder.title,
          href: `/materi/farmakologi/${encodeURIComponent(folder.slug)}`,
          items: sortedItems.map((ls) => ({
            key: ls.slug,
            label: (ls.title || ls.slug).replace(/\.md$/i, ""),
            href: `/materi/farmakologi/${ls.slug}`,
          })),
        },
      ],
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
        <span>{matched ? matched.title : decodedSection}</span>
      </nav>

      <OsceStyleHierarchyGrid groups={groups} ariaLabel="Hierarki Bagian Farmakologi" />
    </div>
  );
}
