import { ExploreClient } from "@/components/explore/ExploreClient";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export default async function ExplorePage() {
  const supabase = await createClient();
  const [{ data: authData }, postsRes, commRes] = await Promise.all([
    supabase.auth.getUser(),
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

  const hydratedPosts = await hydrateFeedPosts(
    supabase,
    (postsRes.data ?? []) as FeedPost[],
    authData.user?.id ?? null
  );

  return (
    <div className="space-y-8">
      <header className="pt-4 sm:pt-8">
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Jelajah
        </h1>
      </header>
      <ExploreClient
        initialPosts={hydratedPosts}
        initialCommunities={commRes.data ?? []}
      />
    </div>
  );
}
