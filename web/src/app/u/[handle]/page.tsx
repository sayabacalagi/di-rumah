import type { Metadata } from "next";
/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Compass, GraduationCap, Settings } from "lucide-react";
import { BrotyPortrait, avatarTokenToEmotion } from "@/components/broty/BrotyPortrait";
import { PostCard } from "@/components/feed/PostCard";
import { CopyProfileLinkButton } from "@/components/profile/CopyProfileLinkButton";
import { ModuleHonorPill, PersonaBadgePill } from "@/components/profile/ProfileBadgePill";
import { StartMessageButton } from "@/components/profile/StartMessageButton";
import { RankHandlePill, SubjectRankBadge } from "@/components/ranking/RankHandlePill";
import { normalizeHandle } from "@/lib/auth/handle";
import {
  getPersonaBadge,
  inferSubjectMetaFromSlug,
  resolveModulePresentation,
  type ModuleLookupEntry,
  type PersonaBadge,
} from "@/lib/constants/badges";
import { getDominionByCampus } from "@/lib/constants/fk";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { getRankingData, type SubjectRankTag } from "@/lib/ranking/leaderboard";
import { getBannerStyle, getFrameStyle, getThemeAccent } from "@/lib/shop/cosmetics";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik & Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

interface ProfileRow {
  id: string;
  handle: string;
  display_name: string;
  bio?: string | null;
  academic_affiliation?: string | null;
  education_stage?: string | null;
  study_focus?: string | null;
  status_text?: string | null;
  avatar_url?: string | null;
  pinned_achievements?: string[] | null;
  show_detailed_scores?: boolean | null;
  points_balance?: number | null;
  equipped_frame?: string | null;
  equipped_banner?: string | null;
  equipped_theme?: string | null;
  equipped_avatar?: string | null;
  default_identity_mode?: string | null;
}

type PublicBadge =
  | {
      kind: "persona";
      badge: PersonaBadge;
    }
  | {
      kind: "module";
      moduleSlug: string;
      canonicalSlug: string;
      title: string;
      systemName: string;
      systemCode: string;
      score: number;
    };

