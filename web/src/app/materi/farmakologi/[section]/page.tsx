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
  return (name || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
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

  const folders = new Map<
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
    const parts = (ls.group || "Lainnya")
      .split("/")
      .map((p) => p.trim())
      .filter(Boolean);
    const topTitle = parts[0] || "Lainnya";
    const topSlug = toFolderSlug(topTitle) || "lainnya";

    if (!folders.has(topSlug)) {
      folders.set(topSlug, {
        title: topTitle,
        slug: topSlug,
        direct: [],
        subgroups: new Map(),
      });
    }

    const bucket = folders.get(topSlug)!;
    if (parts.length <= 1) {
      bucket.direct.push(ls);
    } else {
      const subTitle = parts.slice(1).join(" / ");
      const arr = bucket.subgroups.get(subTitle) ?? [];
      arr.push(ls);
      bucket.subgroups.set(subTitle, arr);
    }
  }

  const matched = folders.get(targetSlug);
  const foldersToRender = matched ? [matched] : Array.from(folders.values());

  const groups: HierarchyCardGroup[] = foldersToRender.map((folder) => {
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
      const sortedSub = [...subLessons].sort((a, b) =>
        (a.title || a.slug).localeCompare(b.title || b.slug, "id")
      );
      subgroups.push({
        key: `${folder.slug}-${toFolderSlug(subTitle)}`,
        title: subTitle,
        href: `/materi/farmakologi/${encodeURIComponent(folder.slug)}`,
        items: sortedSub.map((ls) => ({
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
