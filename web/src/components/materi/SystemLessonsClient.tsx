"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";

export interface SystemLessonLite {
  slug: string;
  title: string;
  group: string;
  questionCount: number;
  posttestScore?: number | null;
  posttestCorrect?: number | null;
  posttestTotal?: number | null;
  attemptCount?: number;
  isRetake?: boolean;
}

export function SystemLessonsClient({
  systemSlug,
  systemName,
  lessons,
}: {
  systemSlug: string;
  systemName: string;
  lessons: SystemLessonLite[];
}) {
  const [query, setQuery] = useState("");
  const [onlyQuiz, setOnlyQuiz] = useState(false);

  const quizLessonCount = useMemo(
    () => lessons.filter((l) => l.questionCount > 0).length,
    [lessons]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return lessons.filter((ls) => {
      if (onlyQuiz && ls.questionCount === 0) return false;
      if (!q) return true;
      return (
        ls.title.toLowerCase().includes(q) ||
        ls.group.toLowerCase().includes(q)
      );
    });
  }, [lessons, query, onlyQuiz]);

  const groups = useMemo(() => {
    const map = new Map<string, SystemLessonLite[]>();
    for (const ls of filtered) {
      const key = (ls.group || "Materi Utama").trim();
      const list = map.get(key) ?? [];
      list.push(ls);
      map.set(key, list);
    }
    return Array.from(map.entries()).map(([name, items]) => ({ name, items }));
  }, [filtered]);

  const isSearching = query.trim().length > 0 || onlyQuiz;
  const collapseByDefault = groups.length > 4 && !isSearching;
  const showGroupHeadings =
    groups.length > 1 ||
    (groups.length === 1 &&
      groups[0].name.toLowerCase() !== "umum" &&
      groups[0].name.toLowerCase() !== "materi utama" &&
      groups[0].name.toLowerCase() !== systemName.toLowerCase());

  return (
    <div className="space-y-8">
      {/* Zone C: Compact Toolbar */}
      {(lessons.length > 6 || quizLessonCount > 0) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {lessons.length > 6 ? (
            <div className="relative w-full sm:max-w-sm">
              <label htmlFor="system-lesson-search" className="sr-only">
                Cari submateri di {systemName}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
                style={{ color: "var(--dr-muted)" }}
              />
              <input
                id="system-lesson-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Cari di ${systemName}…`}
                className="w-full rounded-xl border py-2.5 pl-10 pr-9 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  aria-label="Bersihkan pencarian"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-full p-1 transition-opacity hover:opacity-80"
                  style={{ color: "var(--dr-muted)" }}
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          ) : (
            <div />
          )}

          {quizLessonCount > 0 && quizLessonCount < lessons.length && (
            <div
              role="tablist"
              aria-label="Filter submateri"
              className="inline-flex w-fit items-center gap-1 rounded-full p-1"
              style={{ backgroundColor: "var(--dr-surface-soft)" }}
            >
              <button
                type="button"
                role="tab"
                aria-selected={!onlyQuiz}
                onClick={() => setOnlyQuiz(false)}
                className="dr-tabular rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: !onlyQuiz ? "var(--dr-surface)" : "transparent",
                  color: !onlyQuiz ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: !onlyQuiz ? 600 : 500,
                }}
              >
                Semua ({lessons.length})
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={onlyQuiz}
                onClick={() => setOnlyQuiz(true)}
                className="dr-tabular rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  backgroundColor: onlyQuiz ? "var(--dr-surface)" : "transparent",
                  color: onlyQuiz ? "var(--dr-forest)" : "var(--dr-muted)",
                  fontWeight: onlyQuiz ? 600 : 500,
                }}
              >
                Dengan Kuis ({quizLessonCount})
              </button>
            </div>
          )}
        </div>
      )}

      {isSearching && (
        <div className="flex items-center justify-between gap-2 text-xs" style={{ color: "var(--dr-muted)" }}>
          <p className="dr-tabular">
            Menampilkan <strong style={{ color: "var(--dr-ink)" }}>{filtered.length}</strong> dari{" "}
            {lessons.length} submateri
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOnlyQuiz(false);
            }}
            className="font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Reset filter
          </button>
        </div>
      )}

      {/* Zone D & E: Structured Subtopic Groups & Rows */}
      {groups.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-2xl">Tidak ada submateri yang cocok.</p>
          <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
            Coba kata kunci lain atau matikan filter kuis.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setOnlyQuiz(false);
            }}
            className="dr-btn-secondary mt-4 rounded-full px-5 py-2 text-xs font-medium"
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="space-y-10">
          {groups.map((grp, grpIdx) => {
            const listContent = (
              <ol
                className="divide-y border-y"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                {grp.items.map((ls, itemIdx) => (
                  <li key={ls.slug} style={{ borderColor: "var(--dr-divider)" }}>
                    <Link
                      href={`/materi/${systemSlug}/${ls.slug}`}
                      className="group -mx-3 flex min-h-[56px] items-center gap-4 rounded-xl px-3 py-3.5 transition-colors hover:bg-[var(--dr-surface-soft)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dr-forest)]"
                    >

                      <div className="min-w-0 flex-1">
                        <h4 className="text-sm font-medium leading-snug transition-colors group-hover:text-[var(--dr-forest)] sm:text-[15.5px]">
                          {ls.title}
                        </h4>
                        <p className="dr-tabular mt-0.5 text-xs sm:hidden" style={{ color: ls.questionCount > 0 ? "var(--dr-forest)" : "var(--dr-muted)" }}>
                          {ls.questionCount > 0 ? `${ls.questionCount} soal pre/posttest` : "Bacaan"}
                        </p>
                      </div>

                      <div className="flex shrink-0 items-center gap-2">
                        {typeof ls.posttestScore === "number" && (
                          <span className="dr-tabular inline-flex items-center gap-1.5 text-xs">
                            <span
                              className="font-semibold"
                              style={{
                                color: ls.posttestScore >= 65 ? "var(--dr-forest)" : "var(--dr-terracotta)",
                              }}
                            >
                              Posttest {ls.posttestScore}%
                              {typeof ls.posttestCorrect === "number" && typeof ls.posttestTotal === "number"
                                ? ` (${ls.posttestCorrect}/${ls.posttestTotal})`
                                : ""}
                            </span>
                            <span
                              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                              style={{
                                backgroundColor: ls.isRetake
                                  ? "rgba(199, 123, 91, 0.14)"
                                  : "var(--dr-surface-soft)",
                                color: ls.isRetake ? "#9a4f32" : "var(--dr-forest)",
                              }}
                            >
                              {ls.isRetake ? "Retake" : "Pertama"}
                            </span>
                          </span>
                        )}
                        <span
                          className="dr-tabular hidden text-xs sm:inline"
                          style={{
                            color: ls.questionCount > 0 ? "var(--dr-forest)" : "var(--dr-muted)",
                          }}
                        >
                          {ls.questionCount > 0 ? `${ls.questionCount} soal` : "Bacaan"}
                        </span>
                      </div>

                      <ChevronRight
                        aria-hidden="true"
                        className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                        style={{ color: "var(--dr-muted)" }}
                      />
                    </Link>
                  </li>
                ))}
              </ol>
            );

            if (collapseByDefault) {
              return (
                <details key={grp.name} open={grpIdx < 2} className="group space-y-3">
                  <summary className="flex cursor-pointer list-none items-baseline justify-between gap-4 py-2">
                    <div className="flex items-baseline gap-3">
                      <h3 className="font-editorial text-xl leading-snug sm:text-2xl">
                        {grp.name}
                      </h3>
                      <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                        {grp.items.length} materi
                      </span>
                    </div>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                      style={{ color: "var(--dr-muted)" }}
                      aria-hidden="true"
                    />
                  </summary>
                  {listContent}
                </details>
              );
            }

            return (
              <section key={grp.name} className="space-y-3">
                {showGroupHeadings && (
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="font-editorial text-xl leading-snug sm:text-2xl">
                      {grp.name}
                    </h3>
                    <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                      {grp.items.length} materi
                    </span>
                  </div>
                )}
                {listContent}
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
