import type { Metadata } from "next";
import { RankingClient } from "@/components/ranking/RankingClient";
import { getRankingData } from "@/lib/ranking/leaderboard";
import { createClient } from "@/lib/supabase/server";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";


export const metadata: Metadata = {
  title: "Papan progres sejawat",
};

export default async function RankingPage() {
  await requireCompleteProfile();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let userCampus = "";
  if (user) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("academic_affiliation")
      .eq("id", user.id)
      .maybeSingle();
    userCampus = (prof?.academic_affiliation ?? "").trim();
  }

  const initialData = await getRankingData({
    period: "all",
    scope: "global",
    campus: "",
    currentUserId: user?.id ?? null,
  });

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Papan peringkat</h1>
      <RankingClient initialData={initialData} userCampus={userCampus} />
    </div>
  );
}
