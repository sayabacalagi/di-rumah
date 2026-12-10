"use client";

import Link from "next/link";
import { useState } from "react";
import { ChevronDown, ChevronRight, Search, X } from "lucide-react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { OSCE_CATEGORIES, PREKLINIK_PHASES } from "@/lib/content/curriculum";

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  stageTag: "preklinik" | "koas" | "keduanya";
  stageLabel: string;
  focusSummary: string;
}

const VIEW_TABS = [
  { id: "all", label: "Modul Aktif" },
  { id: "preklinik", label: "Peta Preklinik" },
  { id: "osce", label: "OSCE & Keterampilan" },
] as const;

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [viewTab, setViewTab] = useState<"all" | "preklinik" | "osce">("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const activeSlugSet = new Set(systems.map((s) => s.slug));

  const filteredSystems = systems.filter((sys) => {
    if (!q) return true;
    return (
      sys.name.toLowerCase().includes(q) ||
      sys.focusSummary.toLowerCase().includes(q) ||
      sys.slug.toLowerCase().includes(q)
    );
  });

  const filteredPhases = PREKLINIK_PHASES.map((phase) => ({
    ...phase,
    blocks: phase.blocks.filter(
      (b) =>
        !q ||
        b.name.toLowerCase().includes(q) ||
        b.description.toLowerCase().includes(q) ||
        phase.year.toLowerCase().includes(q)
    ),
  })).filter((phase) => phase.blocks.length > 0);

  const filteredOsce = OSCE_CATEGORIES.map((cat) => {
    const directItems = (cat.items ?? []).filter(
      (it) => !q || it.toLowerCase().includes(q) || cat.title.toLowerCase().includes(q)
    );
    const subgroups = (cat.subgroups ?? [])
      .map((sg) => ({
        ...sg,
        items: sg.items.filter(
          (it) =>
            !q ||
            it.toLowerCase().includes(q) ||
            sg.title.toLowerCase().includes(q) ||
            cat.title.toLowerCase().includes(q)
        ),
      }))
      .filter((sg) => sg.items.length > 0);

    const catMatches =
      !q ||
      cat.title.toLowerCase().includes(q) ||
      cat.subtitle.toLowerCase().includes(q) ||
      directItems.length > 0 ||
      subgroups.length > 0;

    return catMatches ? { ...cat, filteredItems: directItems, filteredSubgroups: subgroups } : null;
  }).filter((item): item is NonNullable<typeof item> => item !== null);

  return (
    <div className="space-y-10">
      {/* Discovery Bar — Single clean row, underline tabs + standardized search */}
      <div
        className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-end lg:justify-between"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div
          role="tablist"
          aria-label="Mode tampilan katalog"
          className="-mb-[17px] flex items-center gap-6 overflow-x-auto"
        >
          {VIEW_TABS.map((tab) => {
            const active = viewTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setViewTab(tab.id)}
                className="relative shrink-0 pb-4 text-sm transition-colors focus-visible:outline-none"
                style={{
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span>{tab.label}</span>
                {tab.id === "all" && (
                  <span
                    className="dr-tabular ml-1.5 text-xs"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    {systems.length}
                  </span>
                )}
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

        <div className="relative w-full lg:max-w-xs">
          <label htmlFor="catalog-search" className="sr-only">
            Cari blok, stasiun OSCE, atau topik
          </label>
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2"
            style={{ color: "var(--dr-muted)" }}
          />
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari modul, blok, atau OSCE…"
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
      </div>

      {/* Active search feedback */}
      {q && (
        <div className="flex items-center justify-between gap-3 text-xs" style={{ color: "var(--dr-muted)" }}>
          <p className="dr-tabular">
            Menampilkan{" "}
            <strong style={{ color: "var(--dr-ink)" }}>
              {viewTab === "all"
                ? `${filteredSystems.length} modul`
                : viewTab === "preklinik"
                  ? `${filteredPhases.reduce((s, p) => s + p.blocks.length, 0)} blok`
                  : `${filteredOsce.length} kategori`}
            </strong>{" "}
            untuk “{query.trim()}”
          </p>
          <button
            type="button"
            onClick={() => setQuery("")}
            className="font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Bersihkan
          </button>
        </div>
      )}

      {/* TAB 1: MODUL AKTIF — Editorial 2-column numbered index (no repetitive card wall) */}
      {viewTab === "all" && (
        <>
          {filteredSystems.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Tidak ada modul yang cocok.</p>
              <p className="max-w-sm text-sm" style={{ color: "var(--dr-muted)" }}>
                Coba bersihkan kata kunci atau pindah ke tab Peta Preklinik dan OSCE &amp; Keterampilan.
              </p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Bersihkan pencarian
              </button>
            </div>
          ) : (
            <ol className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
              {filteredSystems.map((sys, idx) => (
                <li
                  key={sys.slug}
                  className="border-b"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <Link
                    href={`/materi/${sys.slug}`}
                    className="group -mx-3 flex items-start gap-4 rounded-xl px-3 py-5 transition-colors hover:bg-[var(--dr-surface-soft)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dr-forest)] sm:py-6"
                  >
                    <span
                      className="dr-tabular w-7 shrink-0 pt-1 text-xs font-semibold tracking-wider"
                      style={{ color: "var(--dr-terracotta)" }}
                    >
                      {String(idx + 1).padStart(2, "0")}
                    </span>

                    <div className="min-w-0 flex-1 space-y-1.5">
                      <div className="flex items-baseline justify-between gap-3">
                        <h2 className="font-editorial text-xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)] sm:text-[1.4rem]">
                          {sys.name}
                        </h2>
                        <span
                          className="dr-tabular shrink-0 text-xs"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          {sys.lessonCount} materi
                        </span>
                      </div>

                      <p
                        className="line-clamp-2 text-sm leading-relaxed"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        {sys.focusSummary}
                      </p>
                    </div>

                    <ChevronRight
                      aria-hidden="true"
                      className="mt-1.5 h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                      style={{ color: "var(--dr-muted)" }}
                    />
                  </Link>
                </li>
              ))}
            </ol>
          )}
        </>
      )}

      {/* TAB 2: PETA PREKLINIK — Structured academic timeline without card-in-card */}
      {viewTab === "preklinik" && (
        <>
          {filteredPhases.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Tidak ada blok preklinik yang cocok.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Bersihkan pencarian
              </button>
            </div>
          ) : (
            <div className="space-y-14">
              {filteredPhases.map((phase) => (
                <section key={phase.year} className="space-y-4">
                  <div
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    <div>
                      <p className="dr-eyebrow">{phase.year}</p>
                      <h2 className="font-editorial mt-0.5 text-2xl sm:text-3xl">{phase.title}</h2>
                    </div>
                    <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                      {phase.blocks.length} blok
                    </span>
                  </div>

                  <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                    {phase.summary}
                  </p>

                  <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
                    {phase.blocks.map((block) => {
                      const hasActive = Boolean(block.systemSlug && activeSlugSet.has(block.systemSlug));
                      const inner = (
                        <div className="flex items-start justify-between gap-4">
                          <div className="min-w-0 space-y-1">
                            <h3 className="font-editorial text-lg leading-snug sm:text-xl">
                              {block.name}
                            </h3>
                            <p
                              className="line-clamp-2 text-xs leading-relaxed sm:text-sm"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {block.description}
                            </p>
                          </div>
                          <div className="flex shrink-0 items-center gap-1.5 pt-1 text-xs font-medium">
                            {hasActive ? (
                              <>
                                <span style={{ color: "var(--dr-forest)" }}>Aktif</span>
                                <ChevronRight
                                  aria-hidden="true"
                                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                                  style={{ color: "var(--dr-forest)" }}
                                />
                              </>
                            ) : (
                              <span style={{ color: "var(--dr-muted)" }}>Rencana</span>
                            )}
                          </div>
                        </div>
                      );

                      return (
                        <li
                          key={block.name}
                          className="border-b"
                          style={{ borderColor: "var(--dr-divider)" }}
                        >
                          {hasActive && block.systemSlug ? (
                            <Link
                              href={`/materi/${block.systemSlug}`}
                              className="group -mx-3 block rounded-xl px-3 py-4 transition-colors hover:bg-[var(--dr-surface-soft)]/55"
                            >
                              {inner}
                            </Link>
                          ) : (
                            <div className="py-4 opacity-75">{inner}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </>
      )}

      {/* TAB 3: OSCE & KETERAMPILAN — Clean collapsible hairline index */}
      {viewTab === "osce" && (
        <>
          {filteredOsce.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Tidak ada kategori OSCE yang cocok.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Bersihkan pencarian
              </button>
            </div>
          ) : (
            <div className="divide-y border-y" style={{ borderColor: "var(--dr-divider)" }}>
              {filteredOsce.map((cat) => {
                const hasSlug = Boolean(cat.systemSlug && activeSlugSet.has(cat.systemSlug));
                const totalItems =
                  cat.filteredItems.length +
                  cat.filteredSubgroups.reduce((s, sg) => s + sg.items.length, 0);

                return (
                  <details key={cat.id} open={Boolean(q)} className="group py-5">
                    <summary className="flex cursor-pointer list-none items-center justify-between gap-4">
                      <div className="min-w-0">
                        <p className="dr-eyebrow">{cat.subtitle}</p>
                        <h2 className="font-editorial mt-1 text-xl sm:text-2xl">{cat.title}</h2>
                      </div>
                      <div className="flex shrink-0 items-center gap-3">
                        {totalItems > 0 && (
                          <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                            {totalItems} topik
                          </span>
                        )}
                        <ChevronDown
                          aria-hidden="true"
                          className="h-4 w-4 transition-transform duration-200 group-open:rotate-180"
                          style={{ color: "var(--dr-muted)" }}
                        />
                      </div>
                    </summary>

                    <div className="mt-5 space-y-5 pl-0 sm:pl-4">
                      {cat.filteredSubgroups.length > 0 ? (
                        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                          {cat.filteredSubgroups.map((sg) => (
                            <div key={sg.title} className="space-y-1.5">
                              <p className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--dr-ink)" }}>
                                {sg.title}
                              </p>
                              <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                                {sg.items.join(" · ")}
                              </p>
                            </div>
                          ))}
                        </div>
                      ) : (
                        <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                          {cat.filteredItems.join(" · ")}
                        </p>
                      )}

                      {hasSlug && cat.systemSlug && (
                        <div>
                          <Link
                            href={`/materi/${cat.systemSlug}`}
                            className="inline-flex items-center gap-1 text-sm font-medium hover:underline"
                            style={{ color: "var(--dr-forest)" }}
                          >
                            <span>Buka modul terkait</span>
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          </Link>
                        </div>
                      )}
                    </div>
                  </details>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );
}
