"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type PillarKey = "materi" | "osce" | "penelitian";

export interface CatalogSubgroup {
  name: string;
  count: number;
}

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  pillar: PillarKey;
  sublabel?: string;
  stageTag?: string;
  stageLabel?: string;
  focusSummary: string;
  subgroups?: CatalogSubgroup[];
}

interface Props {
  systems: CatalogSystemCard[];
}

const TABS: { key: PillarKey; label: string; desc: string }[] = [
  {
    key: "materi",
    label: "Materi",
    desc: "Konsep Basic Science & 17 sistem penyakit SKDI (Preklinik, Koas, hingga PPDS).",
  },
  {
    key: "osce",
    label: "OSCE",
    desc: "Keterampilan klinis, anamnesis, pemeriksaan fisik, prosedur, interpretasi penunjang, dan stasiun koas.",
  },
  {
    key: "penelitian",
    label: "Penelitian",
    desc: "Evidence-Based Medicine (PICO), metodologi penelitian, biostatistik, dan penulisan ilmiah.",
  },
];

export function CatalogFilterClient({ systems }: Props) {
  const [activeTab, setActiveTab] = useState<PillarKey>("materi");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const c: Record<PillarKey, { modules: number; lessons: number }> = {
      materi: { modules: 0, lessons: 0 },
      osce: { modules: 0, lessons: 0 },
      penelitian: { modules: 0, lessons: 0 },
    };
    for (const s of systems) {
      c[s.pillar].modules += 1;
      c[s.pillar].lessons += s.lessonCount;
    }
    return c;
  }, [systems]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return systems.filter((s) => {
      if (s.pillar !== activeTab) return false;
      if (!q) return true;
      if (s.name.toLowerCase().includes(q) || s.focusSummary.toLowerCase().includes(q)) {
        return true;
      }
      return Boolean(s.subgroups?.some((g) => g.name.toLowerCase().includes(q)));
    });
  }, [systems, activeTab, query]);

  const activeTabInfo = TABS.find((t) => t.key === activeTab)!;

  return (
    <div className="space-y-8">
      {/* Bar 3 Tab Pilar + Pencarian */}
      <div className="flex flex-col gap-4 border-b border-black/10 pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div role="tablist" aria-label="Pilar Katalog" className="flex flex-wrap gap-2">
          {TABS.map((tab) => {
            const isActive = activeTab === tab.key;
            const totalSub = counts[tab.key].lessons;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveTab(tab.key)}
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  isActive
                    ? "border-transparent text-white shadow-sm"
                    : "border-black/15 bg-transparent hover:border-black/30"
                }`}
                style={
                  isActive
                    ? { backgroundColor: "var(--dr-forest, #1f5c4d)" }
                    : { color: "var(--dr-ink, inherit)" }
                }
              >
                <span>{tab.label}</span>
                <span
                  className={`dr-tabular rounded-full px-2 py-0.5 text-xs ${
                    isActive ? "bg-white/20 text-white" : "bg-black/5"
                  }`}
                >
                  {totalSub}
                </span>
              </button>
            );
          })}
        </div>

        <div className="w-full sm:w-64">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari di ${activeTabInfo.label}...`}
            className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40"
          />
        </div>
      </div>

      {/* Ringkasan Pilar Aktif */}
      <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
        {activeTabInfo.desc}
      </p>

      {/* Daftar Kartu */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-black/10 p-8 text-center text-sm" style={{ color: "var(--dr-muted)" }}>
          Tidak ada modul yang cocok dengan pencarian &ldquo;{query}&rdquo; pada tab{" "}
          <strong>{activeTabInfo.label}</strong>.
        </div>
      ) : activeTab === "materi" ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((sys) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="group flex flex-col justify-between rounded-xl border border-black/10 p-5 transition hover:border-black/30"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--dr-forest, #1f5c4d)" }}
                  >
                    {sys.sublabel ?? "SKDI"}
                  </span>
                  <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                    {sys.lessonCount} submateri
                  </span>
                </div>
                <h2 className="font-editorial text-xl leading-snug group-hover:underline">
                  {sys.name}
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  {sys.focusSummary}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-black/5 pt-3 text-xs font-medium">
                <span>Buka modul</span>
                <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                  →
                </span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="space-y-6">
          {filtered.map((sys) => (
            <div key={sys.slug} className="space-y-5">
              <Link
                href={`/materi/${sys.slug}`}
                className="group flex flex-col justify-between gap-4 rounded-xl border border-black/15 p-6 transition hover:border-black/35 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5">
                  <p
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--dr-forest, #1f5c4d)" }}
                  >
                    Pilar {activeTabInfo.label}
                  </p>
                  <h2 className="font-editorial text-2xl leading-tight group-hover:underline">
                    {sys.name}
                  </h2>
                  <p className="max-w-2xl text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                    {sys.focusSummary}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-3 text-sm font-medium">
                  <span className="dr-tabular rounded-full border border-black/15 px-3 py-1 text-xs">
                    {sys.lessonCount} submateri
                  </span>
                  <span aria-hidden="true" className="transition-transform group-hover:translate-x-0.5">
                    Buka semua →
                  </span>
                </div>
              </Link>

              {sys.subgroups && sys.subgroups.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {sys.subgroups
                    .filter((g) => !query.trim() || g.name.toLowerCase().includes(query.trim().toLowerCase()))
                    .map((g) => (
                      <Link
                        key={g.name}
                        href={`/materi/${sys.slug}`}
                        className="group flex items-center justify-between rounded-xl border border-black/10 px-4 py-3.5 transition hover:border-black/30"
                      >
                        <span className="text-sm font-medium group-hover:underline">{g.name}</span>
                        <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                          {g.count} materi →
                        </span>
                      </Link>
                    ))}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