export async function generateMetadata({
  params,
}: {
  params: Promise<{ handle: string }>;
}): Promise<Metadata> {
  const { handle } = await params;
  const clean = decodeURIComponent(handle).replace(/^@/, "");
  return { title: `@${clean}` };
}

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle: rawHandle } = await params;
  const cleanTarget = normalizeHandle(decodeURIComponent(rawHandle)).replace(/^@+/, "");
  const handleFilter = `handle.ilike.${cleanTarget},handle.ilike.@${cleanTarget}`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .or(handleFilter)
    .maybeSingle();

  const profile = (profileData as ProfileRow | null) ?? null;
  if (!profile) notFound();

  const isOwner = Boolean(user && user.id === profile.id);

  let overallRank: number | null = null;
  let profileRank: 1 | 2 | 3 | null = null;
  let subjectTags: SubjectRankTag[] = [];

  try {
    const rankRes = await getRankingData({ period: "all", scope: "global" });
    const entry = rankRes.entries.find((e) => e.userId === profile.id) ?? null;
    if (entry) {
      overallRank = entry.rank;
      if (entry.rank === 1 || entry.rank === 2 || entry.rank === 3) {
        profileRank = entry.rank;
      }
      subjectTags = entry.subjectTags;
    }
  } catch {
    // Abaikan jika gagal memuat peringkat
  }

  const [{ data: rawPosts }, { data: completedRows }] = await Promise.all([
    supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .eq("public_author_id", profile.id)
      .eq("is_anonymous", false)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase
      .from("learning_progress")
      .select("module_slug, posttest_score, posttest_submitted_at")
      .eq("user_id", profile.id)
      .not("posttest_score", "is", null)
      .order("posttest_score", { ascending: false })
      .limit(50),
  ]);

  const posts = await hydrateFeedPosts(
    supabase,
    (rawPosts ?? []) as FeedPost[],
    user?.id ?? null
  );

  const byFullSlug = new Map<string, ModuleLookupEntry>();
  const byLeafSlug = new Map<string, ModuleLookupEntry>();
  for (const sys of getAllOrganSystems()) {
    const sysMeta = inferSubjectMetaFromSlug(sys.slug);
    for (const ls of sys.lessons) {
      const fullKey = `${sys.slug}/${ls.slug}`.toLowerCase();
      const entry: ModuleLookupEntry = {
        canonicalSlug: `${sys.slug}/${ls.slug}`,
        title: ls.title,
        systemName: sys.name,
        systemCode: sysMeta.code,
      };
      byFullSlug.set(fullKey, entry);
      if (!byLeafSlug.has(ls.slug.toLowerCase())) {
        byLeafSlug.set(ls.slug.toLowerCase(), entry);
      }
    }
  }

  const completedOptions = (completedRows ?? []).map((r) => {
    const resolved = resolveModulePresentation(String(r.module_slug), byFullSlug, byLeafSlug);
    return {
      moduleSlug: String(r.module_slug),
      canonicalSlug: resolved.canonicalSlug,
      title: resolved.title,
      systemName: resolved.systemName,
      systemCode: resolved.systemCode,
      score: Number(r.posttest_score ?? 0),
    };
  });
  const completedBySlug = new Map(completedOptions.map((m) => [m.moduleSlug, m]));

  const resolvedPinned: PublicBadge[] = [];
  if (Array.isArray(profile.pinned_achievements)) {
    for (const token of profile.pinned_achievements) {
      if (resolvedPinned.length >= 3) break;
      const persona = getPersonaBadge(token);
      if (persona) {
        resolvedPinned.push({ kind: "persona", badge: persona });
        continue;
      }
      const mod = completedBySlug.get(token);
      if (mod) {
        resolvedPinned.push({ kind: "module", ...mod });
      }
    }
  }

  const displayedBadges: PublicBadge[] =
    resolvedPinned.length > 0
      ? resolvedPinned
      : completedOptions.slice(0, 3).map((m) => ({ kind: "module", ...m }));

  const frameVis = getFrameStyle(
    String(profile.equipped_frame ?? "frame_classic").replace(/^frame_/, "")
  );
  const bannerVis = getBannerStyle(
    String(profile.equipped_banner ?? "banner_paper").replace(/^banner_/, "")
  );
  const themeVis = getThemeAccent(
    String(profile.equipped_theme ?? "theme_editorial").replace(/^theme_/, "")
  );

  const cleanHandle = String(profile.handle ?? "").replace(/^@+/, "");
  const activeStatus = (profile.status_text || profile.study_focus || "").trim();
  const userDominion = profile.academic_affiliation
    ? getDominionByCampus(profile.academic_affiliation)
    : null;
  const ringBorder =
    profileRank === 1
      ? "#b45309"
      : profileRank === 2
        ? "#64748b"
        : profileRank === 3
          ? "#9a3412"
          : frameVis.ringColor;

  return (
    <div className="mx-auto max-w-[720px] space-y-8 pb-8">
      {/* 1. Kartu Dossier Sejawat */}
      <section
        className="overflow-hidden rounded-2xl border shadow-sm"
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        {/* Pita Banner Editorial */}
        <div
          className="flex h-24 items-start justify-end px-6 pt-4"
          style={{
            background: bannerVis.background,
            borderBottom: "1px solid var(--dr-divider)",
          }}
        >
          <span
            className="text-[10px] font-semibold uppercase tracking-[0.16em]"
            style={{ color: bannerVis.labelColor ?? "var(--dr-muted)" }}
          >
            {bannerVis.subtitle}
          </span>
        </div>

        {/* Badan Utama Dossier */}
        <div className="px-6 pb-6">
          <div className="-mt-10 flex flex-wrap items-end justify-between gap-3">
            {profile.avatar_url ? (
              <img
                src={profile.avatar_url}
                alt={profile.display_name}
                className="h-20 w-20 shrink-0 rounded-full object-cover"
                style={{
                  border: `${frameVis.ringWidth} solid ${ringBorder}`,
                  boxShadow: "0 0 0 4px var(--dr-surface)",
                }}
              />
            ) : (
              <div
                className="rounded-full"
                style={{ boxShadow: "0 0 0 4px var(--dr-surface)" }}
              >
                <BrotyPortrait
                  emotion={avatarTokenToEmotion(
                    String(profile.equipped_avatar ?? "broty_default").replace(/^broty_/, "")
                  )}
                  size={80}
                  style={{ border: `${frameVis.ringWidth} solid ${ringBorder}` }}
                />
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2 pb-1">
              <CopyProfileLinkButton handle={cleanHandle} />
              {isOwner ? (
                <Link
                  href="/settings"
                  className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
                  style={{
                    backgroundColor: "var(--dr-forest)",
                    color: "var(--dr-on-primary)",
                  }}
                >
                  <Settings className="h-3.5 w-3.5" aria-hidden="true" />
                  Edit profil
                </Link>
              ) : (
                <StartMessageButton targetHandle={cleanHandle} isLoggedIn={Boolean(user)} />
              )}
            </div>
          </div>

          {/* Nama, Handle, Gelar Otomatis & Metadata Berjarak Lega */}
          <div className="mt-4 space-y-2">
            <h1
              className="font-editorial text-3xl leading-tight tracking-[-0.02em] sm:text-[34px]"
              style={{ color: "var(--dr-ink)" }}
            >
              {profile.display_name || cleanHandle}
            </h1>

            <div
              className="flex flex-wrap items-center gap-2 text-xs"
              style={{ color: "var(--dr-muted)" }}
            >
              <RankHandlePill handle={cleanHandle} rank={profileRank} />
              <span aria-hidden="true">·</span>
              <span className="font-medium" style={{ color: "var(--dr-ink)" }}>
                {STAGE_LABEL[profile.education_stage ?? "preklinik"] ??
                  profile.education_stage ??
                  "Preklinik"}
              </span>
              {subjectTags.slice(0, 3).map((tag) => (
                <SubjectRankBadge
                  key={`${tag.code}-${tag.rank}`}
                  code={tag.code}
                  rank={tag.rank}
                  label={tag.label}
                />
              ))}
            </div>

            {profile.academic_affiliation && (
              <div
                className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-0.5 text-xs"
                style={{ color: "var(--dr-ink)" }}
              >
                <span className="inline-flex items-center gap-1.5 font-medium">
                  <GraduationCap
                    className="h-3.5 w-3.5 shrink-0"
                    style={{ color: themeVis.accentColor }}
                    aria-hidden="true"
                  />
                  <span>{profile.academic_affiliation}</span>
                </span>
                {userDominion && (
                  <Link
                    href={`/communities/${userDominion.slug}`}
                    className="inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition-colors hover:border-[var(--dr-forest)]"
                    style={{
                      borderColor: "var(--dr-divider)",
                      backgroundColor: "var(--dr-paper)",
                      color: "var(--dr-forest)",
                    }}
                  >
                    <Compass className="h-3 w-3" aria-hidden="true" />
                    <span>{userDominion.name.replace(" Dominion", "")}</span>
                  </Link>
                )}
              </div>
            )}

            {activeStatus && (
              <div className="pt-1">
                <span
                  className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium"
                  style={{
                    borderColor: "var(--dr-divider)",
                    backgroundColor: "var(--dr-paper)",
                    color: "var(--dr-ink)",
                  }}
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                    aria-hidden="true"
                  />
                  <span>{activeStatus}</span>
                </span>
              </div>
            )}

            {profile.bio && (
              <p
                className="max-w-[56ch] pt-2 text-sm leading-relaxed"
                style={{ color: "var(--dr-muted)" }}
              >
                {profile.bio}
              </p>
            )}
          </div>
        </div>

        {/* Bar 4 Metrik Dossier */}
        <div
          className="grid grid-cols-2 divide-x border-t sm:grid-cols-4"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-paper)",
          }}
        >
          <Link
            href="/ranking"
            className="px-4 py-3.5 text-center transition-colors hover:bg-[var(--dr-surface-soft)]"
          >
            <p className="dr-tabular text-base font-bold" style={{ color: "var(--dr-ink)" }}>
              {overallRank ? `#${overallRank}` : "—"}
            </p>
            <p className="text-[10.5px] font-medium uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Peringkat
            </p>
          </Link>

          <div className="px-4 py-3.5 text-center">
            <p className="dr-tabular text-base font-bold" style={{ color: "var(--dr-ink)" }}>
              {completedOptions.length}
            </p>
            <p className="text-[10.5px] font-medium uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Modul Tuntas
            </p>
          </div>

          <div
            className="border-t px-4 py-3.5 text-center sm:border-t-0"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <p className="dr-tabular text-base font-bold" style={{ color: "var(--dr-forest)" }}>
              {Number(profile.points_balance ?? 0)}
            </p>
            <p className="text-[10.5px] font-medium uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Saldo XP
            </p>
          </div>

          {userDominion ? (
            <Link
              href={`/communities/${userDominion.slug}`}
              className="border-t px-4 py-3.5 text-center transition-colors hover:bg-[var(--dr-surface-soft)] sm:border-t-0"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <p className="truncate text-sm font-bold leading-6" style={{ color: "var(--dr-ink)" }}>
                {userDominion.name.replace(" Dominion", "")}
              </p>
              <p className="text-[10.5px] font-medium uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
                Dominion
              </p>
            </Link>
          ) : (
            <div
              className="border-t px-4 py-3.5 text-center sm:border-t-0"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <p className="text-base font-bold" style={{ color: "var(--dr-muted)" }}>
                —
              </p>
              <p className="text-[10.5px] font-medium uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
                Dominion
              </p>
            </div>
          )}
        </div>
      </section>

      {/* 2. Kurasi Badge Personalisasi */}
      {displayedBadges.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2 px-1">
            <h2 className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
              Badge Pilihan
            </h2>
            {isOwner ? (
              <Link
                href="/settings"
                className="text-xs font-medium hover:underline"
                style={{ color: "var(--dr-forest)" }}
              >
                Atur badge
              </Link>
            ) : (
              <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                {displayedBadges.length} ditampilkan
              </span>
            )}
          </div>

          <div
            className="flex flex-wrap gap-2.5 rounded-2xl border p-4 sm:p-5"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            {displayedBadges.map((item) => {
              if (item.kind === "persona") {
                return <PersonaBadgePill key={item.badge.id} badge={item.badge} />;
              }

              return (
                <ModuleHonorPill
                  key={item.moduleSlug}
                  href={`/materi/${item.canonicalSlug}`}
                  title={item.title}
                  systemCode={item.systemCode}
                  systemName={item.systemName}
                  score={item.score}
                  showScore={Boolean(profile.show_detailed_scores)}
                />
              );
            })}
          </div>
        </section>
      )}

      {/* 3. Kiriman Publik */}
      <section className="space-y-3">
        <div className="flex items-baseline justify-between gap-2 px-1">
          <h2 className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
            Kiriman Publik
          </h2>
          {posts.length > 0 && (
            <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
              {posts.length} kiriman
            </span>
          )}
        </div>

        {posts.length === 0 ? (
          <div
            className="rounded-2xl border px-6 py-10 text-center text-sm"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-muted)",
            }}
          >
            Belum ada kiriman publik.
          </div>
        ) : (
          <div className="border-t" style={{ borderColor: "var(--dr-divider)" }}>
            {posts.map((post) => (
              <PostCard key={post.id} post={post} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
