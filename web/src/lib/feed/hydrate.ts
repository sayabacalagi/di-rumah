import type { SupabaseClient } from "@supabase/supabase-js";
import type { FeedPost, ReactionSummary } from "@/types/social";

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

export async function hydrateFeedPosts(
  supabase: SupabaseClient,
  posts: FeedPost[],
  currentUserId: string | null
): Promise<FeedPost[]> {
  if (posts.length === 0) return posts;

  const postIds = posts.map((p) => p.id);

  const [reactionsRes, bookmarksRes] = await Promise.all([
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
  ]);

  const summaryMap = new Map<string, ReactionSummary>();
  for (const id of postIds) {
    summaryMap.set(id, emptySummary());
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

  return posts.map((p) => ({
    ...p,
    reaction_summary: summaryMap.get(p.id) ?? emptySummary(),
  }));
}
