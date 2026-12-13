"use client";

import Link from "next/link";
import { useMemo, useState, type ReactNode } from "react";
import { Lock, Shield } from "lucide-react";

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

export interface UserDominionInfo {
  slug: string;
  name: string;
  description: string | null;
  memberCount: number;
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

interface Props {
  groups: CommunityCategoryGroup[];
  popularThreads: PopularThreadItem[];
  userDominion: UserDominionInfo | null;
  userCampus: string | null;
  isLoggedIn: boolean;
  createAction: ReactNode;
}

function renderMiniExcerpt(text: string) {
  const lines = text.split("\n").slice(0, 4);
  return lines.map((line, i) => {
    const trimmed = line.trim();
    const isGreen = trimmed.startsWith(">") && !trimmed.startsWith(">>");
    return (
      <span
        key={i}
        className="block truncate"
        style={isGreen ? { color: "var(--dr-forest)" } : undefined}
      >
        {line || " "}
      </span>
    );
  });
}

export function CommunitiesHubClient({
  groups,
  popularThreads,
  userDominion,
  userCampus,
  isLoggedIn,
  createAction,
}: Props) {
  const [query, setQuery] = useState("");

  const filteredGroups = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return groups;
    return groups
      .map((g) => ({
        ...g,
        items: g.items.filter(
          (c) =>
            c.name.toLowerCase().includes(q) ||
            c.categoryLabel.toLowerCase().includes(q) ||
            (c.description ?? "").toLowerCase().includes(q)
        ),
      }))
      .filter((g) => g.items.length > 0);
  }, [groups, query]);

  const filteredThreads = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return popularThreads;
    return popularThreads.filter(
      (t) =>
        t.boardName.toLowerCase().includes(q) ||
        t.content.toLowerCase().includes(q)
    );
  }, [popularThreads, query]);

  return (
    <div className="mx-auto max-w-5xl space-y-6">
      {/* 1. KOTAK BOARDS (gaya 4chan.org) */}
      <section
        aria-label="Daftar Boards Komunitas"
        className="overflow-hidden rounded-lg border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        {/* Header Bar */}
        <div
          className="flex flex-wrap items-center justify-between gap-2 px-4 py-2"
          style={{
            backgroundColor: "var(--dr-forest)",
            color: "var(--dr-on-primary)",
          }}
        >
          <h2 className="text-sm font-bold tracking-wide">Boards</h2>
          <div className="flex flex-wrap items-center gap-2">
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter board..."
              className="w-36 rounded bg-white/15 px-2.5 py-1 text-xs text-white placeholder:text-white/75 outline-none focus:bg-white/25 sm:w-44"
            />
            <div className="[&_button]:!py-1 [&_button]:!px-3 [&_button]:!text-xs [&_button]:!rounded [&_button]:!bg-white/20 [&_button]:!text-white [&_button]:hover:!bg-white/30">
              {createAction}
            </div>
          </div>
        </div>

        {/* Kolom Boards */}
        <div className="grid grid-cols-2 gap-x-6 gap-y-5 p-4 sm:grid-cols-3 md:grid-cols-4">
          {filteredGroups.map((grp) => (
            <div key={grp.key} className="min-w-0 space-y-1.5">
              <h3
                className="border-b pb-1 text-xs font-bold underline decoration-1 underline-offset-2"
                style={{
                  borderColor: "var(--dr-divider)",
                  color: "var(--dr-terracotta)",
                }}
              >
                {grp.label}
              </h3>
              <ul className="space-y-0.5 text-[13px] leading-snug">
                {grp.items.map((c) => (
                  <li key={c.id} className="truncate">
                    <Link
                      href={`/communities/${c.slug}`}
                      title={c.description || c.name}
                      className="transition-colors hover:underline"
                      style={{ color: "var(--dr-ink)" }}
                    >
                      {c.name}
                    </Link>
                    {c.isJoined && (
                      <span
                        className="ml-1.5 text-[10px] font-semibold"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        •
                      </span>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}

          {/* Kolom Khusus Dominion Wilayah (Terkunci per Universitas) */}
          <div className="min-w-0 space-y-1.5">
            <h3
              className="flex items-center gap-1 border-b pb-1 text-xs font-bold underline decoration-1 underline-offset-2"
              style={{
                borderColor: "var(--dr-divider)",
                color: "var(--dr-terracotta)",
              }}
            >
              <span>Dominion Wilayah</span>
            </h3>
            {userDominion ? (
              <div className="space-y-1 text-[13px] leading-snug">
                <Link
                  href={`/communities/${userDominion.slug}`}
                  className="inline-flex items-center gap-1.5 font-semibold hover:underline"
                  style={{ color: "var(--dr-forest)" }}
                >
                  <Shield className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate">{userDominion.name}</span>
                </Link>
                {userCampus && (
                  <p className="text-[11px] leading-tight" style={{ color: "var(--dr-muted)" }}>
                    Wilayah: {userCampus}
                  </p>
                )}
                <p className="text-[11px] leading-tight" style={{ color: "var(--dr-muted)" }}>
                  Otomatis sesuai FK terdaftar.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5 text-xs leading-snug" style={{ color: "var(--dr-muted)" }}>
                <p className="flex items-start gap-1">
                  <Lock className="mt-0.5 h-3 w-3 shrink-0" />
                  <span>Khusus wilayah universitas terdaftar.</span>
                </p>
                <Link
                  href={isLoggedIn ? "/settings" : "/auth"}
                  className="inline-block font-semibold hover:underline"
                  style={{ color: "var(--dr-forest)" }}
                >
                  {isLoggedIn ? "Atur FK di Pengaturan →" : "Masuk untuk aktifkan →"}
                </Link>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. KOTAK THREAD POPULER (gaya 4chan.org 4-kolom) */}
      <section
        aria-label="Thread Populer"
        className="overflow-hidden rounded-lg border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-2"
          style={{
            backgroundColor: "var(--dr-surface-soft)",
            borderBottom: "1px solid var(--dr-divider)",
          }}
        >
          <h2 className="text-sm font-bold tracking-wide" style={{ color: "var(--dr-terracotta)" }}>
            Thread Populer
          </h2>
          <span className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
            {filteredThreads.length} diskusi aktif
          </span>
        </div>

        {filteredThreads.length === 0 ? (
          <div className="px-4 py-10 text-center text-xs" style={{ color: "var(--dr-muted)" }}>
            Belum ada thread aktif. Pilih salah satu board di atas untuk memulai diskusi pertama.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
            {filteredThreads.map((t) => (
              <Link
                key={t.id}
                href={`/communities/${t.boardSlug}#t-${t.shortNo}`}
                className="group flex flex-col justify-between rounded border p-3 text-center transition hover:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-divider)",
                  backgroundColor: "var(--dr-paper)",
                }}
              >
                <div className="space-y-2">
                  <p
                    className="truncate text-xs font-bold group-hover:underline"
                    style={{ color: "var(--dr-terracotta)" }}
                  >
                    {t.boardName}
                  </p>
                  <div
                    className="rounded border px-2.5 py-2.5 text-left text-xs leading-relaxed"
                    style={{
                      borderColor: "var(--dr-divider)",
                      backgroundColor: "var(--dr-surface)",
                      color: "var(--dr-ink)",
                    }}
                  >
                    {renderMiniExcerpt(t.content)}
                  </div>
                </div>

                <div
                  className="dr-tabular mt-2.5 flex items-center justify-between text-[11px]"
                  style={{ color: "var(--dr-muted)" }}
                >
                  <span className="truncate">{t.authorLabel}</span>
                  <span className="shrink-0 font-semibold">
                    {t.replyCount} balasan
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
