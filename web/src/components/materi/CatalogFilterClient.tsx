"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowLeft, ChevronRight, Search, X } from "lucide-react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import {
  cleanOsceSubtitle,
  clusterSystems,
  formatSubgroupLabel,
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
  { id: "all", label: "Modul Aktif" },
  { id: "osce", label: "OSCE & Keterampilan" },
  { id: "preklinik", label: "Peta Preklinik" },
] as const;

type ViewTabId = (typeof VIEW_TABS)[number]["id"];

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [viewTab, setViewTab] = useState<ViewTabId>("all");
  const [query, setQuery] = useState("");

  // Tab 1: Modul Aktif cluster filter
  const [clusterFilter, setClusterFilter] = useState<string>("all");

  // Tab 2: OSCE Master–Detail state
  const [selectedOsceId, setSelectedOsceId] = useState<string>(
    OSCE_CATEGORIES[0]?.id ?? ""
  );
  const [mobileOsceOpen, setMobileOsceOpen] = useState(false);
  const [osceSubgroupIdx, setOsceSubgroupIdx] = useState<number>(0);

  // Tab 3: Preklinik year switcher
  const [selectedYear, setSelectedYear] = useState<string>(
    PREKLINIK_PHASES[0]?.year ?? "all"
  );

  const q = query.trim().toLowerCase();
  const activeSlugSet = useMemo(
    () => new Set(systems.map((s) => s.slug)),
    [systems]
  );

  // Filtered Modul Aktif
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

  // Filtered OSCE
  const filteredOsce = useMemo(() => {
    return OSCE_CATEGORIES.map((cat) => {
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

      const totalCount =
        directItems.length + subgroups.reduce((sum, sg) => sum + sg.items.length, 0);

      return catMatches
        ? { ...cat, filteredItems: directItems, filteredSubgroups: subgroups, totalCount }
        : null;
    }).filter((item): item is NonNullable<typeof item> => item !== null);
  }, [q]);

  const activeOsce = useMemo(() => {
    if (filteredOsce.length === 0) return null;
    return filteredOsce.find((c) => c.id === selectedOsceId) ?? filteredOsce[0];
  }, [filteredOsce, selectedOsceId]);

  // Filtered Preklinik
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
      {/* Discovery Bar — Clean underline tabs + standardized search */}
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
            const badgeCount =
              tab.id === "all"
                ? filteredSystems.length
                : tab.id === "osce"
                  ? filteredOsce.length
                  : preklinikMatchCount;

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
                className="relative shrink-0 pb-4 text-sm transition-colors focus-visible:outline-none"
                style={{
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                <span>{tab.label}</span>
                <span
                  className="dr-tabular ml-1.5 text-xs"
                  style={{ color: active ? "var(--dr-forest)" : "var(--dr-muted)" }}
                >
                  {badgeCount}
                </span>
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
            Cari modul, blok preklinik, atau stasiun OSCE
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
            placeholder="Cari modul, EKG, anamnesis, lab…"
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

      {/* Cross-tab search helper */}
      {q && (
        <div
          className="flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-2.5 text-xs"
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
                className="dr-tabular rounded-full px-2.5 py-0.5 font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {filteredSystems.length} Modul Aktif
              </button>
            )}
            {viewTab !== "osce" && filteredOsce.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setViewTab("osce");
                  setMobileOsceOpen(false);
                }}
                className="dr-tabular rounded-full px-2.5 py-0.5 font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {filteredOsce.length} Kategori OSCE
              </button>
            )}
            {viewTab !== "preklinik" && preklinikMatchCount > 0 && (
              <button
                type="button"
                onClick={() => setViewTab("preklinik")}
                className="dr-tabular rounded-full px-2.5 py-0.5 font-medium transition-opacity hover:opacity-80"
                style={{
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {preklinikMatchCount} Blok Preklinik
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
      {/* TAB 1: MODUL AKTIF — Clustered Editorial Numbered Index           */}
      {/* ================================================================= */}
      {viewTab === "all" && (
        <div className="space-y-10">
          {!q && systemClusters.length > 1 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              <button
                type="button"
                onClick={() => setClusterFilter("all")}
                className="dr-tabular shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  borderColor:
                    clusterFilter === "all" ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor:
                    clusterFilter === "all" ? "var(--dr-forest)" : "var(--dr-surface)",
                  color:
                    clusterFilter === "all" ? "var(--dr-on-primary)" : "var(--dr-muted)",
                }}
              >
                Semua ({systems.length})
              </button>
              {systemClusters.map((cl) => {
                const active = clusterFilter === cl.id;
                return (
                  <button
                    key={cl.id}
                    type="button"
                    onClick={() => setClusterFilter(cl.id)}
                    className="dr-tabular shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                      color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                    }}
                  >
                    {cl.label} ({cl.items.length})
                  </button>
                );
              })}
            </div>
          )}

          {visibleClusters.length === 0 ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Tidak ada modul yang cocok.</p>
              <p className="max-w-sm text-sm" style={{ color: "var(--dr-muted)" }}>
                Coba bersihkan kata kunci atau cek hasil pada tab OSCE &amp; Keterampilan.
              </p>
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setClusterFilter("all");
                }}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Reset pencarian
              </button>
            </div>
          ) : (
            <div className="space-y-12">
              {visibleClusters.map((cluster) => (
                <section key={cluster.id} className="space-y-3">
                  <div
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-2.5"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    <div>
                      <h2 className="font-editorial text-2xl tracking-tight">
                        {cluster.label}
                      </h2>
                      <p className="text-xs sm:text-sm" style={{ color: "var(--dr-muted)" }}>
                        {cluster.description}
                      </p>
                    </div>
                    <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                      {cluster.items.length} modul
                    </span>
                  </div>

                  <ol className="grid grid-cols-1 md:grid-cols-2 md:gap-x-12">
                    {cluster.items.map((sys, idx) => (
                      <li
                        key={sys.slug}
                        className="border-b"
                        style={{ borderColor: "var(--dr-divider)" }}
                      >
                        <Link
                          href={`/materi/${sys.slug}`}
                          className="group -mx-3 flex items-start gap-4 rounded-xl px-3 py-5 transition-colors hover:bg-[var(--dr-surface-soft)]/55 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--dr-forest)]"
                        >
                          <span
                            className="dr-tabular w-6 shrink-0 pt-1 text-xs font-semibold tracking-wider"
                            style={{ color: "var(--dr-terracotta)" }}
                          >
                            {String(idx + 1).padStart(2, "0")}
                          </span>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex items-baseline justify-between gap-3">
                              <h3 className="font-editorial text-xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)]">
                                {sys.name}
                              </h3>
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
                </section>
              ))}
            </div>
          )}
        </div>
      )}

      {/* ================================================================= */}
      {/* TAB 2: OSCE & KETERAMPILAN — Master–Detail (Zero Wall of Text)    */}
      {/* ================================================================= */}
      {viewTab === "osce" && (
        <>
          {filteredOsce.length === 0 || !activeOsce ? (
            <div className="flex flex-col items-center gap-3 py-16 text-center">
              <BrotyPortrait emotion="thinking" size={64} />
              <p className="font-editorial text-2xl">Tidak ada topik OSCE yang cocok.</p>
              <button
                type="button"
                onClick={() => setQuery("")}
                className="dr-btn-secondary mt-2 rounded-full px-5 py-2 text-xs font-medium"
              >
                Bersihkan pencarian
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-8 lg:grid-cols-12 lg:items-start">
              {/* MASTER LIST (Sidebar on Desktop, Full List on Mobile when closed) */}
              <aside
                aria-label="Daftar kategori OSCE"
                className={`lg:col-span-4 lg:block ${mobileOsceOpen ? "hidden" : "block"}`}
              >
                <p className="mb-3 text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
                  Pilih 1 kategori untuk melihat daftar keterampilan ({filteredOsce.length})
                </p>
                <ul
                  className="divide-y border-y"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  {filteredOsce.map((cat, idx) => {
                    const isSelected = cat.id === activeOsce.id;
                    const hasModule = Boolean(
                      cat.systemSlug && activeSlugSet.has(cat.systemSlug)
                    );
                    return (
                      <li key={cat.id} style={{ borderColor: "var(--dr-divider)" }}>
                        <button
                          type="button"
                          onClick={() => selectOsceCategory(cat.id)}
                          aria-current={isSelected ? "true" : undefined}
                          className="group flex w-full items-center justify-between gap-3 px-3 py-3.5 text-left transition-colors"
                          style={{
                            backgroundColor: isSelected
                              ? "var(--dr-surface-soft)"
                              : "transparent",
                          }}
                        >
                          <div className="flex min-w-0 items-baseline gap-3">
                            <span
                              className="dr-tabular w-5 shrink-0 text-[11px] font-semibold"
                              style={{
                                color: isSelected
                                  ? "var(--dr-forest)"
                                  : "var(--dr-muted)",
                              }}
                            >
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0">
                              <p
                                className="truncate text-sm font-medium leading-snug"
                                style={{
                                  color: isSelected
                                    ? "var(--dr-forest)"
                                    : "var(--dr-ink)",
                                  fontWeight: isSelected ? 600 : 500,
                                }}
                              >
                                {cat.title}
                              </p>
                              <p
                                className="dr-tabular mt-0.5 text-xs"
                                style={{ color: "var(--dr-muted)" }}
                              >
                                {cat.totalCount} topik
                                {hasModule ? " · Modul aktif" : ""}
                              </p>
                            </div>
                          </div>

                          <ChevronRight
                            aria-hidden="true"
                            className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5"
                            style={{
                              color: isSelected
                                ? "var(--dr-forest)"
                                : "var(--dr-muted)",
                            }}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </aside>

              {/* DETAIL PANEL (Right column on Desktop, Focused View on Mobile) */}
              <section
                aria-label={`Detail ${activeOsce.title}`}
                className={`space-y-6 lg:col-span-8 lg:block lg:border-l lg:pl-8 ${
                  mobileOsceOpen ? "block" : "hidden"
                }`}
                style={{ borderColor: "var(--dr-divider)" }}
              >
                {/* Mobile back button */}
                <button
                  type="button"
                  onClick={() => setMobileOsceOpen(false)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium lg:hidden"
                  style={{ color: "var(--dr-forest)" }}
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Semua kategori OSCE</span>
                </button>

                {/* Focused Category Header + Top CTA */}
                <header
                  className="flex flex-col gap-4 border-b pb-5 sm:flex-row sm:items-start sm:justify-between"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <div className="space-y-1">
                    <h2 className="font-editorial text-2xl leading-tight sm:text-3xl">
                      {activeOsce.title}
                    </h2>
                    <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
                      {cleanOsceSubtitle(activeOsce.subtitle)}
                    </p>
                    <p
                      className="dr-tabular pt-0.5 text-xs"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      {activeOsce.totalCount} topik keterampilan
                    </p>
                  </div>

                  {activeOsce.systemSlug && activeSlugSet.has(activeOsce.systemSlug) && (
                    <Link
                      href={`/materi/${activeOsce.systemSlug}`}
                      className="dr-btn-primary inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold sm:text-sm"
                      style={{
                        backgroundColor: "var(--dr-forest)",
                        color: "var(--dr-on-primary)",
                      }}
                    >
                      <span>Buka modul terkait</span>
                      <ChevronRight className="h-4 w-4" aria-hidden="true" />
                    </Link>
                  )}
                </header>

                {/* Subgroup Pills (when category has > 1 subgroup, e.g., Interpretasi Penunjang) */}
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
                          className="dr-tabular rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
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
                          {formatSubgroupLabel(sg.title)} ({sg.items.length})
                        </button>
                      );
                    })}
                    <button
                      type="button"
                      onClick={() => setOsceSubgroupIdx(-1)}
                      className="dr-tabular rounded-full border px-3 py-1.5 text-xs font-medium transition-colors"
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
                      Semua ({activeOsce.totalCount})
                    </button>
                  </div>
                )}

                {/* Vertical Structured Rows (NO dot-separated wall of text) */}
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
                      <div key={sg.title} className="space-y-3">
                        <div className="flex items-baseline justify-between gap-2">
                          <h3 className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--dr-ink)" }}>
                            {cleanOsceSubtitle(sg.title)}
                          </h3>
                          <span
                            className="dr-tabular text-xs"
                            style={{ color: "var(--dr-muted)" }}
                          >
                            {sg.items.length} item
                          </span>
                        </div>

                        <ol
                          className="divide-y border-y"
                          style={{ borderColor: "var(--dr-divider)" }}
                        >
                          {sg.items.map((rawItem, idx) => {
                            const parsed = parseOsceItem(rawItem);
                            return (
                              <li
                                key={`${sg.title}-${idx}`}
                                className="flex items-baseline justify-between gap-4 py-3"
                                style={{ borderColor: "var(--dr-divider)" }}
                              >
                                <div className="flex min-w-0 items-baseline gap-3.5">
                                  <span
                                    className="dr-tabular w-14 shrink-0 text-xs font-semibold"
                                    style={{
                                      color: parsed.code
                                        ? "var(--dr-forest)"
                                        : "var(--dr-muted)",
                                    }}
                                  >
                                    {parsed.code ?? String(idx + 1).padStart(2, "0")}
                                  </span>
                                  <span className="text-sm leading-relaxed sm:text-[15px]">
                                    {parsed.title}
                                  </span>
                                </div>

                                {parsed.badge && (
                                  <span
                                    className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                                    style={{
                                      backgroundColor: "var(--dr-surface-soft)",
                                      color: "var(--dr-terracotta)",
                                    }}
                                  >
                                    {parsed.badge}
                                  </span>
                                )}
                              </li>
                            );
                          })}
                        </ol>
                      </div>
                    ))}
                  </div>
                ) : (
                  <ol
                    className="divide-y border-y"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    {activeOsce.filteredItems.map((rawItem, idx) => {
                      const parsed = parseOsceItem(rawItem);
                      return (
                        <li
                          key={`${activeOsce.id}-${idx}`}
                          className="flex items-baseline justify-between gap-4 py-3"
                          style={{ borderColor: "var(--dr-divider)" }}
                        >
                          <div className="flex min-w-0 items-baseline gap-3.5">
                            <span
                              className="dr-tabular w-14 shrink-0 text-xs font-semibold"
                              style={{
                                color: parsed.code
                                  ? "var(--dr-forest)"
                                  : "var(--dr-muted)",
                              }}
                            >
                              {parsed.code ?? String(idx + 1).padStart(2, "0")}
                            </span>
                            <span className="text-sm leading-relaxed sm:text-[15px]">
                              {parsed.title}
                            </span>
                          </div>

                          {parsed.badge && (
                            <span
                              className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                              style={{
                                backgroundColor: "var(--dr-surface-soft)",
                                color: "var(--dr-terracotta)",
                              }}
                            >
                              {parsed.badge}
                            </span>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                )}
              </section>
            </div>
          )}
        </>
      )}

      {/* ================================================================= */}
      {/* TAB 3: PETA PREKLINIK — Segmented Year Switcher                   */}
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
                    className="dr-tabular shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                    style={{
                      borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                      color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                    }}
                  >
                    {phase.year} ({phase.blocks.length})
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => setSelectedYear("all")}
                className="shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors"
                style={{
                  borderColor:
                    selectedYear === "all" ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor:
                    selectedYear === "all" ? "var(--dr-forest)" : "var(--dr-surface)",
                  color:
                    selectedYear === "all" ? "var(--dr-on-primary)" : "var(--dr-muted)",
                }}
              >
                Semua Tahun
              </button>
            </div>
          )}

          {visiblePhases.length === 0 ? (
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
            <div className="space-y-12">
              {visiblePhases.map((phase) => (
                <section key={phase.year} className="space-y-4">
                  <div
                    className="flex flex-wrap items-baseline justify-between gap-2 border-b pb-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    <div>
                      <p className="dr-eyebrow">{phase.year}</p>
                      <h2 className="font-editorial mt-0.5 text-2xl sm:text-3xl">
                        {phase.title}
                      </h2>
                    </div>
                    <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                      {phase.blocks.length} blok
                    </span>
                  </div>

                  <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                    {phase.summary}
                  </p>

                  <ol className="divide-y border-b" style={{ borderColor: "var(--dr-divider)" }}>
                    {phase.blocks.map((block, idx) => {
                      const hasActive = Boolean(
                        block.systemSlug && activeSlugSet.has(block.systemSlug)
                      );
                      const rowContent = (
                        <div className="flex items-start justify-between gap-4">
                          <div className="flex min-w-0 items-baseline gap-4">
                            <span
                              className="dr-tabular w-6 shrink-0 text-xs font-medium"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {String(idx + 1).padStart(2, "0")}
                            </span>
                            <div className="min-w-0 space-y-1">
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
                          </div>

                          <div className="flex shrink-0 items-center gap-1.5 pt-1 text-xs font-medium">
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
                              <span style={{ color: "var(--dr-muted)" }}>Rencana</span>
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
                            <div className="py-4 opacity-70">{rowContent}</div>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </section>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
