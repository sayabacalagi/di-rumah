import { notFound } from "next/navigation";
import { PostCard } from "@/components/feed/PostCard";
import { FollowButton } from "@/components/profile/FollowButton";
import { ProfileEditForm } from "@/components/profile/ProfileEditForm";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUserProfile, FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ handle: string }>;
}) {
  const { handle } = await params;
  const normalized = `@${decodeURIComponent(handle).replace(/^@/, "").toLowerCase()}`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, handle, display_name, bio, academic_affiliation, education_stage, default_identity_mode, created_at")
    .eq("handle", normalized)
    .maybeSingle();

  if (!profile) notFound();

  const isOwnProfile = Boolean(user && user.id === profile.id);

  const [postsRes, followersRes, followingRes, isFollowingRes] = await Promise.all([
    supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .eq("public_author_id", profile.id)
      .eq("is_anonymous", false)
      .order("created_at", { ascending: false })
      .limit(20),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("following_id", profile.id),
    supabase.from("follows").select("*", { count: "exact", head: true }).eq("follower_id", profile.id),
    user && !isOwnProfile
      ? supabase
          .from("follows")
          .select("following_id")
          .eq("follower_id", user.id)
          .eq("following_id", profile.id)
          .maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const posts = (postsRes.data ?? []) as FeedPost[];
  const followerCount = followersRes.count ?? 0;
  const followingCount = followingRes.count ?? 0;
  const isFollowing = Boolean(isFollowingRes.data);

  return (
    <div className="space-y-6">
      <section
        className="rounded-2xl border p-6"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="flex items-start gap-4">
          <div
            className="font-editorial flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl text-2xl"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {profile.display_name.slice(0, 1).toUpperCase()}
          </div>
          <div className="min-w-0 flex-1">
            <h1 className="font-editorial text-2xl">{profile.display_name}</h1>
            <p className="text-sm font-semibold" style={{ color: "var(--dr-forest)" }}>
              {profile.handle}
            </p>
            <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
              {profile.education_stage}
              {profile.academic_affiliation ? ` · ${profile.academic_affiliation}` : ""}
            </p>
            {profile.bio && <p className="mt-3 text-sm leading-relaxed">{profile.bio}</p>}
          </div>
        </div>

        <div
          className="mt-5 grid grid-cols-3 gap-3 border-t pt-4 text-center"
          style={{ borderColor: "var(--dr-border)" }}
        >
          <div>
            <div className="font-editorial text-xl">{posts.length}</div>
            <div className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Post Publik
            </div>
          </div>
          <div>
            <div className="font-editorial text-xl">{followerCount}</div>
            <div className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Pengikut
            </div>
          </div>
          <div>
            <div className="font-editorial text-xl">{followingCount}</div>
            <div className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Mengikuti
            </div>
          </div>
        </div>

        {isOwnProfile ? (
          <ProfileEditForm profile={profile as CurrentUserProfile} />
        ) : (
          user && (
            <FollowButton
              targetUserId={profile.id}
              initialFollowing={isFollowing}
              initialFollowers={followerCount}
            />
          )
        )}
      </section>

      <section className="space-y-3">
        <h2 className="font-editorial text-xl">Aktivitas Publik</h2>
        {posts.length === 0 ? (
          <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
            Belum ada postingan publik dari {profile.handle}.
          </p>
        ) : (
          posts.map((post) => <PostCard key={post.id} post={post} />)
        )}
      </section>
    </div>
  );
}
