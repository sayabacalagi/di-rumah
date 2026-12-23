"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, Search, X } from "lucide-react";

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
  const [activeTab, setActiveTab] = useState<PillarRoot>(
    () => TABS.find((t) => branches.some((b) => b.root === t.key))?.key ?? "MATERI"
  );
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

  const activeLabel = TABS.find((t) => t.key === activeTab)?.label ?? "Materi";

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return branches.filter((b) => {
      if (b.root !== activeTab) return false;
      if (!q) return true;
      return b.name.toLowerCase().includes(q) || b.route.toLowerCase().includes(q);
    });
  }, [branches, activeTab, query]);

  return (
    <div className="space-y-8">
      <div
        className="flex flex-col gap-4 pb-5 sm:flex-row sm:items-center sm:justify-between"
        style={{ borderBottom: "1px solid var(--dr-border)" }}
      >
        <div
          role="tablist"
          aria-label="Pilar Direktori"
          className="flex flex-wrap items-center gap-2"
        >
          {TABS.map((t) => {
            const active = activeTab === t.key;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveTab(t.key)}
                className="inline-flex cursor-pointer items-center gap-2 px-4 py-2 text-sm font-medium transition-all duration-200"
                style={{
                  borderRadius: "var(--dr-radius-pill)",
                  backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                  color: active ? "var(--dr-on-primary)" : "var(--dr-ink)",
                  border: `1px solid ${active ? "var(--dr-forest)" : "var(--dr-border)"}`,
                  boxShadow: active ? "0 6px 18px -10px rgba(37, 76, 67, 0.55)" : "none",
                }}
              >
                <span>{t.label}</span>
                <span
                  className="dr-tabular px-2 py-0.5 text-[11px] font-semibold"
                  style={{
                    borderRadius: "var(--dr-radius-pill)",
                    backgroundColor: active
                      ? "rgba(250, 248, 243, 0.18)"
                      : "var(--dr-surface-soft)",
                    color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                  }}
                >
                  {counts[t.key]}
                </span>
              </button>
            );
          })}
        </div>

        <div className="relative w-full sm:w-72">
          <Search
            className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2"
            style={{ color: "var(--dr-muted)" }}
            strokeWidth={1.75}
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={`Cari di ${activeLabel}...`}
            className="w-full py-2.5 pr-9 pl-10 text-sm outline-none transition-colors focus:border-[var(--dr-forest)]"
            style={{
              borderRadius: "var(--dr-radius-pill)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
              border: "1px solid var(--dr-border)",
            }}
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label="Hapus pencarian"
              className="absolute top-1/2 right-3 -translate-y-1/2 rounded-full p-0.5 transition-opacity hover:opacity-100"
              style={{ color: "var(--dr-muted)" }}
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div
          className="px-6 py-14 text-center text-sm"
          style={{
            borderRadius: "var(--dr-radius-card)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-muted)",
            border: "1px dashed var(--dr-border)",
          }}
        >
          Tidak ada topik yang cocok pada tab{" "}
          <span className="font-semibold" style={{ color: "var(--dr-ink)" }}>
            {activeLabel}
          </span>
          .
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((b, idx) => (
            <Link
              key={`${b.root}:${b.slug}`}
              href={b.route}
              className="group relative flex min-h-[124px] flex-col justify-between overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--dr-forest)] hover:shadow-[0_14px_32px_-18px_rgba(37,76,67,0.28)]"
              style={{
                borderRadius: "var(--dr-radius-card)",
                backgroundColor: "var(--dr-surface)",
                border: "1px solid var(--dr-border)",
              }}
            >
              <div className="flex items-center justify-between">
                <span
                  className="dr-tabular text-[11px] font-medium tracking-[0.14em]"
                  style={{ color: "var(--dr-muted)", opacity: 0.7 }}
                >
                  {String(idx + 1).padStart(2, "0")}
                </span>
                <span
                  className="flex h-8 w-8 items-center justify-center rounded-full border transition-all duration-200 group-hover:border-[var(--dr-forest)] group-hover:bg-[var(--dr-forest)] group-hover:text-[var(--dr-on-primary)]"
                  style={{
                    borderColor: "var(--dr-border)",
                    color: "var(--dr-muted)",
                  }}
                  aria-hidden="true"
                >
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                </span>
              </div>

              <h2
                className="font-editorial mt-5 text-xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)]"
                style={{ color: "var(--dr-ink)" }}
              >
                {b.name}
              </h2>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
