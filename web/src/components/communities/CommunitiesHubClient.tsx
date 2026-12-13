"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ReactNode } from "react";
import {
  BookOpen,
  Check,
  ClipboardList,
  GraduationCap,
  HeartPulse,
  Lock,
  Microscope,
  Plus,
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

export interface UserDominionInfo {
  slug: string;
  name: string;
  description: string | null;
  memberCount: number;
}

interface Props {
  communities: CommunityHubItem[];
  categories: CommunityCategoryTab[];
  userDominion: UserDominionInfo | null;
  userCampus: string | null;
  isLoggedIn: boolean;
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
  userDominion,
  userCampus,
  isLoggedIn,
  createAction,
}: Props) {
  const router = useRouter();
  const [activeCat, setActiveCat] = useState<string>("all");
  const [query, setQuery] = useState("");
  const [joinedMap, setJoinedMap] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(communities.map((c) => [c.slug, c.isJoined]))
  );
  const [countMap, setCountMap] = useState<Record<string, number>>(() =>
    Object.fromEntries(communities.map((c) => [c.slug, c.memberCount]))
  );
  const [pendingSlug, setPendingSlug] = useState<string | null>(null);

  async function handleToggleJoin(slug: string) {
    if (!isLoggedIn) {
      router.push("/auth");
      return;
    }
    if (pendingSlug) return;
    setPendingSlug(slug);
    try {
      const res = await fetch(`/api/communities/${slug}/membership`, {
        method: "POST",
      });
      const data = await res.json();
      if (res.ok && data.ok) {
        const nextJoined = Boolean(data.joined);
        setJoinedMap((prev) => ({ ...prev, [slug]: nextJoined }));
        setCountMap((prev) => ({
          ...prev,
          [slug]: Math.max(0, (prev[slug] ?? 0) + (nextJoined ? 1 : -1)),
        }));
      }
    } finally {
      setPendingSlug(null);
    }
  }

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
      {/* 1. Slot Khusus Dominion Wilayah (Region-Locked via Universitas) */}
      <section aria-label="Dominion Wilayah">
        {userDominion ? (
          <div
            className="flex flex-col justify-between gap-4 rounded-xl border p-5 sm:flex-row sm:items-center"
            style={{
              borderColor: "var(--dr-forest)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex items-start gap-3.5">
              <span
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
                aria-hidden="true"
              >
                <Shield className="h-5 w-5" strokeWidth={1.7} />
              </span>
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    Dominion Wilayahmu
                  </span>
                  {userCampus && (
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px]"
                      style={{
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-muted)",
                      }}
                    >
                      {userCampus}
                    </span>
                  )}
                </div>
                <h2 className="font-editorial text-xl leading-snug">
                  {userDominion.name}
                </h2>
                <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  {userDominion.description ||
                    "Ruang khusus sejawat satu wilayah kampus — otomatis terhubung dari asal universitasmu."}
                  {userDominion.memberCount > 0
                    ? ` · ${userDominion.memberCount} anggota`
                    : ""}
                </p>
              </div>
            </div>

            <Link
              href={`/communities/${userDominion.slug}`}
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--dr-forest)",
                color: "var(--dr-on-primary)",
              }}
            >
              <span>Masuk Dominion</span>
              <span aria-hidden="true">→</span>
            </Link>
          </div>
        ) : (
          <div
            className="flex flex-col justify-between gap-4 rounded-xl border border-dashed p-5 sm:flex-row sm:items-center"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex items-start gap-3.5">
              <span
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface-soft)",
                  color: "var(--dr-muted)",
                }}
                aria-hidden="true"
              >
                <Lock className="h-4 w-4" strokeWidth={1.7} />
              </span>
              <div className="space-y-0.5">
                <p className="text-sm font-semibold">Dominion Wilayah Kampus</p>
                <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  {isLoggedIn
                    ? "Dominion khusus wilayah tidak bisa dipilih manual. Lengkapi asal FK/universitas di Pengaturan agar otomatis terhubung ke Dominion daerahmu."
                    : "Dominion khusus wilayah aktif otomatis sesuai universitas yang didaftarkan saat masuk."}
                </p>
              </div>
            </div>

            <Link
              href={isLoggedIn ? "/settings" : "/auth"}
              className="inline-flex shrink-0 items-center justify-center rounded-full border px-4 py-2 text-xs font-semibold transition hover:border-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-border)",
                color: "var(--dr-forest)",
              }}
            >
              {isLoggedIn ? "Atur Universitas →" : "Masuk / Daftar →"}
            </Link>
          </div>
        )}
      </section>

      {/* 2. Bar Kontrol Circle Terbuka (1 Baris Rapi) */}
      <div
        className="flex flex-col gap-3 border-b pb-5 lg:flex-row lg:items-center lg:justify-between"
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

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="w-full sm:w-52">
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

      {/* 3. Grid Kartu Circle Terbuka (Deskripsi Jelas + Baca Langsung + Gabung 1-Klik) */}
      {communities.length === 0 ? (
        <div
          className="rounded-xl border py-14 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada circle terbuka.</p>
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
            const isJoined = Boolean(joinedMap[c.slug]);
            const members = countMap[c.slug] ?? c.memberCount;
            const isBusy = pendingSlug === c.slug;

            return (
              <div
                key={c.id}
                className="group flex flex-col justify-between rounded-xl border p-5 transition hover:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2.5">
                    <Link
                      href={`/communities/${c.slug}`}
                      className="flex min-w-0 items-start gap-3"
                    >
                      <span
                        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border"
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
                        <h2 className="font-editorial truncate text-lg leading-snug group-hover:underline">
                          {c.name}
                        </h2>
                        <p className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
                          {c.categoryLabel}
                          {members > 0 ? ` · ${members} anggota` : ""}
                        </p>
                      </div>
                    </Link>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleJoin(c.slug)}
                      className="inline-flex shrink-0 items-center gap-1 rounded-full border px-3 py-1 text-[11px] font-semibold transition disabled:opacity-50"
                      style={
                        isJoined
                          ? {
                              borderColor: "transparent",
                              backgroundColor: "rgba(31, 92, 77, 0.12)",
                              color: "var(--dr-forest)",
                            }
                          : {
                              borderColor: "var(--dr-forest)",
                              backgroundColor: "transparent",
                              color: "var(--dr-forest)",
                            }
                      }
                    >
                      {isJoined ? (
                        <>
                          <Check className="h-3 w-3" strokeWidth={2.2} />
                          <span>Bergabung</span>
                        </>
                      ) : (
                        <>
                          <Plus className="h-3 w-3" strokeWidth={2.2} />
                          <span>Gabung</span>
                        </>
                      )}
                    </button>
                  </div>

                  <Link href={`/communities/${c.slug}`} className="block">
                    <p
                      className="line-clamp-2 text-xs leading-relaxed"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      {c.description || "Ruang diskusi & belajar bareng sejawat lintas kampus."}
                    </p>
                  </Link>
                </div>

                <Link
                  href={`/communities/${c.slug}`}
                  className="mt-4 flex items-center justify-between border-t pt-3 text-xs font-medium"
                  style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
                >
                  <span className="transition-colors group-hover:text-[var(--dr-forest)]">
                    Buka diskusi
                  </span>
                  <span
                    aria-hidden="true"
                    className="transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--dr-forest)]"
                  >
                    →
                  </span>
                </Link>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
