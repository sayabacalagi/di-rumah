import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Lock } from "lucide-react";
import {
  CommunityDetailClient,
  type BoardNavLink,
  type BoardReplyItem,
} from "@/components/communities/CommunityDetailClient";
import { getDominionByCampus } from "@/lib/constants/fk";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const supabase = await createClient();
  const { data: community } = await supabase
    .from("communities")
    .select("name, category, description, visibility")
    .eq("slug", slug)
    .is("deleted_at", null)
    .maybeSingle();

  const fallbackLabel = decodeURIComponent(slug)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (ch) => ch.toUpperCase());

  if (!community) {
    return { title: fallbackLabel, robots: { index: false, follow: false } };
  }

  const isPrivateSpace =
    community.category === "dominion" || community.visibility !== "public";

  return {
    title: community.name,
    description:
      community.description?.trim() ||
      `Ruang diskusi ${community.name} di komunitas kedokteran di-rumah.`,
    ...(isPrivateSpace
      ? { robots: { index: false, follow: false } }
      : { alternates: { canonical: `/communities/${slug}` } }),
  };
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

  // Proteksi Dominion: hanya boleh diakses jika sesuai wilayah universitas user
  if (community.category === "dominion") {
    let allowed = false;
    if (user) {
      const [profileRes, memRes] = await Promise.all([
        supabase
          .from("profiles")
          .select("academic_affiliation")
          .eq("id", user.id)
          .maybeSingle(),
        supabase
          .from("community_members")
          .select("status")
          .eq("community_id", community.id)
          .eq("user_id", user.id)
          .eq("status", "active")
          .maybeSingle(),
      ]);
      const campus = profileRes.data?.academic_affiliation
        ? String(profileRes.data.academic_affiliation)
        : null;
      const target = campus ? getDominionByCampus(campus) : null;
      allowed = Boolean(memRes.data) || target?.slug === community.slug;
    }

    if (!allowed) {
      return (
        <div className="mx-auto max-w-lg py-14 text-center space-y-4">
          <div
            className="mx-auto flex h-12 w-12 items-center justify-center rounded-full border"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface-soft)",
              color: "var(--dr-terracotta)",
            }}
          >
            <Lock className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
          </div>
          <h1 className="font-editorial text-2xl">{community.name}</h1>
          <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            Dominion ini khusus untuk sejawat dari wilayah universitas terkait dan tidak bisa
            dipilih secara manual. Lengkapi asal FK di Pengaturan agar otomatis terhubung ke
            Dominion daerahmu.
          </p>
          <div className="flex items-center justify-center gap-3 pt-2">
            <Link
              href="/communities"
              className="inline-flex min-h-[44px] items-center justify-center rounded-full border px-5 text-xs font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[38px]"
              style={{ borderColor: "var(--dr-border)" }}
            >
              ← Kembali ke Boards
            </Link>
            <Link
              href={user ? "/settings" : "/auth"}
              className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-xs font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[38px]"
              style={{
                backgroundColor: "var(--dr-forest)",
                color: "var(--dr-on-primary)",
              }}
            >
              {user ? "Atur Universitas" : "Masuk / Daftar"}
            </Link>
          </div>
        </div>
      );
    }
  }

  const [countRes, memberRes, postsRes, openBoardsRes] = await Promise.all([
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
    supabase
      .from("communities")
      .select("slug, name")
      .is("deleted_at", null)
      .neq("category", "dominion")
      .order("name", { ascending: true })
      .limit(12),
  ]);

  const posts = (postsRes.data ?? []) as FeedPost[];
  const postIds = posts.map((p) => p.id);
  const repliesByPost: Record<string, BoardReplyItem[]> = {};

  if (postIds.length > 0) {
    const { data: replyRows } = await supabase
      .from("feed_comments_view")
      .select(
        "id, post_id, parent_comment_id, author_display_name, author_handle, is_anonymous, is_owner, content, created_at"
      )
      .in("post_id", postIds)
      .order("created_at", { ascending: true })
      .limit(300);

    for (const r of (replyRows ?? []) as BoardReplyItem[]) {
      const pid = String(r.post_id);
      if (!repliesByPost[pid]) repliesByPost[pid] = [];
      repliesByPost[pid].push(r);
    }
  }

  const navBoards: BoardNavLink[] = (openBoardsRes.data ?? []).map((b) => ({
    slug: String(b.slug),
    name: String(b.name),
  }));

  return (
    <div className="dr-reveal mx-auto max-w-5xl pb-10 pt-2">
      <CommunityDetailClient
        slug={community.slug}
        boardName={community.name}
        boardDescription={community.description}
        boardCategory={community.category}
        navBoards={navBoards}
        initialJoined={Boolean(memberRes.data) || community.category === "dominion"}
        initialMemberCount={countRes.count ?? 0}
        initialPosts={posts}
        initialRepliesByPost={repliesByPost}
        isLoggedIn={Boolean(user)}
      />
    </div>
  );
}
