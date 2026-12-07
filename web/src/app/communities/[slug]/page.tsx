import Link from "next/link";
import { notFound } from "next/navigation";
import { CommunityDetailClient } from "@/components/communities/CommunityDetailClient";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export default async function CommunityDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: community } = await supabase
    .from("communities")
    .select("id, slug, name, category, description, visibility")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  if (!community) notFound();

  const [countRes, memberRes, postsRes] = await Promise.all([
    supabase
      .from("community_members")
      .select("*", { count: "exact", head: true })
      .eq("community_id", community.id)
      .eq("status", "active"),
    user
      ? supabase
          .from("community_members")
          .select("status")
          .eq("community_id", community.id)
          .eq("user_id", user.id)
          .eq("status", "active")
          .maybeSingle()
      : Promise.resolve({ data: null }),
    supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .eq("community_id", community.id)
      .order("created_at", { ascending: false })
      .limit(25),
  ]);

  return (
    <div className="space-y-6">
      <nav className="text-xs" style={{ color: "var(--dr-muted)" }}>
        <Link href="/communities" className="font-semibold hover:underline" style={{ color: "var(--dr-forest)" }}>
          Communities
        </Link>{" "}
        / <span>{community.name}</span>
      </nav>

      <header
        className="rounded-2xl border p-6"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <h1 className="font-editorial text-3xl">{community.name}</h1>
        {community.description && (
          <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            {community.description}
          </p>
        )}
      </header>

      <CommunityDetailClient
        slug={community.slug}
        initialJoined={Boolean(memberRes.data)}
        initialMemberCount={countRes.count ?? 0}
        initialPosts={(postsRes.data ?? []) as FeedPost[]}
        isLoggedIn={Boolean(user)}
      />
    </div>
  );
}
