"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  BookOpen,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  Microscope,
  Shield,
  Stethoscope,
  Users,
  type LucideIcon,
} from "lucide-react";

export interface CommunityHubItem {
  id: string;
  slug: string;
  name: string;
  category: string;
  categoryLabel: string;
  description: string | null;
  memberCount: number;
  isJoined: boolean;
}

export interface CommunityCategoryTab {
  key: string;
  label: string;
  count: number;
}

interface Props {
  communities: CommunityHubItem[];
  categories: CommunityCategoryTab[];
  createAction: ReactNode;
}

const CATEGORY_ICONS: Record<string, LucideIcon> = {
  faculty: GraduationCap,
  study_group: BookOpen,
  exam_prep: Stethoscope,
  case_discussion: ClipboardList,
  specialty: HeartPulse,
  research: Microscope,
  general: Users,
  dominion: Shield,
};

function getCategoryIcon(category: string): LucideIcon {
  return CATEGORY_ICONS[category] ?? Users;
}

export function CommunitiesHubClient({
  communities,
  categories,
  createAction,
}: Props) {
  const [activeCat, setActiveCat] = useState<string>("all");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return communities.filter((c) => {
      if (activeCat !== "all" && c.category !== activeCat) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.categoryLabel.toLowerCase().includes(q) ||
        (c.description ?? "").toLowerCase().includes(q)
      );
    });
  }, [communities, activeCat, query]);

  const tabs: CommunityCategoryTab[] = [
    { key: "all", label: "Semua", count: communities.length },
    ...categories,
  ];

  return (
    <div className="space-y-7">
      {/* Bar Tab Kategori + Pencarian + Buat Circle */}
      <div
        className="flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div role="tablist" aria-label="Kategori Komunitas" className="flex flex-wrap gap-2">
          {tabs.map((tab) => {
            const isActive = activeCat === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => setActiveCat(tab.key)}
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
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-56">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari circle..."
              className="w-full rounded-full border border-black/15 bg-transparent px-4 py-2 text-sm outline-none transition focus:border-black/40"
            />
          </div>
          <div className="shrink-0">{createAction}</div>
        </div>
      </div>

      {/* Grid Kartu 3 Kolom */}
      {communities.length === 0 ? (
        <div
          className="rounded-xl border py-14 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada komunitas aktif.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Buat lingkar belajar pertamamu di atas.
          </p>
        </div>
      ) : filtered.length === 0 ? (
        <div
          className="rounded-xl border p-8 text-center text-sm"
          style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
        >
          Tidak ada circle yang cocok dengan pencarian &ldquo;{query}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filtered.map((c) => {
            const Icon = getCategoryIcon(c.category);
            return (
              <Link
                key={c.id}
                href={`/communities/${c.slug}`}
                title={c.description || c.name}
                className="group flex flex-col justify-between rounded-xl border p-5 transition hover:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-start gap-3.5">
                    <span
                      className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-forest)",
                      }}
                      aria-hidden="true"
                    >
                      <Icon className="h-5 w-5" strokeWidth={1.6} />
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <h2 className="font-editorial truncate text-xl leading-snug group-hover:underline">
                        {c.name}
                      </h2>
                      <p className="mt-0.5 text-xs" style={{ color: "var(--dr-muted)" }}>
                        {c.categoryLabel}
                      </p>
                    </div>
                  </div>

                  {c.isJoined && (
                    <span
                      className="shrink-0 rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                      style={{
                        backgroundColor: "rgba(31, 92, 77, 0.12)",
                        color: "var(--dr-forest)",
                      }}
                    >
                      Bergabung
                    </span>
                  )}
                </div>

                <div
                  className="mt-5 flex items-center justify-between border-t pt-3 text-xs font-medium"
                  style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
                >
                  <span className="transition-colors group-hover:text-[var(--dr-forest)]">
                    {c.memberCount > 0 ? `${c.memberCount} anggota · Masuk` : "Masuk circle"}
                  </span>
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--dr-forest)]"
                  >
                    →
                  </span>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
