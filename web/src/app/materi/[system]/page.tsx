import Link from "next/link";
import { notFound } from "next/navigation";
import { BookOpen } from "lucide-react";
import {
  OsceStyleHierarchyGrid,
  type HierarchyCardGroup,
} from "@/components/materi/OsceStyleHierarchyGrid";
import { getOrganSystem } from "@/lib/content/obsidian";

export const dynamic = "force-dynamic";

function splitGroup(raw: string): { main: string; sub: string } {
  const parts = (raw || "")
    .split("/")
    .map((s) => s.trim())
    .filter(Boolean);
  if (parts.length === 0) return { main: "Konsep Dasar", sub: "Daftar Topik" };
  if (parts.length === 1) return { main: parts[0], sub: "Daftar Topik" };
  return { main: parts[0], sub: parts.slice(1).join(" · ") };
}

export default async function SystemDetailPage({
  params,
}: {
  params: Promise<{ system: string }>;
}) {
  const { system } = await params;
  const sys = getOrganSystem(system);
  if (!sys) notFound();

  const displaySystemName =
    sys.slug === "basic-science" || sys.name === "Konsep — Basic Science" ? "Konsep" : sys.name;

  const grouped = new Map<
    string,
    Map<string, Array<{ slug: string; title: string; questionCount: number }>>
  >();

  for (const ls of sys.lessons ?? []) {
    const { main, sub } = splitGroup(ls.group);
    if (!grouped.has(main)) grouped.set(main, new Map());
    const subMap = grouped.get(main)!;
    const list = subMap.get(sub) ?? [];
    list.push({
      slug: ls.slug,
      title: ls.title,
      questionCount: ls.questionCount ?? 0,
    });
    subMap.set(sub, list);
  }

  let groups: HierarchyCardGroup[] = Array.from(grouped.entries()).map(([mainTitle, subMap], i) => {
    const subgroups = Array.from(subMap.entries()).map(([subTitle, items], j) => ({
      key: `${sys.slug}-${i}-${j}`,
      title: subTitle,
      items: items.map((it) => ({
        key: it.slug,
        label: it.title,
        href: `/materi/${sys.slug}/${it.slug}`,
        meta: it.questionCount > 0 ? `${it.questionCount} soal` : undefined,
      })),
    }));
    const total = subgroups.reduce((acc, s) => acc + s.items.length, 0);
    return {
      key: `${sys.slug}-grp-${i}`,
      title: mainTitle,
      countLabel: `${total} item`,
      iconKey: "book",
      subgroups,
    };
  });

  if (groups.length === 0) {
    groups = [
      {
        key: `${sys.slug}-empty`,
        title: displaySystemName,
        countLabel: "0 item",
        iconKey: "book",
        subgroups: [
          {
            key: `${sys.slug}-empty-sub`,
            title: "Submateri",
            items: [
              {
                key: "kembali-materi",
                label: "Kembali ke daftar materi",
                href: "/materi",
              },
            ],
          },
        ],
      },
    ];
  }

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <nav aria-label="Breadcrumb" className="dr-meta-row pt-1">
        <Link
          href="/materi"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          Materi
        </Link>
        <span aria-hidden="true">/</span>
        <span>{displaySystemName}</span>
      </nav>

      <OsceStyleHierarchyGrid
        groups={groups}
        ariaLabel={`Hierarki materi ${displaySystemName}`}
      />
    </div>
  );
}
