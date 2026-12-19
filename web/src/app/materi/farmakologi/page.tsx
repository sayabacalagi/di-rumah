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

function toFolderSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export default function FarmakologiPage() {
  let lessons: FarmLesson[] = [];
  try {
    const fk = getOrganSystem("farmakologi");
    if (Array.isArray(fk?.lessons)) lessons = fk.lessons;
  } catch {
    lessons = [];
  }

  const topFolders = new Map<
    string,
    {
      title: string;
      slug: string;
      direct: FarmLesson[];
      subgroups: Map<string, FarmLesson[]>;
    }
  >();

  for (const ls of lessons) {
    if (!ls?.slug) continue;
    const rawGroup = (ls.group || "Lainnya").trim();
    const parts = rawGroup.split("/").map((p) => p.trim()).filter(Boolean);
    const topTitle = parts[0] || "Lainnya";
    const topSlug = toFolderSlug(topTitle) || "lainnya";

    if (!topFolders.has(topSlug)) {
      topFolders.set(topSlug, {
        title: topTitle,
        slug: topSlug,
        direct: [],
        subgroups: new Map(),
      });
    }

    const bucket = topFolders.get(topSlug)!;
    if (parts.length <= 1) {
      bucket.direct.push(ls);
    } else {
      const subTitle = parts.slice(1).join(" / ");
      const list = bucket.subgroups.get(subTitle) ?? [];
      list.push(ls);
      bucket.subgroups.set(subTitle, list);
    }
  }

  const preferredOrder = [
    "farmakologi-dasar",
    "materi-farmakologi",
    "penulisan-resep",
    "symptomp-s",
  ];

  const sortedFolders = Array.from(topFolders.values()).sort((a, b) => {
    const ia = preferredOrder.indexOf(a.slug);
    const ib = preferredOrder.indexOf(b.slug);
    if (ia !== -1 || ib !== -1) {
      return (ia === -1 ? 999 : ia) - (ib === -1 ? 999 : ib);
    }
    return a.title.localeCompare(b.title, "id");
  });

  const groups: HierarchyCardGroup[] = sortedFolders.map((folder) => {
    const subgroups: HierarchyCardGroup["subgroups"] = [];

    if (folder.direct.length > 0) {
      const sortedDirect = [...folder.direct].sort((a, b) =>
        (a.title || a.slug).localeCompare(b.title || b.slug, "id")
      );
      subgroups.push({
        key: `${folder.slug}-direct`,
        title: folder.title,
        href: `/materi/farmakologi/${encodeURIComponent(folder.slug)}`,
        items: sortedDirect.map((ls) => ({
          key: ls.slug,
          label: ls.title || ls.slug,
          href: `/materi/farmakologi/${ls.slug}`,
        })),
      });
    }

    const sortedSubs = Array.from(folder.subgroups.entries()).sort((a, b) =>
      a[0].localeCompare(b[0], "id")
    );
    for (const [subTitle, subLessons] of sortedSubs) {
      const sortedSubLessons = [...subLessons].sort((a, b) =>
        (a.title || a.slug).localeCompare(b.title || b.slug, "id")
      );
      subgroups.push({
        key: `${folder.slug}-${toFolderSlug(subTitle)}`,
        title: subTitle,
        href: `/materi/farmakologi/${encodeURIComponent(folder.slug)}`,
        items: sortedSubLessons.map((ls) => ({
          key: ls.slug,
          label: ls.title || ls.slug,
          href: `/materi/farmakologi/${ls.slug}`,
        })),
      });
    }

    const total =
      folder.direct.length +
      Array.from(folder.subgroups.values()).reduce((acc, arr) => acc + arr.length, 0);

    return {
      key: folder.slug,
      title: folder.title,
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
        <span>Farmakologi</span>
      </nav>

      <OsceStyleHierarchyGrid groups={groups} ariaLabel="Hierarki Farmakologi" />
    </div>
  );
}
