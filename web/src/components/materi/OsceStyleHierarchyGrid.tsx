"use client";

import Link from "next/link";
import { BookOpen, FolderTree, Pill } from "lucide-react";

export type HierarchyIconKey = "book" | "pill" | "folder";

export interface HierarchySubgroupBlock {
  key: string;
  title: string;
  href?: string;
  items: {
    key: string;
    label: string;
    href: string;
    badge?: string;
    meta?: string;
  }[];
}

export interface HierarchyCardGroup {
  key: string;
  title: string;
  countLabel: string;
  iconKey?: HierarchyIconKey;
  subgroups: HierarchySubgroupBlock[];
}

function resolveIcon(iconKey?: HierarchyIconKey) {
  if (iconKey === "pill") return Pill;
  if (iconKey === "book") return BookOpen;
  return FolderTree;
}

export function OsceStyleHierarchyGrid({
  groups,
  ariaLabel = "Daftar kelompok materi",
}: {
  groups: HierarchyCardGroup[];
  ariaLabel?: string;
}) {
  if (groups.length === 0) return null;

  return (
    <section aria-label={ariaLabel} className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
      {groups.map((grp) => {
        const Icon = resolveIcon(grp.iconKey);
        return (
          <article
            key={grp.key}
            className="flex flex-col justify-between rounded-xl border p-5"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="space-y-4">
              <div
                className="flex items-start justify-between gap-3 border-b pb-3"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface-soft)",
                      color: "var(--dr-forest)",
                    }}
                    aria-hidden="true"
                  >
                    <Icon className="h-4 w-4" strokeWidth={1.6} />
                  </span>
                  <h2 className="font-editorial pt-0.5 text-lg leading-snug">{grp.title}</h2>
                </div>
                <span className="dr-tabular shrink-0 text-xs" style={{ color: "var(--dr-muted)" }}>
                  {grp.countLabel}
                </span>
              </div>

              <div className="space-y-3.5">
                {grp.subgroups.map((sub) => (
                  <div key={sub.key} className="space-y-1.5">
                    {sub.href ? (
                      <Link
                        href={sub.href}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide uppercase hover:underline"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        <span>{sub.title}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    ) : (
                      <p
                        className="text-xs font-semibold tracking-wide uppercase"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        {sub.title}
                      </p>
                    )}

                    <ul className="space-y-1">
                      {sub.items.map((item) => (
                        <li key={item.key}>
                          <Link
                            href={item.href}
                            className="group flex items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-sm transition"
                            style={{
                              backgroundColor: "var(--dr-paper)",
                              color: "var(--dr-ink)",
                            }}
                          >
                            <span className="truncate group-hover:underline">{item.label}</span>
                            <span
                              className="dr-tabular shrink-0 text-[11px]"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {item.badge ? `${item.badge} · ` : ""}
                              {item.meta ? `${item.meta} · ` : ""}→
                            </span>
                          </Link>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            </div>
          </article>
        );
      })}
    </section>
  );
}
