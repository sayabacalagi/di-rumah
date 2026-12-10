"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Search, X } from "lucide-react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import {
  clusterSystems,
  formatSubgroupLabel,
  getCleanOsceCopy,
  parseOsceItem,
} from "@/lib/content/catalogFormat";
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
  { id: "all", label: "Modul" },
  { id: "osce", label: "OSCE" },
  { id: "preklinik", label: "Preklinik" },
] as const;

type ViewTabId = (typeof VIEW_TABS)[number]["id"];

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [viewTab, setViewTab] = useState<ViewTabId>("all");
  const [query, setQuery] = useState("");

  const [clusterFilter, setClusterFilter] = useState<string>("all");
  const [selectedOsceId, setSelectedOsceId] = useState<string>(
    OSCE_CATEGORIES[0]?.id ?? ""
  );
  const [mobileOsceOpen, setMobileOsceOpen] = useState(false);
  const [osceSubgroupIdx, setOsceSubgroupIdx] = useState<number>(0);
  const [selectedYear, setSelectedYear] = useState<string>(
    PREKLINIK_PHASES[0]?.year ?? "all"
  );

  const q = query.trim().toLowerCase();
  const activeSlugSet = useMemo(
    () => new Set(systems.map((s) => s.slug)),
    [systems]
  );

  const filteredSystems = useMemo(() => {
    if (!q) return systems;
    return systems.filter(
      (sys) =>
        sys.name.toLowerCase().includes(q) ||
        sys.focusSummary.toLowerCase().includes(q) ||
        sys.slug.toLowerCase().includes(q)
    );
  }, [systems, q]);

  const systemClusters = useMemo(
    () => clusterSystems(filteredSystems),
    [filteredSystems]
  );

  const visibleClusters = useMemo(() => {
    if (clusterFilter === "all" || q) return systemClusters;
    return systemClusters.filter((c) => c.id === clusterFilter);
  }, [systemClusters, clusterFilter, q]);

  const filteredOsce = useMemo(() => {
    return OSCE_CATEGORIES.map((cat) => {
      const clean = getCleanOsceCopy(cat.title, cat.subtitle);
      const directItems = (cat.items ?? []).filter(
        (it) =>
          !q ||
          it.toLowerCase().includes(q) ||
          clean.title.toLowerCase().includes(q)
      );
      const subgroups = (cat.subgroups ?? [])
        .map((sg) => ({
          ...sg,
          items: sg.items.filter(
            (it) =>
              !q ||
              it.toLowerCase().includes(q) ||
              sg.title.toLowerCase().includes(q) ||
              clean.title.toLowerCase().includes(q)
          ),
        }))
        .filter((sg) => sg.items.length > 0);

      const catMatches =
        !q ||
        clean.title.toLowerCase().includes(q) ||
        clean.subtitle.toLowerCase().includes(q) ||
        directItems.length > 0 ||
        subgroups.length > 0;

      const totalCount =
        directItems.length +
        subgroups.reduce((sum, sg) => sum + sg.items.length, 0);

      return catMatches
        ? {
            ...cat,
            cleanTitle: clean.title,
            cleanSubtitle: clean.subtitle,
            filteredItems: directItems,
            filteredSubgroups: subgroups,
            totalCount,
          }
        : null;
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [q]);

  const activeOsce = useMemo(() => {
    if (filteredOsce.length === 0) return null;
    return filteredOsce.find((c) => c.id === selectedOsceId) ?? filteredOsce[0];
  }, [filteredOsce, selectedOsceId]);

  const filteredPhases = useMemo(() => {
    return PREKLINIK_PHASES.map((phase) => ({
      ...phase,
      blocks: phase.blocks.filter(
        (b) =>
          !q ||
          b.name.toLowerCase().includes(q) ||
          b.description.toLowerCase().includes(q) ||
          phase.year.toLowerCase().includes(q)
      ),
    })).filter((phase) => phase.blocks.length > 0);
  }, [q]);

  const visiblePhases = useMemo(() => {
    if (q || selectedYear === "all") return filteredPhases;
    const match = filteredPhases.filter((p) => p.year === selectedYear);
    return match.length > 0 ? match : filteredPhases;
  }, [filteredPhases, selectedYear, q]);

  const preklinikMatchCount = useMemo(
    () => filteredPhases.reduce((s, p) => s + p.blocks.length, 0),
    [filteredPhases]
  );

  function selectOsceCategory(id: string) {
    setSelectedOsceId(id);
    setOsceSubgroupIdx(0);
    setMobileOsceOpen(true);
  }

  return (
    <div className="space-y-8">
      {/* Top Bar — Minimal segmented tabs + clean search */}
      <div
        className="flex flex-col gap-4 border-b pb-4 lg:flex-row lg:items-end lg:justify-between"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div
          role="tablist"
          aria-label="Mode tampilan katalog"
          className="-mb-[17px] flex items-center gap-7 overflow-x-auto"
        >
          {VIEW_TABS.map((tab) => {
            const active = viewTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setViewTab(tab.id);
                  setMobileOsceOpen(false);
                }}
                className="relative shrink-0 pb-4 text-sm tracking-tight transition-colors focus-visible:outline-none"
                style={{
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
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
            Cari materi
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
            placeholder="Cari materi…"
            className="w-full rounded-full border py-2 pl-10 pr-9 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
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

      {/* Cross-tab search jump */}
      {q && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-4 py-2.5 text-xs"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-muted)",
          }}
        >
          <div className="flex flex-wrap items-center gap-2">
            <span>Hasil untuk “{query.trim()}”:</span>
            {viewTab !== "all" && filteredSystems.length > 0 && (
              <button
                type="button"
                onClick={() => setViewTab("all")}
                className="dr-tabular rounded-full px-2.5 py-0.5 font-medium"
                style={{
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {filteredSystems.length} Modul
              </button>
            )}
            {viewTab !== "osce" && filteredOsce.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setViewTab("osce");
                  setMobileOsceOpen(false);
                }}
                className="dr-tabular rounded-full px-2.5 py-0.5 font-medium"
                style={{
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {filteredOsce.length} OSCE
              </button>
            )}
            {viewTab !== "preklinik" && preklinikMatchCount > 0 && (
              <button
                type="button"
                onClick={() => setViewTab("preklinik")}
                className="dr-tabular rounded-full px-2.5 py-0.5 font-medium"
                style={{
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {preklinikMatchCount} Preklinik
              </button>
            )}
          </div>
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

      {/* ================================================================= */}
      {/* TAB 1: MODUL                                                      */}
      {/* ================================================================= */}
      {viewTab === "all" && (
        <div className="space-y-10">
          {!q && systemClusters.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setClusterFilter("all")}
                className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors"
                style={{
                  borderColor:
                    clusterFilter === "all" ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor:
                    clusterFilter === "all" ? "var(--dr-forest)" : "var(--dr-surface)",
                  color:
                    clusterFilter === "all" ? "var(--dr-on-primary)" : "var(--dr-muted)",
                }}
              >
                Semua
              </button>
              {systemClusters.map((cl) => {
                const active = clusterFilter === cl.id;
                return (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => setClusterFilter(cl.id)}
                    className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                      color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                    }}
                  >
                    {cl.label}
                  </button>
                );
              })}
            </div>
          )}

          {visibleClusters.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Tidak ditemukan.</p>
              <p className="max-w-sm text-sm" style={{ color: "var(--dr-muted)" }}>
                Coba kata kunci lain atau bersihkan pencarian.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setClusterFilter("all");
                }}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Reset
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {visibleClusters.map((cluster) => (
                <section key={cluster.id} className="space-y-3">
                  <div
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    <div>
                      <h2 className="font-editorial text-2xl tracking-tight">
                        {cluster.label}
                      </h2>
                      <p className="mt-0.5 text-sm" style={{ color: "var(--dr-muted)" }}>
                        {cluster.description}
                      </p>
                    </div>
                  </div>

                  <ul className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
                    {cluster.items.map((sys) => (
                      <li
                        key={sys.slug}
                        className="border-b"
                        style={{ borderColor: "var(--dr-divider)" }}
                      >
                        <Link
                          href={`/materi/${sys.slug}`}
                          className="group -mx-3 flex items-center justify-between gap-4 rounded-xl px-3 py-4 transition-colors hover:bg-[var(--dr-surface-soft)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dr-forest)]"
                        >
                          <div className="min-w-0 flex-1 space-y-0.5">
                            <div className="flex items-baseline justify-between gap-3">
                              <h3 className="font-editorial text-xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)]">
                                {sys.name}
                              </h3>
                              <span
                                className="dr-tabular shrink-0 text-xs"
                                style={{ color: "var(--dr-muted)" }}
                              >
                                {sys.lessonCount}
                              </span>
                            </div>
                            <p
                              className="line-clamp-1 text-sm"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {sys.focusSummary}
                            </p>
                          </div>

                          <ChevronRight
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                            style={{ color: "var(--dr-muted)" }}
                          />
                        </Link>
                      </li>
                    ))}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: OSCE — Apple-Clean Master–Detail (No Codes, No Numbers)    */}
      {/* ================================================================= */}
      {viewTab === "osce" && (
        <>
          {filteredOsce.length === 0 || !activeOsce ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Topik tidak ditemukan.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Bersihkan
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              {/* MASTER LIST */}
              <aside
                aria-label="Kategori OSCE"
                className={`lg:col-span-4 lg:block ${mobileOsceOpen ? "hidden" : "block"}`}
              >
                <ul className="space-y-1">
                  {filteredOsce.map((cat) => {
                    const isSelected = cat.id === activeOsce.id;
                    return (
                      <li key={cat.id}>
                        <button
                          type="button"
                          onClick={() => selectOsceCategory(cat.id)}
                          aria-current={isSelected ? "true" : undefined}
                          className="group flex w-full items-center justify-between gap-3 rounded-xl px-3.5 py-3 text-left transition-colors"
                          style={{
                            backgroundColor: isSelected
                              ? "var(--dr-surface-soft)"
                              : "transparent",
                          }}
                        >
                          <div className="min-w-0">
                            <p
                              className="truncate text-sm tracking-tight"
                              style={{
                                color: isSelected
                                  ? "var(--dr-forest)"
                                  : "var(--dr-ink)",
                                fontWeight: isSelected ? 600 : 500,
                              }}
                            >
                              {cat.cleanTitle}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5">
                            <span
                              className="dr-tabular text-xs"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {cat.totalCount}
                            </span>
                            <ChevronRight
                              aria-hidden="true"
                              className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                              style={{
                                color: isSelected
                                  ? "var(--dr-forest)"
                                  : "var(--dr-muted)",
                              }}
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              {/* DETAIL PANEL */}
              <section
                aria-label={activeOsce.cleanTitle}
                className={`space-y-6 lg:col-span-8 lg:block lg:border-l lg:pl-10 ${
                  mobileOsceOpen ? "block" : "hidden"
                }`}
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <button
                  type="button"
                  onClick={() => setMobileOsceOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium lg:hidden"
                  style={{ color: "var(--dr-forest)" }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>OSCE</span>
                </button>

                <header
                  className="flex flex-col gap-4 border-b pb-6 sm:flex-row sm:items-end sm:justify-between"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <div className="space-y-1.5">
                    <h2 className="font-editorial text-3xl leading-tight tracking-tight">
                      {activeOsce.cleanTitle}
                    </h2>
                    <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                      {activeOsce.cleanSubtitle}
                    </p>
                  </div>

                  {activeOsce.systemSlug && activeSlugSet.has(activeOsce.systemSlug) && (
                    <Link
                      href={`/materi/${activeOsce.systemSlug}`}
                      className="dr-btn-primary inline-flex shrink-0 items-center justify-center gap-1 rounded-full px-5 py-2 text-xs font-semibold sm:text-sm"
                      style={{
                        backgroundColor: "var(--dr-forest)",
                        color: "var(--dr-on-primary)",
                      }}
                    >
                      <span>Buka modul</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </header>

                {/* Subgroup Pills */}
                {activeOsce.filteredSubgroups.length > 1 && !q && (
                  <div className="flex flex-wrap gap-1.5">
                    {activeOsce.filteredSubgroups.map((sg, idx) => {
                      const safeIdx =
                        osceSubgroupIdx < activeOsce.filteredSubgroups.length
                          ? osceSubgroupIdx
                          : 0;
                      const active = idx === safeIdx;
                      return (
                        <button
                          key={sg.title}
                          type="button"
                          onClick={() => setOsceSubgroupIdx(idx)}
                          className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                          style={{
                            borderColor: active
                              ? "var(--dr-forest)"
                              : "var(--dr-border)",
                            backgroundColor: active
                              ? "var(--dr-forest)"
                              : "var(--dr-surface)",
                            color: active
                              ? "var(--dr-on-primary)"
                              : "var(--dr-muted)",
                          }}
                        >
                          {formatSubgroupLabel(sg.title)}
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setOsceSubgroupIdx(-1)}
                      className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                      style={{
                        borderColor:
                          osceSubgroupIdx === -1
                            ? "var(--dr-forest)"
                            : "var(--dr-border)",
                        backgroundColor:
                          osceSubgroupIdx === -1
                            ? "var(--dr-forest)"
                            : "var(--dr-surface)",
                        color:
                          osceSubgroupIdx === -1
                            ? "var(--dr-on-primary)"
                            : "var(--dr-muted)",
                      }}
                    >
                      Semua
                    </button>
                  </div>
                )}

                {/* Clean Vertical List — No AN1/PE1/Numbers */}
                {activeOsce.filteredSubgroups.length > 0 ? (
                  <div className="space-y-8">
                    {(q || osceSubgroupIdx === -1
                      ? activeOsce.filteredSubgroups
                      : [
                          activeOsce.filteredSubgroups[
                            osceSubgroupIdx < activeOsce.filteredSubgroups.length &&
                            osceSubgroupIdx >= 0
                              ? osceSubgroupIdx
                              : 0
                          ],
                        ]
                    ).map((sg) => (
                      <div key={sg.title} className="space-y-2.5">
                        <h3
                          className="text-xs font-semibold tracking-wide"
                          style={{ color: "var(--dr-muted)" }}
                        >
                          {formatSubgroupLabel(sg.title)}
                        </h3>

                        <ul
                          className="divide-y border-t"
                          style={{ borderColor: "var(--dr-divider)" }}
                        >
                          {sg.items.map((rawItem, idx) => {
                            const parsed = parseOsceItem(rawItem);
                            return (
                              <li
                                key={`${sg.title}-${idx}`}
                                className="flex items-baseline justify-between gap-4 py-3.5"
                                style={{ borderColor: "var(--dr-divider)" }}
                              >
                                <span className="text-[15px] leading-relaxed">
                                  {parsed.title}
                                </span>

                                {parsed.badge && (
                                  <span
                                    className="shrink-0 text-xs"
                                    style={{ color: "var(--dr-muted)" }}
                                  >
                                    {parsed.badge}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ul
                    className="divide-y"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    {activeOsce.filteredItems.map((rawItem, idx) => {
                      const parsed = parseOsceItem(rawItem);
                      return (
                        <li
                          key={`${activeOsce.id}-${idx}`}
                          className="flex items-baseline justify-between gap-4 py-3.5"
                          style={{ borderColor: "var(--dr-divider)" }}
                        >
                          <span className="text-[15px] leading-relaxed">
                            {parsed.title}
                          </span>

                          {parsed.badge && (
                            <span
                              className="shrink-0 text-xs"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {parsed.badge}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 3: PREKLINIK                                                  */}
      {/* ================================================================= */}
      {viewTab === "preklinik" && (
        <div className="space-y-8">
          {!q && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {PREKLINIK_PHASES.map((phase) => {
                const active = selectedYear === phase.year;
                return (
                  <button
                    key={phase.year}
                    type="button"
                    onClick={() => setSelectedYear(phase.year)}
                    className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                      color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                    }}
                  >
                    {phase.year}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedYear("all")}
                className="shrink-0 rounded-full border px-4 py-1.5 text-xs font-medium transition-colors"
                style={{
                  borderColor:
                    selectedYear === "all" ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor:
                    selectedYear === "all" ? "var(--dr-forest)" : "var(--dr-surface)",
                  color:
                    selectedYear === "all" ? "var(--dr-on-primary)" : "var(--dr-muted)",
                }}
              >
                Semua
              </button>
            </div>
          )}

          {visiblePhases.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Blok tidak ditemukan.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Bersihkan
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {visiblePhases.map((phase) => (
                <section key={phase.year} className="space-y-4">
                  <div
                    className="space-y-1 border-b pb-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    <p className="dr-eyebrow">{phase.year}</p>
                    <h2 className="font-editorial text-2xl sm:text-3xl">
                      {phase.title}
                    </h2>
                    <p
                      className="max-w-2xl text-sm leading-relaxed"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      {phase.summary}
                    </p>
                  </div>

                  <ul className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
                    {phase.blocks.map((block) => {
                      const hasActive = Boolean(
                        block.systemSlug && activeSlugSet.has(block.systemSlug)
                      );
                      const rowContent = (
                        <div className="flex items-center justify-between gap-4">
                          <div className="min-w-0 space-y-0.5">
                            <h3 className="font-editorial text-lg leading-snug sm:text-xl">
                              {block.name}
                            </h3>
                            <p
                              className="text-xs leading-relaxed sm:text-sm"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {block.description}
                            </p>
                          </div>

                          <div className="flex shrink-0 items-center gap-1 text-xs font-medium">
                            {hasActive ? (
                              <>
                                <span style={{ color: "var(--dr-forest)" }}>Buka</span>
                                <ChevronRight
                                  aria-hidden="true"
                                  className="h-4 w-4 transition-transform group-hover:translate-x-0.5"
                                  style={{ color: "var(--dr-forest)" }}
                                />
                              </>
                            ) : (
                              <span style={{ color: "var(--dr-muted)" }}>Segera</span>
                            )}
                          </div>
                        </div>
                      );

                      return (
                        <li
                          key={block.name}
                          style={{ borderColor: "var(--dr-divider)" }}
                        >
                          {hasActive && block.systemSlug ? (
                            <Link
                              href={`/materi/${block.systemSlug}`}
                              className="group -mx-3 block rounded-xl px-3 py-4 transition-colors hover:bg-[var(--dr-surface-soft)]/55"
                            >
                              {rowContent}
                            </Link>
                          ) : (
                            <div className="py-4 opacity-60">{rowContent}</div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
