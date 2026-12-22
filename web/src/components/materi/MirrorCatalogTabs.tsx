"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type PillarRoot = "FARMAKOLOGI" | "MATERI" | "OSCE" | "PENELITIAN";

export interface MirrorBranchCard {
  root: PillarRoot;
  name: string;
  slug: string;
  route: string;
  mdCount?: number;
  quizCount?: number;
}

const TABS: Array<{ key: PillarRoot; label: string }> = [
  { key: "MATERI", label: "Materi" },
  { key: "FARMAKOLOGI", label: "Farmakologi" },
  { key: "OSCE", label: "OSCE" },
  { key: "PENELITIAN", label: "Penelitian" },
];

export function MirrorCatalogTabs({ branches }: { branches: MirrorBranchCard[] }) {
  const [activeTab, setActiveTab] = useState<PillarRoot>(() => TABS.find((t) => branches.some((b) => b.root === t.key))?.key ?? "MATERI");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map: Record<PillarRoot, number> = {
      MATERI: 0,
      FARMAKOLOGI: 0,
      OSCE: 0,
      PENELITIAN: 0,
    };
    for (const b of branches) map[b.root] += 1;
    return map;
  }, [branches]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return branches.filter((b) => {
      if (b.root !== activeTab) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.route.toLowerCase().includes(q);
    });
  }, [branches, activeTab, query]);

  return (
    <div className="space-y-6">
      <div
        className="flex flex-col gap-3 pb-4 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderBottom: "1px solid var(--dr-border)" }}
      >
        <div role="tablist" aria-label="Pilar Direktori" className="flex flex-wrap gap-2">
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium transition"
                style={{
                  borderRadius: "var(--dr-radius-pill)",
                  backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                  color: active ? "var(--dr-on-primary)" : "var(--dr-ink)",
                  border: `1px solid ${active ? "var(--dr-forest)" : "var(--dr-border)"}`,
                }}
              >
                <span>{t.label}</span>
                <span
                  className="px-2 py-0.5 text-xs"
                  style={{
                    borderRadius: "var(--dr-radius-pill)",
                    backgroundColor: active ? "rgba(250, 248, 243, 0.18)" : "var(--dr-surface-soft)",
                    color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                  }}
                >
                  {counts[t.key]}
                </span>
              </button>
            );
          })}
        </div>

        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={`Cari di ${activeTab.toLowerCase()}...`}
          className="w-full px-4 py-2 text-sm outline-none sm:w-64"
          style={{
            borderRadius: "var(--dr-radius-pill)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-ink)",
            border: "1px solid var(--dr-border)",
          }}
        />
      </div>

      {filtered.length === 0 ? (
        <div
          className="p-8 text-center text-sm"
          style={{
            borderRadius: "var(--dr-radius-card)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-muted)",
            border: "1px solid var(--dr-border)",
          }}
        >
          Tidak ada folder yang cocok pada tab {activeTab}.
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <Link
              key={`${b.root}:${b.slug}`}
              href={b.route}
              className="p-5 transition"
              style={{
                borderRadius: "var(--dr-radius-card)",
                backgroundColor: "var(--dr-surface)",
                border: "1px solid var(--dr-border)",
              }}
            >
              <div
                className="text-xs font-medium uppercase"
                style={{ color: b.root === "FARMAKOLOGI" ? "var(--dr-terracotta)" : "var(--dr-forest)" }}
              >
                {b.root}
              </div>
              <div className="mt-1 text-base font-medium" style={{ color: "var(--dr-ink)" }}>
                {b.name}
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
