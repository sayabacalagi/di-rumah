import Link from "next/link";
import { FeedClient } from "@/components/feed/FeedClient";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUserProfile, FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let currentUser: CurrentUserProfile | null = null;
  if (user) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, handle, display_name, bio, academic_affiliation, education_stage, default_identity_mode")
      .eq("id", user.id)
      .maybeSingle();
    if (prof) currentUser = prof as CurrentUserProfile;
  }

  const { data: feedRows } = await supabase
    .from("feed_posts_view")
    .select(
      "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(16);

  const rows = (feedRows ?? []) as FeedPost[];
  const hasMore = rows.length > 15;
  const initialPosts = hasMore ? rows.slice(0, 15) : rows;
  const initialCursor = hasMore ? initialPosts[initialPosts.length - 1].created_at : null;

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--dr-terracotta)" }}>
            A LITTLE CORNER FOR FUTURE DOCTORS
          </p>
          <h1 className="font-editorial mt-1 text-3xl">Ruang Sejawat</h1>
        </div>
        {currentUser && (
          <Link
            href={`/u/${currentUser.handle.replace(/^@/, "")}`}
            className="rounded-full border px-3.5 py-1.5 text-xs font-bold"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)", color: "var(--dr-forest)" }}
          >
            {currentUser.handle}
          </Link>
        )}
      </header>

      <FeedClient
        initialPosts={initialPosts}
        initialCursor={initialCursor}
        currentUser={currentUser}
      />
    </div>
  );
}
