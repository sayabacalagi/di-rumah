import { cookies } from "next/headers";
import type { Metadata } from "next";
import { ExploreClient } from "@/components/explore/ExploreClient";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";


export const metadata: Metadata = {
  title: "Jelajah",
};

export default async function ExplorePage() {
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  const supabase = await createClient();
  const [{ data: authData }, postsRes, commRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null }, error: null }),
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
      <h1 className="sr-only">Jelajah</h1>
      <ExploreClient
        initialPosts={hydratedPosts}
        initialCommunities={commRes.data ?? []}
      />
    </div>
  );
}
