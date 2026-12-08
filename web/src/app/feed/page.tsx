import { cookies } from "next/headers";
import Link from "next/link";
import { FeedClient } from "@/components/feed/FeedClient";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUserProfile, FeedPost } from "@/types/social";

export default async function FeedPage() {
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  const supabase = await createClient();

  const feedPromise = supabase
    .from("feed_posts_view")
    .select(
      "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(16);

  const [authRes, feedRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } }),
    feedPromise,
  ]);

  const user = authRes.data.user;
  let currentUser: CurrentUserProfile | null = null;
  if (user) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, handle, display_name, bio, academic_affiliation, education_stage, default_identity_mode")
      .eq("id", user.id)
      .maybeSingle();
    if (prof) {
      currentUser = {
        id: prof.id,
        handle: prof.handle,
        display_name: prof.display_name,
        bio: prof.bio ?? "",
        academic_affiliation: prof.academic_affiliation ?? "",
        education_stage: prof.education_stage ?? "preklinik",
        default_identity_mode:
          prof.default_identity_mode === "professional" ? "professional" : "pseudonymous",
      };
    }
  }

  const rows = (feedRes.data ?? []) as FeedPost[];
  const hasMore = rows.length > 15;
  const rawPosts = hasMore ? rows.slice(0, 15) : rows;
  const initialPosts = await hydrateFeedPosts(supabase, rawPosts, user?.id ?? null);
  const initialCursor =
    hasMore && initialPosts.length > 0 ? initialPosts[initialPosts.length - 1].created_at : null;

  return (
    <div className="mx-auto max-w-[620px]">
      <header className="flex items-baseline justify-between gap-4 pb-4 pt-2 sm:pt-4">
        <h1 className="font-editorial text-3xl leading-none tracking-tight sm:text-4xl">
          Feed
        </h1>
        <Link
          href="/ranking"
          className="text-xs font-medium hover:underline sm:text-sm"
          style={{ color: "var(--dr-forest)" }}
        >
          Peringkat
        </Link>
      </header>

      <FeedClient
        initialPosts={initialPosts}
        initialCursor={initialCursor}
        currentUser={currentUser}
      />
    </div>
  );
}
