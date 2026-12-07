import Link from "next/link";
import { notFound } from "next/navigation";
import { Award, GraduationCap, Sparkles } from "lucide-react";
import { PostCard } from "@/components/feed/PostCard";
import { ProfileEditForm } from "@/components/profile/ProfileEditForm";
import { normalizeHandle } from "@/lib/auth/handle";
import {
  getAvatarBadge,
  getBannerStyle,
  getFrameStyle,
  getThemeAccent,
} from "@/lib/shop/cosmetics";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik / Koas",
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
    .eq("handle", targetHandle)
    .maybeSingle();

  if (!profile) notFound();

  const isOwner = Boolean(user && user.id === profile.id);

  const [{ data: posts }, { data: completedProgress }] = await Promise.all([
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

  const frameVis = getFrameStyle(
    String(profile.equipped_frame ?? "frame_classic").replace(/^frame_/, "")
  );
  const bannerVis = getBannerStyle(
    String(profile.equipped_banner ?? "banner_paper").replace(/^banner_/, "")
  );
  const themeVis = getThemeAccent(
    String(profile.equipped_theme ?? "theme_editorial").replace(/^theme_/, "")
  );
  const avatarVis = getAvatarBadge(
    String(profile.equipped_avatar ?? "broty_default").replace(/^broty_/, "")
  );

  const showcase = (completedProgress ?? []) as {
    module_slug: string;
    posttest_score: number;
  }[];

  return (
    <div className="space-y-6">
      <section
        className="overflow-hidden rounded-2xl border"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="px-6 pt-6 pb-4" style={{ background: bannerVis.background }}>
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="flex items-start gap-4">
              <div
                className="font-editorial flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl"
                style={{
                  backgroundColor: "var(--dr-surface)",
                  color: themeVis.accentColor,
                  border: `${frameVis.ringWidth} solid ${frameVis.ringColor}`,
                }}
              >
                {avatarVis.code}
              </div>

              <div>
                <h1 className="font-editorial text-2xl sm:text-3xl">{profile.display_name}</h1>
                <p className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
                  {profile.handle} • {STAGE_LABEL[profile.education_stage] ?? profile.education_stage}
                </p>

                {profile.academic_affiliation && (
                  <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-semibold">
                    <GraduationCap className="h-3.5 w-3.5" style={{ color: themeVis.accentColor }} />
                    <span>{profile.academic_affiliation}</span>
                  </p>
                )}

                {profile.study_focus && (
                  <p className="mt-1 text-xs font-semibold" style={{ color: "var(--dr-terracotta)" }}>
                    Fokus: {profile.study_focus}
                  </p>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <span
                className="inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-bold"
                style={{
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-terracotta)",
                }}
              >
                <Sparkles className="h-3.5 w-3.5" />
                {Number(profile.points_balance ?? 0)} XP
              </span>

              {isOwner && (
                <Link
                  href="/toko"
                  className="rounded-full border px-3 py-1 text-xs font-bold"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                    color: themeVis.accentColor,
                  }}
                >
                  Kustomisasi Toko →
                </Link>
              )}
            </div>
          </div>
        </div>

        <div className="px-6 py-4">
          {profile.bio ? (
            <p className="text-sm leading-relaxed">{profile.bio}</p>
          ) : (
            <p className="text-sm italic" style={{ color: "var(--dr-muted)" }}>
              Sejawat pembelajar di-rumah.
            </p>
          )}
        </div>
      </section>

      {showcase.length > 0 && (
        <section
          className="rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="mb-3 flex items-center justify-between">
            <h2 className="font-editorial text-lg">Showcase Pencapaian Belajar</h2>
            <span className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
              {profile.show_detailed_scores ? "Skor ditampilkan" : "Mode privasi aktif"}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            {showcase.map((item) => (
              <Link
                key={item.module_slug}
                href={`/materi/${item.module_slug}`}
                className="rounded-xl border p-3.5 transition-colors hover:border-emerald-700/40"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              >
                <p className="inline-flex items-center gap-1 text-[11px] font-bold" style={{ color: themeVis.accentColor }}>
                  <Award className="h-3.5 w-3.5" />
                  Modul Tuntas
                </p>
                <p className="mt-1 truncate text-xs font-bold">{item.module_slug}</p>
                {profile.show_detailed_scores && (
                  <p className="mt-0.5 text-xs font-semibold" style={{ color: "var(--dr-terracotta)" }}>
                    Posttest: {item.posttest_score}%
                  </p>
                )}
              </Link>
            ))}
          </div>
        </section>
      )}

      {isOwner && <ProfileEditForm profile={profile} />}

      <section className="space-y-4">
        <h2 className="font-editorial text-xl">Kiriman Publik</h2>
        {(posts ?? []).length === 0 ? (
          <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
            Belum ada kiriman publik yang ditampilkan. (Kiriman anonim tidak pernah tampil di profil
            publik).
          </p>
        ) : (
          (posts as FeedPost[]).map((post) => <PostCard key={post.id} post={post} />)
        )}
      </section>
    </div>
  );
}
