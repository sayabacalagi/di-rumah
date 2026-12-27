import { cookies } from "next/headers";
import { IndonesiaDominionMapClient } from "@/components/communities/IndonesiaDominionMapClient";
import type { Metadata } from "next";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";
import {
  CommunitiesHubClient,
  type CommunityCategoryGroup,
  type CommunityHubItem,
  type PopularThreadItem,
  type UserDominionInfo,
} from "@/components/communities/CommunitiesHubClient";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";
import { getDominionByCampus } from "@/lib/constants/fk";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Tongkrongan dan Dominion FK",
};

const OPEN_CATEGORY_ORDER = [
  "exam_prep",
  "case_discussion",
  "study_group",
  "faculty",
  "specialty",
  "research",
  "general",
] as const;

const CAT_LABEL: Record<string, string> = {
  faculty: "Fakultas",
  study_group: "Kelompok Belajar",
  exam_prep: "OSCE & UKMPPD",
  case_discussion: "Kasus Klinis",
  specialty: "Spesialis",
  research: "Riset",
  general: "Umum",
  dominion: "Dominion",
};

interface CommunityRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string | null;
}

export default async function CommunitiesPage() {
  await requireCompleteProfile();
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));
  const supabase = await createClient();
  const [authRes, commRes, membersRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null }, error: null }),
    supabase
      .from("communities")
      .select("id, slug, name, category, description")
      .is("deleted_at", null)
      .order("name", { ascending: true })
      .limit(120),
    supabase.rpc("get_community_member_counts"),
  ]);

  const user = authRes.data.user;
  const list = (commRes.data ?? []) as CommunityRow[];

  let userCampus: string | null = null;
  const joinedSet = new Set<string>();
  if (user) {
    const [profileRes, myMembersRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("academic_affiliation")
        .eq("id", user.id)
        .maybeSingle(),
      supabase
        .from("community_members")
        .select("community_id")
        .eq("user_id", user.id)
        .eq("status", "active"),
    ]);
    userCampus = profileRes.data?.academic_affiliation
      ? String(profileRes.data.academic_affiliation)
      : null;
    for (const row of myMembersRes.data ?? []) {
      joinedSet.add(String(row.community_id));
    }
  }

  const countMap = new Map<string, number>();
  for (const row of (membersRes.data ?? []) as Array<{
    community_id: string;
    member_count: number;
  }>) {
    countMap.set(String(row.community_id), Number(row.member_count) || 0);
  }

  // 1. Dominion khusus wilayah universitas user
  const dominionRows = list.filter((c) => c.category === "dominion");
  const targetDominion = userCampus ? getDominionByCampus(userCampus) : null;
  const matchedDominion =
    (targetDominion
      ? dominionRows.find((r) => r.slug === targetDominion.slug)
      : null) ??
    (user ? dominionRows.find((r) => joinedSet.has(r.id)) : null) ??
    null;

  const userDominion: UserDominionInfo | null = matchedDominion
    ? {
        slug: matchedDominion.slug,
        name: matchedDominion.name,
        description: matchedDominion.description,
        memberCount: countMap.get(matchedDominion.id) ?? 0,
      }
    : null;

  // 2. Kelompokkan board terbuka (non-dominion)
  const openRows = list.filter((c) => c.category !== "dominion");
  const openById = new Map(openRows.map((c) => [c.id, c]));
  const grouped = new Map<string, CommunityHubItem[]>();

  for (const c of openRows) {
    const cat = c.category || "general";
    const arr = grouped.get(cat) ?? [];
    arr.push({
      id: c.id,
      slug: c.slug,
      name: c.name,
      category: cat,
      categoryLabel: CAT_LABEL[cat] ?? cat,
      description: c.description,
      memberCount: countMap.get(c.id) ?? 0,
      isJoined: joinedSet.has(c.id),
    });
    grouped.set(cat, arr);
  }

  const groups: CommunityCategoryGroup[] = [
    ...OPEN_CATEGORY_ORDER.filter((k) => grouped.has(k)),
    ...Array.from(grouped.keys()).filter(
      (k) => !(OPEN_CATEGORY_ORDER as readonly string[]).includes(k)
    ),
  ].map((key) => ({
    key,
    label: CAT_LABEL[key] ?? key,
    items: (grouped.get(key) ?? []).sort((a, b) => a.name.localeCompare(b.name, "id")),
  }));

  // 3. Ambil Thread Populer dari board terbuka (+ Dominion user jika ada)
  const allowedIds = openRows.map((c) => c.id);
  if (matchedDominion) allowedIds.push(matchedDominion.id);

  let popularThreads: PopularThreadItem[] = [];
  if (allowedIds.length > 0) {
    const { data: postRows } = await supabase
      .from("feed_posts_view")
      .select("id, community_id, author_display_name, author_handle, is_anonymous, content, created_at")
      .in("community_id", allowedIds)
      .order("created_at", { ascending: false })
      .limit(12);

    const posts = postRows ?? [];
    const postIds = posts.map((p) => String(p.id));
    const replyCountMap = new Map<string, number>();

    if (postIds.length > 0) {
      const { data: commentRows } = await supabase.rpc("get_post_reply_counts", {
        p_post_ids: postIds,
      });
      for (const r of (commentRows ?? []) as Array<{
        post_id: string;
        reply_count: number;
      }>) {
        replyCountMap.set(String(r.post_id), Number(r.reply_count) || 0);
      }
    }

    popularThreads = posts
      .map((p) => {
        const cid = String(p.community_id);
        const board =
          openById.get(cid) ?? (matchedDominion?.id === cid ? matchedDominion : null);
        if (!board) return null;
        const pid = String(p.id);
        return {
          id: pid,
          shortNo: pid.replace(/-/g, "").slice(0, 7),
          boardSlug: board.slug,
          boardName: board.name,
          authorLabel: p.is_anonymous
            ? "Anonim"
            : String(p.author_display_name || p.author_handle || "Sejawat"),
          content: String(p.content || ""),
          replyCount: replyCountMap.get(pid) ?? 0,
          createdAt: String(p.created_at || ""),
        };
      })
      .filter((x): x is PopularThreadItem => Boolean(x))
      .sort((a, b) => b.replyCount - a.replyCount)
      .slice(0, 8);
  }

  return (
    <div className="dr-reveal space-y-6 pb-8 pt-2 sm:pt-4">
      <h1 className="sr-only">Komunitas</h1>
      <CommunitiesHubClient
        groups={groups}
        popularThreads={popularThreads}
        userDominion={userDominion}
        userCampus={userCampus}
        isLoggedIn={Boolean(user)}
        createAction={<CreateCommunityForm isLoggedIn={Boolean(user)} />}
      />
      <IndonesiaDominionMapClient userDominionSlug={userDominion?.slug ?? null} />
    </div>
  );
}
