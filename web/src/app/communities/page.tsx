import type { Metadata } from "next";
import {
  CommunitiesHubClient,
  type CommunityCategoryTab,
  type CommunityHubItem,
} from "@/components/communities/CommunitiesHubClient";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER = [
  "exam_prep",
  "case_discussion",
  "study_group",
  "faculty",
  "specialty",
  "research",
  "general",
  "dominion",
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


export const metadata: Metadata = {
  title: "Komunitas",
};

export default async function CommunitiesPage() {
  const supabase = await createClient();
  const [authRes, commRes, membersRes] = await Promise.all([
    supabase.auth.getUser(),
    supabase
      .from("communities")
      .select("id, slug, name, category, description")
      .is("deleted_at", null)
      .order("name", { ascending: true })
      .limit(120),
    supabase
      .from("community_members")
      .select("community_id, user_id")
      .eq("status", "active")
      .limit(2000),
  ]);

  const user = authRes.data.user;
  const list = (commRes.data ?? []) as CommunityRow[];

  const countMap = new Map<string, number>();
  const joinedSet = new Set<string>();
  for (const row of membersRes.data ?? []) {
    const cid = String(row.community_id);
    countMap.set(cid, (countMap.get(cid) ?? 0) + 1);
    if (user && String(row.user_id) === user.id) {
      joinedSet.add(cid);
    }
  }

  const catRank = (cat: string) => {
    const idx = (CATEGORY_ORDER as readonly string[]).indexOf(cat);
    return idx === -1 ? 99 : idx;
  };

  const items: CommunityHubItem[] = list
    .map((c) => {
      const cat = c.category || "general";
      return {
        id: c.id,
        slug: c.slug,
        name: c.name,
        category: cat,
        categoryLabel: CAT_LABEL[cat] ?? cat,
        description: c.description,
        memberCount: countMap.get(c.id) ?? 0,
        isJoined: joinedSet.has(c.id),
      };
    })
    .sort((a, b) => {
      const diff = catRank(a.category) - catRank(b.category);
      if (diff !== 0) return diff;
      return a.name.localeCompare(b.name, "id");
    });

  const catCounts = new Map<string, number>();
  for (const item of items) {
    catCounts.set(item.category, (catCounts.get(item.category) ?? 0) + 1);
  }

  const orderedCategories: CommunityCategoryTab[] = [
    ...CATEGORY_ORDER.filter((k) => catCounts.has(k)),
    ...Array.from(catCounts.keys()).filter(
      (k) => !(CATEGORY_ORDER as readonly string[]).includes(k)
    ),
  ].map((key) => ({
    key,
    label: CAT_LABEL[key] ?? key,
    count: catCounts.get(key) ?? 0,
  }));

  return (
    <div className="dr-reveal pb-8 pt-2 sm:pt-4">
      <h1 className="sr-only">Komunitas &amp; Circle Belajar</h1>
      <CommunitiesHubClient
        communities={items}
        categories={orderedCategories}
        createAction={<CreateCommunityForm isLoggedIn={Boolean(user)} />}
      />
    </div>
  );
}
