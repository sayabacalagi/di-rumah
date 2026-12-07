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

export function CatalogFilterClient({ systems }: { systems: CatalogSystemCard[] }) {
  const [stageFilter, setStageFilter] = useState<"all" | "preklinik" | "koas">("all");
  const [query, setQuery] = useState("");

  const q = query.trim().toLowerCase();
  const filtered = systems.filter((sys, index) => {
    const matchesStage =
      stageFilter === "all" ||
      sys.stageTag === stageFilter ||
      sys.stageTag === "keduanya";
    const matchesQuery =
      !q ||
      sys.name.toLowerCase().includes(q) ||
      sys.focusSummary.toLowerCase().includes(q) ||
      String(index + 1).padStart(2, "0").includes(q);
    return matchesStage && matchesQuery;
  });

  return (
    <div className="space-y-5">
      <div
        className="flex flex-col gap-3 rounded-2xl border p-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: "all", label: "Semua Tahap" },
              { id: "preklinik", label: "Preklinik" },
              { id: "koas", label: "Klinis & Koas" },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStageFilter(tab.id)}
              className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: stageFilter === tab.id ? "var(--dr-forest)" : "var(--dr-paper)",
                color: stageFilter === tab.id ? "var(--dr-on-primary)" : "var(--dr-muted)",
              }}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Cari blok atau topik..."
          aria-label="Cari blok atau topik materi"
          className="w-full rounded-xl border px-3.5 py-2 text-xs outline-none sm:w-60"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        />
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Tidak ada blok yang cocok dengan filter ini.</p>
          <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
            Coba reset filter tahap studi atau bersihkan kata kunci pencarian.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {filtered.map((sys) => {
            const globalIndex = systems.findIndex((item) => item.slug === sys.slug);
            return (
              <Link
                key={sys.slug}
                href={`/materi/${sys.slug}`}
                className="group flex flex-col justify-between rounded-2xl border p-5 transition-colors hover:border-emerald-700/50"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold" style={{ color: "var(--dr-terracotta)" }}>
                      {String(globalIndex + 1).padStart(2, "0")}
                    </span>

                    <div className="flex items-center gap-1.5">
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-bold"
                        style={{
                          backgroundColor:
                            sys.stageTag === "koas"
                              ? "rgba(199,123,91,0.16)"
                              : "var(--dr-surface-soft)",
                          color:
                            sys.stageTag === "koas"
                              ? "var(--dr-terracotta)"
                              : "var(--dr-forest)",
                        }}
                      >
                        {sys.stageLabel}
                      </span>
                      <span
                        className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                        style={{
                          backgroundColor: "var(--dr-paper)",
                          color: "var(--dr-muted)",
                        }}
                      >
                        {sys.lessonCount} Submateri
                      </span>
                    </div>
                  </div>

                  <h2 className="font-editorial mt-3 text-xl">{sys.name}</h2>
                  <p className="mt-1 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                    {sys.focusSummary}
                  </p>
                </div>

                <p className="mt-4 text-xs font-semibold" style={{ color: "var(--dr-forest)" }}>
                  Buka modul →
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
