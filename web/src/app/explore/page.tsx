import { ExploreClient } from "@/components/explore/ExploreClient";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const supabase = await createClient();
  const [postsRes, commRes] = await Promise.all([
    supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .order("created_at", { ascending: false })
      .limit(10),
    supabase
      .from("communities")
      .select("id, slug, name, category, description")
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(6),
  ]);

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--dr-terracotta)" }}>
          EXPLORE
        </p>
        <h1 className="font-editorial mt-1 text-3xl">Temukan diskusi &amp; sejawat.</h1>
      </header>
      <ExploreClient
        initialPosts={(postsRes.data ?? []) as FeedPost[]}
        initialCommunities={commRes.data ?? []}
      />
    </div>
  );
}
