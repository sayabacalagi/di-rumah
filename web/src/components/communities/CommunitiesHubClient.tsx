"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import {
  ArrowRight,
  Flame,
  MessageSquare,
  Search,
  Users,
  X,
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

export interface CommunityCategoryGroup {
  key: string;
  label: string;
  items: CommunityHubItem[];
}

export interface PopularThreadItem {
  id: string;
  shortNo: string;
  boardSlug: string;
  boardName: string;
  authorLabel: string;
  content: string;
  replyCount: number;
  createdAt: string;
}

export interface UserDominionInfo {
  slug: string;
  name: string;
  description: string | null;
  memberCount: number;
}

function cleanSnippet(text: string): string {
  return text
    .replace(/>>[a-f0-9]{6,8}/gi, "")
    .replace(/^>\s?/gm, "")
    .replace(/\s+/g, " ")
    .trim();
}

function formatShortDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function CommunitiesHubClient({
  groups,
  popularThreads,
  isLoggedIn,
}: {
  groups: CommunityCategoryGroup[];
  popularThreads: PopularThreadItem[];
  userDominion: UserDominionInfo | null;
  userCampus: string | null;
  isLoggedIn: boolean;
  createAction?: ReactNode;
}) {
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [onlyJoined, setOnlyJoined] = useState(false);

  const allBoards = useMemo(() => groups.flatMap((g) => g.items), [groups]);
  const joinedCount = useMemo(
    () => allBoards.filter((b) => b.isJoined).length,
    [allBoards]
  );

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groups
      .filter((g) => activeCategory === "all" || g.key === activeCategory)
      .map((g) => ({
        ...g,
        items: g.items.filter((item) => {
          if (onlyJoined && !item.isJoined) return false;
          if (!q) return true;
          return (
            item.name.toLowerCase().includes(q) ||
            (item.description ?? "").toLowerCase().includes(q) ||
            item.categoryLabel.toLowerCase().includes(q)
          );
        }),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, activeCategory, onlyJoined, query]);

  const filteredThreads = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return popularThreads;
    return popularThreads.filter(
      (t) =>
        t.boardName.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q) ||
        t.authorLabel.toLowerCase().includes(q)
    );
  }, [popularThreads, query]);

  const totalVisibleBoards = filteredGroups.reduce((acc, g) => acc + g.items.length, 0);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* 1. Masthead Komunitas */}
      {/* 2. Kontrol Pencarian & Filter Kategori */}
      <div className="space-y-3">
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-1 items-center gap-2 rounded-full border px-3.5 py-2 sm:max-w-sm"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <Search className="h-4 w-4 shrink-0" style={{ color: "var(--dr-muted)" }} aria-hidden="true" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari ruang diskusi atau topik..."
              className="w-full bg-transparent text-xs outline-none sm:text-sm"
              style={{ color: "var(--dr-ink)" }}
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery("")}
                aria-label="Hapus pencarian"
                style={{ color: "var(--dr-muted)" }}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            {isLoggedIn && joinedCount > 0 && (
              <button
                type="button"
                onClick={() => setOnlyJoined((v) => !v)}
                className="dr-tabular rounded-full border px-3 py-1.5 font-medium transition-colors"
                style={{
                  borderColor: onlyJoined ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: onlyJoined ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                  color: onlyJoined ? "var(--dr-forest)" : "var(--dr-muted)",
                }}
              >
                {onlyJoined ? `Semua ruang (${allBoards.length})` : `Diikuti (${joinedCount})`}
              </button>
            )}
            <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
              {totalVisibleBoards} ruang tersedia
            </span>
          </div>
        </div>

        {/* Pil Kategori */}
        <div
          className="flex flex-wrap items-center gap-1.5"
          role="tablist"
          aria-label="Filter kategori komunitas"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            onClick={() => setActiveCategory("all")}
            className="rounded-full border px-3 py-1 text-xs transition-colors"
            style={{
              borderColor: activeCategory === "all" ? "var(--dr-forest)" : "var(--dr-divider)",
              backgroundColor: activeCategory === "all" ? "var(--dr-forest)" : "var(--dr-surface)",
              color: activeCategory === "all" ? "var(--dr-on-primary)" : "var(--dr-muted)",
              fontWeight: activeCategory === "all" ? 600 : 500,
            }}
          >
            Semua
          </button>
          {groups.map((g) => {
            const active = activeCategory === g.key;
            return (
              <button
                key={g.key}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setActiveCategory(g.key)}
                className="dr-tabular rounded-full border px-3 py-1 text-xs transition-colors"
                style={{
                  borderColor: active ? "var(--dr-forest)" : "var(--dr-divider)",
                  backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                  color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {g.label} <span className="opacity-70">· {g.items.length}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Direktori Ruang Komunitas */}
      {filteredGroups.length === 0 ? (
        <div
          className="rounded-2xl border px-6 py-12 text-center"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-surface)",
          }}
        >
          <p className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
            Tidak ada ruang komunitas yang cocok.
          </p>
          <p className="mx-auto mt-1.5 max-w-[44ch] text-xs sm:text-sm" style={{ color: "var(--dr-muted)" }}>
            Coba ubah kata kunci pencarian atau reset filter untuk melihat seluruh ruang belajar.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setActiveCategory("all");
              setOnlyJoined(false);
            }}
            className="mt-4 rounded-full border px-4 py-1.5 text-xs font-semibold"
            style={{
              borderColor: "var(--dr-border)",
              color: "var(--dr-forest)",
              backgroundColor: "var(--dr-paper)",
            }}
          >
            Reset filter
          </button>
        </div>
      ) : (
        <div className="space-y-6">
          {filteredGroups.map((group) => (
            <section key={group.key} className="space-y-3">
              <div className="flex items-center justify-between">
                <h3
                  className="text-[11px] font-semibold uppercase tracking-[0.14em]"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {group.label}
                </h3>
                <span className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
                  {group.items.length} ruang
                </span>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {group.items.map((item) => (
                  <Link
                    key={item.id}
                    href={`/communities/${item.slug}`}
                    className="group flex flex-col justify-between gap-3 rounded-2xl border p-4 transition-all hover:border-[var(--dr-forest)]"
                    style={{
                      borderColor: "var(--dr-divider)",
                      backgroundColor: "var(--dr-surface)",
                    }}
                  >
                    <div className="space-y-1.5">
                      <div className="flex items-start justify-between gap-2">
                        <h4
                          className="text-sm font-semibold leading-snug group-hover:underline sm:text-[15px]"
                          style={{ color: "var(--dr-ink)" }}
                        >
                          {item.name}
                        </h4>
                        {item.isJoined && (
                          <span
                            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold"
                            style={{
                              backgroundColor: "rgba(31, 92, 77, 0.11)",
                              color: "var(--dr-forest)",
                            }}
                          >
                            Anggota
                          </span>
                        )}
                      </div>
                      <p
                        className="line-clamp-2 text-xs leading-relaxed"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        {item.description || "Ruang diskusi terbuka bersama sejawat."}
                      </p>
                    </div>

                    <div
                      className="flex items-center justify-between border-t pt-2.5 text-[11px]"
                      style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
                    >
                      <span className="dr-tabular inline-flex items-center gap-1.5">
                        <Users className="h-3.5 w-3.5" aria-hidden="true" />
                        {item.memberCount} anggota
                      </span>
                      <span
                        className="inline-flex items-center gap-1 font-medium transition-transform group-hover:translate-x-0.5"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        Buka
                        <ArrowRight className="h-3 w-3" aria-hidden="true" />
                      </span>
                    </div>
                  </Link>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* 4. Diskusi Hangat */}
      {filteredThreads.length > 0 && (
        <section
          className="overflow-hidden rounded-2xl border"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-surface)",
          }}
        >
          <div
            className="flex items-center justify-between gap-2 border-b px-5 py-3.5"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-paper)",
            }}
          >
            <div className="flex items-center gap-2">
              <Flame className="h-4 w-4" style={{ color: "var(--dr-terracotta)" }} aria-hidden="true" />
              <h3 className="font-editorial text-lg leading-none" style={{ color: "var(--dr-ink)" }}>
                Diskusi Hangat
              </h3>
            </div>
            <span className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
              Teraktif lintas ruang
            </span>
          </div>

          <div className="grid grid-cols-1 divide-y sm:grid-cols-2 sm:divide-y-0" style={{ borderColor: "var(--dr-divider)" }}>
            {filteredThreads.map((t, idx) => {
              const snippet = cleanSnippet(t.content);
              return (
                <Link
                  key={t.id}
                  href={`/communities/${t.boardSlug}#t-${t.shortNo}`}
                  className="group flex flex-col justify-between gap-2.5 p-4 transition-colors hover:bg-[var(--dr-paper)] sm:border-b sm:odd:border-r"
                  style={{
                    borderColor: "var(--dr-divider)",
                    borderBottomWidth: idx >= filteredThreads.length - 2 ? undefined : "1px",
                  }}
                >
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
                      <span
                        className="rounded-full px-2.5 py-0.5 font-semibold"
                        style={{
                          backgroundColor: "var(--dr-surface-soft)",
                          color: "var(--dr-forest)",
                        }}
                      >
                        {t.boardName}
                      </span>
                      <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
                        {formatShortDate(t.createdAt)}
                      </span>
                    </div>
                    <p
                      className="line-clamp-2 text-xs leading-relaxed sm:text-[13px]"
                      style={{ color: "var(--dr-ink)" }}
                    >
                      {snippet || "Buka diskusi lengkap…"}
                    </p>
                  </div>

                  <div className="flex items-center justify-between text-[11px]" style={{ color: "var(--dr-muted)" }}>
                    <span className="truncate font-medium">{t.authorLabel}</span>
                    <span className="dr-tabular inline-flex shrink-0 items-center gap-1 font-semibold" style={{ color: "var(--dr-forest)" }}>
                      <MessageSquare className="h-3 w-3" aria-hidden="true" />
                      {t.replyCount} balasan
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
