import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CommunityDetailClient } from "@/components/communities/CommunityDetailClient";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";


export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const label = decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());
  return { title: label };
}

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
    <div className="space-y-8">
      <header className="space-y-3 pt-4 sm:pt-8">
        <nav aria-label="Breadcrumb" className="dr-meta-row">
          <Link
            href="/communities"
            className="font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Komunitas
          </Link>
          <span aria-hidden="true">/</span>
          <span>{community.name}</span>
        </nav>

        <h1 className="font-editorial text-3xl leading-[1.15] tracking-tight sm:text-4xl">
          {community.name}
        </h1>
        {community.description && (
          <p
            className="max-w-[60ch] text-sm leading-relaxed sm:text-base"
            style={{ color: "var(--dr-muted)" }}
          >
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
