"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ChevronDown } from "lucide-react";

export interface SystemLessonLite {
  slug: string;
  title: string;
  group: string;
  questionCount: number;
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
    <div className="space-y-6">
      {/* Kontrol pencarian & filter kuis (tampil jika submateri > 6 atau ada kuis) */}
      {(lessons.length > 6 || quizLessonCount > 0) && (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          {lessons.length > 6 ? (
            <div className="w-full sm:max-w-sm">
              <label htmlFor="system-lesson-search" className="sr-only">
                Cari submateri di {systemName}
              </label>
              <input
                id="system-lesson-search"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={`Cari di ${systemName} (${lessons.length} submateri)…`}
                className="w-full rounded-full border px-4 py-2 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
              />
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
                className="dr-tabular rounded-full px-3.5 py-1 text-xs font-medium transition-colors"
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
                className="dr-tabular rounded-full px-3.5 py-1 text-xs font-medium transition-colors"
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

      {groups.length === 0 ? (
        <div className="border-t py-12 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Tidak ada submateri yang cocok.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Coba kata kunci lain atau matikan filter kuis.
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {groups.map((grp, idx) => {
            const listContent = (
              <ul className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
                {grp.items.map((ls) => (
                  <li key={ls.slug}>
                    <Link
                      href={`/materi/${systemSlug}/${ls.slug}`}
                      className="group flex items-center justify-between gap-4 px-5 py-3.5 transition-colors hover:bg-[var(--dr-surface-soft)] sm:px-6"
                    >
                      <div className="min-w-0 space-y-0.5">
                        <h4 className="text-sm font-medium leading-snug group-hover:underline sm:text-base">
                          {ls.title}
                        </h4>
                        <p className="dr-meta-row dr-tabular">
                          {ls.questionCount > 0 ? (
                            <span style={{ color: "var(--dr-forest)" }}>
                              {ls.questionCount} soal pre/posttest
                            </span>
                          ) : (
                            <span>Catatan materi</span>
                          )}
                        </p>
                      </div>

                      <span
                        className="shrink-0 text-xs font-medium sm:text-sm"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        Buka
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            );

            if (collapseByDefault) {
              return (
                <details
                  key={grp.name}
                  open={idx < 2}
                  className="dr-card group overflow-hidden"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 sm:px-6">
                    <div className="min-w-0">
                      <h3 className="font-editorial text-lg leading-snug sm:text-xl">
                        {grp.name}
                      </h3>
                      <p className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                        {grp.items.length} submateri
                      </p>
                    </div>
                    <ChevronDown
                      className="h-4 w-4 shrink-0 transition-transform duration-200 group-open:rotate-180"
                      style={{ color: "var(--dr-muted)" }}
                      aria-hidden="true"
                    />
                  </summary>
                  <div className="border-t" style={{ borderColor: "var(--dr-divider)" }}>
                    {listContent}
                  </div>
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
                <div className="dr-card overflow-hidden">{listContent}</div>
              </section>
            );
          })}
        </div>
      )}
    </div>
  );
}
