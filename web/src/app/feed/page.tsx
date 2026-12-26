import type { Metadata } from "next";
import { cookies } from "next/headers";
import { FeedClient } from "@/components/feed/FeedClient";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import type { CurrentUserProfile, FeedPost } from "@/types/social";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";

export const metadata: Metadata = {
  title: "Obrolan sejawat di-rumah",
};

let anonFeedCache: {
  expiresAt: number;
  posts: FeedPost[];
  cursor: string | null;
} | null = null;

async function getPublicFeedCached(): Promise<{ posts: FeedPost[]; cursor: string | null }> {
  const now = Date.now();
  if (anonFeedCache && anonFeedCache.expiresAt > now) {
    return { posts: anonFeedCache.posts, cursor: anonFeedCache.cursor };
  }

  const admin = createAdminClient();
  const { data: feedData } = await admin
    .from("feed_posts_view")
    .select(
      "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(16);

  const rows = (feedData ?? []) as FeedPost[];
  const hasMore = rows.length > 15;
  const rawPosts = hasMore ? rows.slice(0, 15) : rows;
  const posts = await hydrateFeedPosts(admin, rawPosts, null);
  const cursor = hasMore && posts.length > 0 ? posts[posts.length - 1].created_at : null;

  anonFeedCache = { expiresAt: now + 30_000, posts, cursor };
  return { posts, cursor };
}

export default async function FeedPage() {
  await requireCompleteProfile();
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (!hasAuthCookie) {
    const { posts, cursor } = await getPublicFeedCached();
    return (
      <div className="mx-auto max-w-[620px]">
        <h1 className="sr-only">Feed</h1>
        <FeedClient initialPosts={posts} initialCursor={cursor} currentUser={null} />
      </div>
    );
  }

  const supabase = await createClient();
  const feedPromise = supabase
    .from("feed_posts_view")
    .select(
      "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(16);

  const [authRes, feedRes] = await Promise.all([supabase.auth.getUser(), feedPromise]);
  const user = authRes.data.user;
  const rows = (feedRes.data ?? []) as FeedPost[];
  const hasMore = rows.length > 15;
  const rawPosts = hasMore ? rows.slice(0, 15) : rows;

  const [profRes, initialPosts] = await Promise.all([
    user
      ? supabase.from("profiles").select("*").eq("id", user.id).maybeSingle()
      : Promise.resolve({ data: null }),
    hydrateFeedPosts(supabase, rawPosts, user?.id ?? null),
  ]);

  let currentUser: CurrentUserProfile | null = null;
  const prof = profRes.data;
  if (prof) {
    currentUser = {
      id: prof.id,
      handle: prof.handle,
      display_name: prof.display_name,
      bio: prof.bio ?? "",
      academic_affiliation: prof.academic_affiliation ?? "",
      education_stage: prof.education_stage ?? "preklinik",
      avatar_url: (prof as { avatar_url?: string | null }).avatar_url ?? null,
      default_identity_mode:
        prof.default_identity_mode === "professional" ? "professional" : "pseudonymous",
    };
  }

  const initialCursor =
    hasMore && initialPosts.length > 0 ? initialPosts[initialPosts.length - 1].created_at : null;

  return (
    <div className="mx-auto max-w-[620px]">
      <h1 className="sr-only">Feed</h1>
      <FeedClient
        initialPosts={initialPosts}
        initialCursor={initialCursor}
        currentUser={currentUser}
      />
    </div>
  );
}
