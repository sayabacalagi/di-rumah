import Link from "next/link";
import { notFound } from "next/navigation";
import { GraduationCap } from "lucide-react";
import { BrotyPortrait, avatarTokenToEmotion } from "@/components/broty/BrotyPortrait";
import { PostCard } from "@/components/feed/PostCard";
import { ProfileEditForm } from "@/components/profile/ProfileEditForm";
import { normalizeHandle } from "@/lib/auth/handle";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import {
  getBannerStyle,
  getFrameStyle,
  getThemeAccent,
} from "@/lib/shop/cosmetics";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik & Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle: rawHandle } = await params;
  const targetHandle = normalizeHandle(decodeURIComponent(rawHandle));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select(
      "id, handle, display_name, bio, academic_affiliation, education_stage, study_focus, show_detailed_scores, points_balance, equipped_frame, equipped_banner, equipped_theme, equipped_avatar, default_identity_mode"
    )
    .in("handle", [targetHandle.replace(/^@+/, ""), `@${targetHandle.replace(/^@+/, "")}`])
    .maybeSingle();

  if (!profile) notFound();

  const isOwner = Boolean(user && user.id === profile.id);

  const [{ data: rawPosts }, { data: completedProgress }] = await Promise.all([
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
      .limit(3),
  ]);

  const posts = await hydrateFeedPosts(
    supabase,
    (rawPosts ?? []) as FeedPost[],
    user?.id ?? null
  );

  const frameVis = getFrameStyle(
    String(profile.equipped_frame ?? "frame_classic").replace(/^frame_/, "")
  );
  const bannerVis = getBannerStyle(
    String(profile.equipped_banner ?? "banner_paper").replace(/^banner_/, "")
  );
  const themeVis = getThemeAccent(
    String(profile.equipped_theme ?? "theme_editorial").replace(/^theme_/, "")
  );

  const showcase = (completedProgress ?? []) as {
    module_slug: string;
    posttest_score: number;
  }[];

  const cleanHandle = String(profile.handle ?? "").replace(/^@+/, "");

  return (
    <div className="mx-auto max-w-[680px] space-y-10">
      {/* Header profil dengan dukungan kosmetik Toko */}
      <section className="overflow-hidden rounded-2xl border" style={{ borderColor: "var(--dr-divider)" }}>
        <div className="px-6 py-6" style={{ background: bannerVis.background }}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <BrotyPortrait
                emotion={avatarTokenToEmotion(
                  String(profile.equipped_avatar ?? "broty_default").replace(/^broty_/, "")
                )}
                size={64}
                style={{ border: `${frameVis.ringWidth} solid ${frameVis.ringColor}` }}
              />

              <div className="space-y-1">
                <h1 className="font-editorial text-2xl leading-tight sm:text-3xl">
                  {profile.display_name}
                </h1>
                <p className="dr-meta-row">
                  <span>@{cleanHandle}</span>
                  <span aria-hidden="true">·</span>
                  <span>{STAGE_LABEL[profile.education_stage] ?? profile.education_stage}</span>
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

                {profile.study_focus && (
                  <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                    Fokus: {profile.study_focus}
                  </p>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 text-xs">
              <span className="dr-tabular font-semibold" style={{ color: "var(--dr-forest)" }}>
                {Number(profile.points_balance ?? 0)} XP
              </span>
              {isOwner && (
                <Link
                  href="/toko"
                  className="font-medium hover:underline"
                  style={{ color: themeVis.accentColor }}
                >
                  Toko poin
                </Link>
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

      {/* Showcase modul tuntas (flat) */}
      {showcase.length > 0 && (
        <section className="space-y-3">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-editorial text-xl">Capaian belajar</h2>
            <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
              {profile.show_detailed_scores ? "Skor publik" : "Skor privat"}
            </span>
          </div>

          <ul
            className="divide-y border-t"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            {showcase.map((item) => (
              <li key={item.module_slug} style={{ borderColor: "var(--dr-divider)" }}>
                <Link
                  href={`/materi/${item.module_slug}`}
                  className="flex items-center justify-between gap-4 py-3 text-sm transition-opacity hover:opacity-80"
                >
                  <span className="truncate font-medium">{item.module_slug}</span>
                  {profile.show_detailed_scores && (
                    <span
                      className="dr-tabular shrink-0 text-xs font-semibold"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      {item.posttest_score}%
                    </span>
                  )}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isOwner && <ProfileEditForm profile={profile} />}

      {/* Kiriman publik (flat stream) */}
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
