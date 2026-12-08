"use client";

import Link from "next/link";
import { useState } from "react";

export interface CatalogSystemCard {
  slug: string;
  name: string;
  lessonCount: number;
  stageTag: "preklinik" | "koas" | "keduanya";
  stageLabel: string;
  focusSummary: string;
}

const STAGE_TABS = [
  { id: "all", label: "Semua" },
  { id: "preklinik", label: "Preklinik" },
  { id: "koas", label: "Klinis & Koas" },
] as const;

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [stageFilter, setStageFilter] = useState<"all" | "preklinik" | "koas">("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = systems.filter((sys) => {
    const matchesStage =
      stageFilter === "all" ||
      sys.stageTag === stageFilter ||
      sys.stageTag === "keduanya";
    const matchesQuery =
      !q ||
      sys.name.toLowerCase().includes(q) ||
      sys.focusSummary.toLowerCase().includes(q) ||
      sys.stageLabel.toLowerCase().includes(q);
    return matchesStage && matchesQuery;
  });

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div
          role="tablist"
          aria-label="Filter tahap studi"
          className="inline-flex w-fit max-w-full items-center gap-1 overflow-x-auto rounded-full p-1"
          style={{ backgroundColor: "var(--dr-surface-soft)" }}
        >
          {STAGE_TABS.map((tab) => {
            const active = stageFilter === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStageFilter(tab.id)}
                className="shrink-0 rounded-full px-4 py-1.5 text-xs font-medium transition-colors sm:text-sm"
                style={{
                  backgroundColor: active ? "var(--dr-surface)" : "transparent",
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="w-full sm:max-w-[480px] sm:flex-1 sm:flex sm:justify-end">
          <label htmlFor="catalog-search" className="sr-only">
            Cari blok atau topik materi
          </label>
          <input
            id="catalog-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Cari blok atau topik…"
            className="w-full max-w-[480px] rounded-xl border px-4 py-2.5 text-sm outline-none transition-colors"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          />
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="dr-card p-8 text-center"
          style={{ borderStyle: "dashed" }}
        >
          <p className="font-editorial text-xl">Tidak ada modul yang cocok.</p>
          <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
            Coba pilih tahap studi lain atau bersihkan kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {filtered.map((sys) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="dr-card group flex min-w-0 flex-col justify-between gap-4 p-6 transition-colors hover:border-[var(--dr-forest)] sm:p-7"
            >
              <div className="space-y-2.5">
                <p className="dr-meta-row dr-tabular">
                  <span>{sys.stageLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span>{sys.lessonCount} submateri</span>
                </p>

                <h2 className="font-editorial text-xl leading-snug sm:text-[22px]">
                  {sys.name}
                </h2>

                <p
                  className="line-clamp-2 text-sm leading-relaxed"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {sys.focusSummary}
                </p>
              </div>

              <span
                className="inline-block w-fit text-sm font-medium transition-opacity group-hover:underline"
                style={{ color: "var(--dr-forest)" }}
              >
                Buka modul
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
