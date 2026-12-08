import { getTopThreeRankMap } from "@/lib/ranking/leaderboard";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { CommentSummary, FeedPost, ReactionSummary } from "@/types/social";

function emptySummary(): ReactionSummary {
  return {
    counts: {
      appreciate: 0,
      learned: 0,
      helpful: 0,
      support: 0,
      relatable: 0,
    },
    mine: [],
    bookmarked: false,
  };
}

function emptyCommentSummary(): CommentSummary {
  return { count: 0, participants: [] };
}

async function _baseHydrateFeedPosts(
  supabase: SupabaseClient,
  posts: FeedPost[],
  currentUserId: string | null
): Promise<FeedPost[]> {
  if (posts.length === 0) return posts;

  const postIds = posts.map((p) => p.id);

  const [reactionsRes, bookmarksRes, commentsRes] = await Promise.all([
    supabase
      .from("reactions")
      .select("post_id, user_id, reaction_type")
      .in("post_id", postIds),
    currentUserId
      ? supabase
          .from("bookmarks")
          .select("post_id")
          .eq("user_id", currentUserId)
          .in("post_id", postIds)
      : Promise.resolve({ data: [] as { post_id: string }[] }),
    supabase
      .from("feed_comments_view")
      .select("post_id, author_handle, author_display_name, is_anonymous, created_at")
      .in("post_id", postIds)
      .order("created_at", { ascending: false }),
  ]);

  const summaryMap = new Map<string, ReactionSummary>();
  const commentMap = new Map<string, CommentSummary>();
  for (const id of postIds) {
    summaryMap.set(id, emptySummary());
    commentMap.set(id, emptyCommentSummary());
  }

  for (const r of reactionsRes.data ?? []) {
    const entry = summaryMap.get(r.post_id);
    if (!entry) continue;
    if (r.reaction_type in entry.counts) {
      entry.counts[r.reaction_type] += 1;
    }
    if (currentUserId && r.user_id === currentUserId) {
      entry.mine.push(r.reaction_type);
    }
  }

  for (const bm of bookmarksRes.data ?? []) {
    const entry = summaryMap.get(bm.post_id);
    if (entry) entry.bookmarked = true;
  }

  for (const c of (commentsRes.data ?? []) as Array<{
    post_id: string;
    author_handle?: string | null;
    author_display_name?: string | null;
    is_anonymous?: boolean;
  }>) {
    const entry = commentMap.get(c.post_id);
    if (!entry) continue;
    entry.count += 1;
    const label = c.is_anonymous
      ? "Anonim"
      : c.author_handle
        ? "@" + c.author_handle.replace(/^@+/, "")
        : c.author_display_name || "Sejawat";
    if (!entry.participants.includes(label) && entry.participants.length < 3) {
      entry.participants.push(label);
    }
  }

  return posts.map((p) => ({
    ...p,
    reaction_summary: summaryMap.get(p.id) ?? emptySummary(),
    comment_summary: commentMap.get(p.id) ?? emptyCommentSummary(),
  }));
}


async function _communityHydrateFeedPosts(
  supabase: SupabaseClient,
  posts: FeedPost[],
  currentUserId: string | null
): Promise<FeedPost[]> {
  const base = await _baseHydrateFeedPosts(supabase, posts, currentUserId);
  if (base.length === 0) return base;

  const postIds = base.map((p) => p.id);
  const { data: postComms } = await supabase
    .from("feed_posts_view")
    .select("id, community_id")
    .in("id", postIds);

  const commIds = Array.from(
    new Set(
      (postComms ?? [])
        .map((r: { community_id: string | null }) => r.community_id)
        .filter((id): id is string => Boolean(id))
    )
  );

  if (commIds.length === 0) return base;

  const { data: comms } = await supabase
    .from("communities")
    .select("id, slug, name")
    .in("id", commIds);

  const commById = new Map<string, { slug: string; name: string }>();
  for (const c of comms ?? []) {
    commById.set(c.id, { slug: c.slug, name: c.name });
  }

  const postCommMap = new Map<string, { slug: string; name: string }>();
  for (const r of postComms ?? []) {
    if (r.community_id && commById.has(r.community_id)) {
      postCommMap.set(r.id, commById.get(r.community_id)!);
    }
  }

  return base.map((p) => ({
    ...p,
    community: postCommMap.get(p.id) ?? null,
  }));
}


export async function hydrateFeedPosts(
  supabase: SupabaseClient,
  posts: FeedPost[],
  currentUserId: string | null
): Promise<FeedPost[]> {
  const [hydrated, rankMap] = await Promise.all([
    _communityHydrateFeedPosts(supabase, posts, currentUserId),
    getTopThreeRankMap(),
  ]);

  return hydrated.map((p) => ({
    ...p,
    author_rank:
      !p.is_anonymous && p.public_author_id ? (rankMap.get(p.public_author_id) ?? null) : null,
  }));
}
