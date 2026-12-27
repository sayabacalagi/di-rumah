"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { ArrowUpRight, BookOpen, FlaskConical, Pill, Stethoscope } from "lucide-react";

export type PillarRoot = "FARMAKOLOGI" | "MATERI" | "OSCE" | "PENELITIAN";

export interface MirrorBranchCard {
  root: PillarRoot;
  name: string;
  slug: string;
  route: string;
  mdCount?: number;
  quizCount?: number;
}

const TABS: Array<{ key: PillarRoot; label: string; icon: typeof BookOpen }> = [
  { key: "MATERI", label: "Materi", icon: BookOpen },
  { key: "FARMAKOLOGI", label: "Farmakologi", icon: Pill },
  { key: "OSCE", label: "OSCE", icon: Stethoscope },
  { key: "PENELITIAN", label: "Penelitian", icon: FlaskConical },
];

export function MirrorCatalogTabs({ branches }: { branches: MirrorBranchCard[] }) {
  const [activeTab, setActiveTab] = useState<PillarRoot>(
    () => TABS.find((t) => branches.some((b) => b.root === t.key))?.key ?? "MATERI"
  );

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

  const filtered = useMemo(
    () => branches.filter((b) => b.root === activeTab),
    [branches, activeTab]
  );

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
            const TabIcon = t.icon;
            return (
              <button
                key={t.key}
                type="button"
                role="tab"
                aria-selected={active}
                aria-label={`${t.label} (${counts[t.key]})`}
                title={`${t.label} (${counts[t.key]})`}
                onClick={() => setActiveTab(t.key)}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center gap-2 p-0 text-sm font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-auto sm:min-h-[38px] sm:w-auto sm:px-4 sm:py-2"
                style={{
                  borderRadius: "var(--dr-radius-pill)",
                  backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                  color: active ? "var(--dr-on-primary)" : "var(--dr-ink)",
                  border: `1px solid ${active ? "var(--dr-forest)" : "var(--dr-border)"}`,
                  boxShadow: active ? "0 6px 18px -10px rgba(37, 76, 67, 0.55)" : "none",
                }}
              >
                <TabIcon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">{t.label}</span>
                <span
                  className="dr-tabular hidden px-2 py-0.5 text-[11px] font-semibold sm:inline"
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
      </div>

      {filtered.length === 0 ? (
        <div
          className="rounded-2xl border p-8 text-center text-sm"
          style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
        >
          Belum ada modul pada pilar ini.
        </div>
      ) : (
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((item, idx) => (
            <Link
              key={item.route}
              href={item.route}
              className="group relative flex min-h-[124px] flex-col justify-between overflow-hidden p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[var(--dr-forest)] hover:shadow-[0_14px_32px_-18px_rgba(37,76,67,0.28)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none motion-reduce:hover:translate-y-0"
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
                  style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
                  aria-hidden="true"
                >
                  <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 motion-reduce:transform-none" strokeWidth={1.75} />
                </span>
              </div>
              <h2
                className="font-editorial mt-5 text-xl leading-snug tracking-tight transition-colors group-hover:text-[var(--dr-forest)]"
                style={{ color: "var(--dr-ink)" }}
              >
                {item.name}
              </h2>
            </Link>
          ))}
        </section>
      )}
    </div>
  );
}
