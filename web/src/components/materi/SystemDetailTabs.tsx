"use client";

import { sanitizeLessonHtml } from "./LessonRunner";

import Link from "next/link";
import { useState } from "react";
import { ChevronRight } from "lucide-react";

export interface SystemLessonGroup {
  name: string;
  items: Array<{
    slug: string;
    title: string;
    group: string;
    questionCount: number;
  }>;
}

export function SystemDetailTabs({
  systemSlug,
  groups,
  showGroupHeadings,
  totalLessons,
  landingHtml,
}: {
  systemSlug: string;
  groups: SystemLessonGroup[];
  showGroupHeadings: boolean;
  totalLessons: number;
  landingHtml: string | null;
}) {
  const [tab, setTab] = useState<"submateri" | "pengantar">("submateri");
  const hasLanding = Boolean(landingHtml && landingHtml.trim().length > 0);

  return (
    <div className="space-y-10">
      {hasLanding && (
        <div
          role="tablist"
          aria-label="Bagian modul"
          className="flex items-center gap-6 border-b"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {(
            [
              { id: "submateri", label: `Submateri (${totalLessons})` },
              { id: "pengantar", label: "Pengantar & SKDI" },
            ] as const
          ).map((item) => {
            const active = tab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(item.id)}
                className="relative pb-3 text-sm transition-colors"
                style={{
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {item.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                  />
                )}
              </button>
            );
          })}
        </div>
      )}

      {tab === "submateri" || !hasLanding ? (
        <div className="space-y-12">
          {groups.map((grp) => (
            <section key={grp.name} className="space-y-4">
              {showGroupHeadings && (
                <h2 className="font-editorial text-2xl leading-snug">{grp.name}</h2>
              )}

              <ul
                className="divide-y border-t"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                {grp.items.map((ls) => (
                  <li key={ls.slug} style={{ borderColor: "var(--dr-divider)" }}>
                    <Link
                      href={`/materi/${systemSlug}/${ls.slug}`}
                      className="group flex items-center justify-between gap-4 py-4 transition-opacity hover:opacity-80"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="text-base font-medium leading-snug group-hover:underline">
                          {ls.title}
                        </h3>
                        <p className="dr-meta-row dr-tabular">
                          {!showGroupHeadings && ls.group && (
                            <>
                              <span>{ls.group}</span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>
                            {ls.questionCount > 0 ? `${ls.questionCount} soal` : "Bacaan"}
                          </span>
                        </p>
                      </div>

                      <ChevronRight
                        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                        style={{ color: "var(--dr-muted)" }}
                        aria-hidden="true"
                      />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : (
        <article
          className="dr-article-content dr-landing-editorial pb-6"
          dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(sanitizeLessonHtml(landingHtml ?? "")) }}
        />
      )}
    </div>
  );
}
