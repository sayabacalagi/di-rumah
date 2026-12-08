import { RankingClient } from "@/components/ranking/RankingClient";
import { getRankingData } from "@/lib/ranking/leaderboard";
import { createClient } from "@/lib/supabase/server";

export default async function RankingPage() {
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
    <div className="space-y-12">
      <header className="space-y-2.5 pt-6 sm:pt-12">
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Papan peringkat
        </h1>
        <p className="max-w-[55ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          Berbasis skor posttest percobaan pertama.
        </p>
      </header>

      <RankingClient initialData={initialData} userCampus={userCampus} />
    </div>
  );
}
