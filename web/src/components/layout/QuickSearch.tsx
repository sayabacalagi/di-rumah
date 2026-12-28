"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowRight, BookOpen, Clock, Search, X } from "lucide-react";

interface SearchLesson {
  fullSlug: string;
  title: string;
  group: string;
  systemName: string;
  questionCount: number;
}

interface RawCatalogSystem {
  slug: string;
  name: string;
  lessons: Array<{
    fullSlug: string;
    title: string;
    group: string;
    systemName: string;
    questionCount: number;
  }>;
}

interface LastLessonRecord {
  fullSlug: string;
  title: string;
  systemName: string;
  group: string;
}

const LAST_LESSON_KEY = "dirumah_last_lesson_v1";

function readLastLesson(): LastLessonRecord | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(LAST_LESSON_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<LastLessonRecord>;
    if (parsed?.fullSlug && parsed?.title) {
      return {
        fullSlug: parsed.fullSlug,
        title: parsed.title,
        systemName: parsed.systemName ?? "Materi",
        group: parsed.group ?? "",
      };
    }
  } catch {
    // Abaikan jika localStorage tidak tersedia
  }
  return null;
}

export function QuickSearch() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SearchLesson[]>([]);
  const [loading, setLoading] = useState(false);
  const [lastLesson, setLastLesson] = useState<LastLessonRecord | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);

  function openSearch() {
    setLastLesson(readLastLesson());
    setOpen(true);
    if (items.length === 0 && !loading) {
      setLoading(true);
      import("@/generated/catalog-index.json")
        .then((mod) => {
          const systems = (mod.default ?? mod) as unknown as RawCatalogSystem[];
          const flat: SearchLesson[] = [];
          for (const sys of systems) {
            if (sys.slug === "osce-keterampilan-klinis") continue;
            for (const l of sys.lessons ?? []) {
              if ((l.questionCount ?? 0) > 0) {
                flat.push({
                  fullSlug: l.fullSlug,
                  title: l.title,
                  group: l.group,
                  systemName: l.systemName || sys.name,
                  questionCount: l.questionCount,
                });
              }
            }
          }
          setItems(flat);
        })
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (open) {
          setOpen(false);
        } else {
          openSearch();
        }
      } else if (e.key === "Escape" && open) {
        e.preventDefault();
        setOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  useEffect(() => {
    if (!open) return;
    const timer = window.setTimeout(() => inputRef.current?.focus(), 30);

    const onOutsidePointer = (e: PointerEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onOutsidePointer, true);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener("pointerdown", onOutsidePointer, true);
    };
  }, [open]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return items.slice(0, 6);
    const terms = q.split(/\s+/).filter(Boolean);
    return items
      .filter((item) => {
        const hay = `${item.title} ${item.group} ${item.systemName} ${item.fullSlug}`.toLowerCase();
        return terms.every((t) => hay.includes(t));
      })
      .slice(0, 12);
  }, [items, query]);

  function handleNavigate(href: string) {
    setOpen(false);
    setQuery("");
    router.push(href);
  }

  const modal =
    open && typeof document !== "undefined"
      ? createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Pencarian cepat materi"
            onClick={(e) => {
              if (e.target === e.currentTarget) setOpen(false);
            }}
            className="dr-anim-backdrop fixed inset-0 z-[90] flex items-start justify-center bg-black/55 px-3 pt-4 backdrop-blur-xs sm:px-4 sm:pt-16"
            style={{ paddingBottom: "max(1rem, env(safe-area-inset-bottom))" }}
          >
            <div
              ref={panelRef}
              onClick={(e) => e.stopPropagation()}
              className="dr-anim-modal flex max-h-[82dvh] w-full max-w-lg flex-col overflow-hidden rounded-2xl border shadow-2xl"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (results[0]) {
                    handleNavigate(`/materi/${results[0].fullSlug}`);
                  }
                }}
                className="flex items-center gap-2.5 border-b px-3.5 py-3"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <Search className="h-4 w-4 shrink-0" style={{ color: "var(--dr-muted)" }} />
                <input
                  ref={inputRef}
                  type="search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari EKG, foto toraks, anamnesis, OSCE…"
                  enterKeyHint="search"
                  autoComplete="off"
                  autoCorrect="off"
                  spellCheck={false}
                  className="min-w-0 flex-1 bg-transparent text-base outline-none sm:text-sm"
                  style={{ color: "var(--dr-ink)" }}
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => {
                      setQuery("");
                      inputRef.current?.focus();
                    }}
                    aria-label="Hapus kata kunci"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-full"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border px-3 text-xs font-medium transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[34px] sm:px-2.5"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                    color: "var(--dr-muted)",
                  }}
                >
                  Tutup
                </button>
              </form>

              <div className="flex-1 overflow-y-auto overscroll-contain p-2.5">
                {!query.trim() && lastLesson && (
                  <div className="mb-3">
                    <p
                      className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      Lanjutkan Belajar
                    </p>
                    <Link
                      href={`/materi/${lastLesson.fullSlug}`}
                      onClick={() => setOpen(false)}
                      className="flex min-h-[52px] items-center justify-between gap-3 rounded-xl border px-3 py-2.5 transition-colors active:scale-[0.99]"
                      style={{
                        borderColor: "var(--dr-forest)",
                        backgroundColor: "var(--dr-surface-soft)",
                      }}
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <Clock className="h-4 w-4 shrink-0" style={{ color: "var(--dr-forest)" }} />
                        <div className="min-w-0">
                          <p
                            className="truncate text-sm font-semibold"
                            style={{ color: "var(--dr-ink)" }}
                          >
                            {lastLesson.title}
                          </p>
                          <p className="truncate text-xs" style={{ color: "var(--dr-muted)" }}>
                            {lastLesson.systemName}
                            {lastLesson.group ? ` · ${lastLesson.group}` : ""}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className="h-4 w-4 shrink-0"
                        style={{ color: "var(--dr-forest)" }}
                      />
                    </Link>
                  </div>
                )}

                <p
                  className="mb-1.5 px-2 text-[11px] font-semibold uppercase tracking-wider"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {query.trim() ? `Hasil (${results.length})` : "Materi Populer"}
                </p>

                {loading && items.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs" style={{ color: "var(--dr-muted)" }}>
                    Memuat indeks materi…
                  </p>
                ) : results.length === 0 ? (
                  <p className="px-2 py-6 text-center text-xs" style={{ color: "var(--dr-muted)" }}>
                    Tidak ada materi yang cocok dengan &ldquo;{query}&rdquo;.
                  </p>
                ) : (
                  <ul className="space-y-1">
                    {results.map((item) => (
                      <li key={item.fullSlug}>
                        <Link
                          href={`/materi/${item.fullSlug}`}
                          onClick={() => {
                            setOpen(false);
                            setQuery("");
                          }}
                          className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl px-3 py-2 transition-colors hover:bg-[var(--dr-surface-soft)] active:scale-[0.99]"
                        >
                          <div className="flex min-w-0 items-center gap-2.5">
                            <BookOpen
                              className="h-4 w-4 shrink-0"
                              style={{ color: "var(--dr-forest)" }}
                            />
                            <div className="min-w-0">
                              <p
                                className="truncate text-sm font-medium"
                                style={{ color: "var(--dr-ink)" }}
                              >
                                {item.title}
                              </p>
                              <p className="truncate text-xs" style={{ color: "var(--dr-muted)" }}>
                                {item.systemName}
                                {item.group ? ` · ${item.group}` : ""} · {item.questionCount} soal
                              </p>
                            </div>
                          </div>
                          <ArrowRight
                            className="h-3.5 w-3.5 shrink-0 opacity-60"
                            style={{ color: "var(--dr-muted)" }}
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>,
          document.body
        )
      : null;

  return (
    <>
      <button
        type="button"
        onClick={openSearch}
        aria-label="Cari materi cepat"
        title="Cari materi (⌘K)"
        className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center whitespace-nowrap rounded-full border transition-colors hover:opacity-80 active:scale-95 sm:w-auto sm:gap-2 sm:px-3"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
          color: "var(--dr-muted)",
        }}
      >
        <Search className="h-4 w-4 shrink-0" style={{ color: "var(--dr-ink)" }} />
        <span className="hidden whitespace-nowrap text-xs sm:inline">Cari materi…</span>
        <kbd
          className="hidden shrink-0 rounded border px-1.5 py-0.5 font-sans text-[10px] font-medium md:inline"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-paper)",
          }}
        >
          ⌘K
        </kbd>
      </button>
      {modal}
    </>
  );
}
