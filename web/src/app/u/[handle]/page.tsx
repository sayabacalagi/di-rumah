/* eslint-disable @next/next/no-img-element */
import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, GraduationCap, Settings, Sparkles } from "lucide-react";
import { BrotyPortrait, avatarTokenToEmotion } from "@/components/broty/BrotyPortrait";
import { PostCard } from "@/components/feed/PostCard";
import { StartMessageButton } from "@/components/profile/StartMessageButton";
import { normalizeHandle } from "@/lib/auth/handle";
import { getPersonaBadge } from "@/lib/constants/badges";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import {
  getBannerStyle,
  getFrameStyle,
  getThemeAccent,
} from "@/lib/shop/cosmetics";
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
  bio: string | null;
  academic_affiliation: string | null;
  education_stage: string | null;
  study_focus: string | null;
  status_text?: string | null;
  avatar_url?: string | null;
  pinned_achievements?: string[] | null;
  show_detailed_scores: boolean | null;
  points_balance: number | null;
  equipped_frame: string | null;
  equipped_banner: string | null;
  equipped_theme: string | null;
  equipped_avatar: string | null;
  default_identity_mode: string | null;
}

type PublicBadge =
  | {
      kind: "persona";
      id: string;
      label: string;
      group: "interest" | "vibe";
    }
  | {
      kind: "module";
      moduleSlug: string;
      title: string;
      systemName: string;
      score: number;
    };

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

  let profile: ProfileRow | null = null;
  const fullRes = await supabase
    .from("profiles")
    .select(
      "id, handle, display_name, bio, academic_affiliation, education_stage, study_focus, status_text, avatar_url, pinned_achievements, show_detailed_scores, points_balance, equipped_frame, equipped_banner, equipped_theme, equipped_avatar, default_identity_mode"
    )
    .or(handleFilter)
    .maybeSingle();

  if (fullRes.error) {
    const fallbackRes = await supabase
      .from("profiles")
      .select(
        "id, handle, display_name, bio, academic_affiliation, education_stage, study_focus, show_detailed_scores, points_balance, equipped_frame, equipped_banner, equipped_theme, equipped_avatar, default_identity_mode"
      )
      .or(handleFilter)
      .maybeSingle();
    profile = (fallbackRes.data as ProfileRow | null) ?? null;
  } else {
    profile = (fullRes.data as ProfileRow | null) ?? null;
  }

  if (!profile) notFound();

  const isOwner = Boolean(user && user.id === profile.id);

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

  const lessonMap = new Map<string, { title: string; systemName: string }>();
  for (const sys of getAllOrganSystems()) {
    for (const ls of sys.lessons) {
      lessonMap.set(`${sys.slug}/${ls.slug}`, { title: ls.title, systemName: sys.name });
    }
  }

  const completedOptions = (completedRows ?? []).map((r) => {
    const meta = lessonMap.get(r.module_slug);
    return {
      moduleSlug: r.module_slug,
      title: meta?.title ?? r.module_slug,
      systemName: meta?.systemName ?? "Materi",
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
        resolvedPinned.push({
          kind: "persona",
          id: persona.id,
          label: persona.label,
          group: persona.group,
        });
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

  return (
    <div className="mx-auto max-w-[680px] space-y-10">
      {/* Header Profil Publik */}
      <section
        className="overflow-hidden rounded-2xl border"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div className="px-6 py-6" style={{ background: bannerVis.background }}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              {profile.avatar_url ? (
                <img
                  src={profile.avatar_url}
                  alt={profile.display_name}
                  className="h-16 w-16 shrink-0 rounded-full object-cover"
                  style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
                />
              ) : (
                <BrotyPortrait
                  emotion={avatarTokenToEmotion(
                    String(profile.equipped_avatar ?? "broty_default").replace(/^broty_/, "")
                  )}
                  size={64}
                  style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
                />
              )}

              <div className="space-y-1">
                <h1 className="font-editorial text-2xl leading-tight sm:text-3xl">
                  {profile.display_name}
                </h1>
                <p className="dr-meta-row">
                  <span>@{cleanHandle}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {STAGE_LABEL[profile.education_stage ?? "preklinik"] ??
                      profile.education_stage ??
                      "Preklinik"}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="dr-tabular font-semibold" style={{ color: "var(--dr-forest)" }}>
                    {Number(profile.points_balance ?? 0)} XP
                  </span>
                </p>

                {profile.academic_affiliation && (
                  <p className="inline-flex items-center gap-1.5 text-xs font-medium">
                    <GraduationCap
                      className="h-3.5 w-3.5"
                      style={{ color: themeVis.accentColor }}
                    />
                    <span>{profile.academic_affiliation}</span>
                  </p>
                )}

                {activeStatus && (
                  <p className="inline-flex items-center gap-1.5 pt-0.5 text-xs font-medium">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: "var(--dr-forest)" }}
                      aria-hidden="true"
                    />
                    <span style={{ color: "var(--dr-ink)" }}>{activeStatus}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isOwner ? (
                <>
                  <Link
                    href="/settings"
                    className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
                    style={{
                      backgroundColor: "var(--dr-forest)",
                      color: "var(--dr-on-primary)",
                    }}
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Edit profil
                  </Link>
                  <Link
                    href="/toko"
                    className="rounded-full border px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                      color: themeVis.accentColor,
                    }}
                  >
                    Toko poin
                  </Link>
                </>
              ) : (
                <StartMessageButton targetHandle={cleanHandle} isLoggedIn={Boolean(user)} />
              )}
            </div>
          </div>
        </div>

        {profile.bio && (
          <div
            className="border-t px-6 py-4 text-sm leading-relaxed"
            style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-surface)" }}
          >
            {profile.bio}
          </div>
        )}
      </section>

      {/* 3 Badge Profil Publik (Minat / Vibe / Pencapaian Modul) */}
      {displayedBadges.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-xl">Badge</h2>
            <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
              {displayedBadges.length} ditampilkan
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            {displayedBadges.map((item) => {
              if (item.kind === "persona") {
                const isVibe = item.group === "vibe";
                return (
                  <span
                    key={item.id}
                    className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium"
                    style={{
                      borderColor: isVibe ? "var(--dr-terracotta)" : "var(--dr-forest)",
                      backgroundColor: "var(--dr-surface-soft)",
                      color: isVibe ? "var(--dr-terracotta)" : "var(--dr-forest)",
                    }}
                  >
                    {isVibe && <Sparkles className="h-3 w-3 shrink-0" />}
                    <span>{item.label}</span>
                  </span>
                );
              }

              return (
                <Link
                  key={item.moduleSlug}
                  href={`/materi/${item.moduleSlug}`}
                  className="inline-flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-xs transition-opacity hover:opacity-80"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                    color: "var(--dr-ink)",
                  }}
                >
                  <Award className="h-3.5 w-3.5 shrink-0" style={{ color: themeVis.accentColor }} />
                  <span className="font-medium">{item.title}</span>
                  <span className="hidden opacity-60 sm:inline">· {item.systemName}</span>
                  {profile.show_detailed_scores && (
                    <span
                      className="dr-tabular font-semibold"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      {item.score}%
                    </span>
                  )}
                </Link>
              );
            })}
          </div>
        </section>
      )}

      {/* Kiriman Publik */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl">Kiriman publik</h2>
        {posts.length === 0 ? (
          <p
            className="border-t py-6 text-sm"
            style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
          >
            Belum ada kiriman publik.
          </p>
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
