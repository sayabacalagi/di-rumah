"use client";

import Link from "next/link";
import { useMemo, useState } from "react";

export type PillarRoot = "FARMAKOLOGI" | "MATERI" | "OSCE" | "PENELITIAN";

export interface MirrorBranchCard {
  root: PillarRoot;
  name: string;
  slug: string;
  route: string;
  mdCount: number;
  quizCount: number;
}

const TABS: Array<{ key: PillarRoot; label: string }> = [
  { key: "MATERI", label: "Materi" },
  { key: "FARMAKOLOGI", label: "Farmakologi" },
  { key: "OSCE", label: "OSCE" },
  { key: "PENELITIAN", label: "Penelitian" },
];

export function MirrorCatalogTabs({ branches }: { branches: MirrorBranchCard[] }) {
  const [activeTab, setActiveTab] = useState<PillarRoot>("MATERI");
  const [query, setQuery] = useState("");

  const counts = useMemo(() => {
    const map: Record<PillarRoot, number> = {
      MATERI: 0,
      FARMAKOLOGI: 0,
      OSCE: 0,
      PENELITIAN: 0,
    };
    for (const b of branches) {
      map[b.root] += 1;
    }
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
      <div className="flex flex-col gap-3 border-b pb-4 sm:flex-row sm:items-center sm:justify-between">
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
                className={`inline-flex items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition ${
                  active ? "border-black bg-black text-white" : "border-black/15 hover:border-black/40"
                }`}
              >
                <span>{t.label}</span>
                <span className="rounded-full bg-black/10 px-2 py-0.5 text-xs">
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
          className="w-full rounded-full border border-black/15 px-4 py-2 text-sm outline-none sm:w-64"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border p-8 text-center text-sm opacity-75">
          Tidak ada folder yang cocok pada tab {activeTab}.
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b) => (
            <Link
              key={`${b.root}:${b.slug}`}
              href={b.route}
              className="rounded-xl border p-5 transition hover:border-black/40"
            >
              <div className="text-xs uppercase opacity-60">{b.root}</div>
              <div className="mt-1 text-base font-medium">{b.name}</div>
              <div className="mt-2 text-xs opacity-65">
                {b.mdCount} MD · {b.quizCount} Pre/Postest
              </div>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
