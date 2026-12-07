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
    <div className="space-y-6">
      <header>
        <p
          className="text-xs font-bold tracking-widest uppercase"
          style={{ color: "var(--dr-terracotta)" }}
        >
          TOP GLOBAL POSTTEST
        </p>
        <h1 className="font-editorial mt-1 text-3xl">Papan Peringkat Sejawat</h1>
        <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
          Kompetisi sehat lintas kampus berbasis skor Posttest percobaan pertama yang dinilai di server.
        </p>
      </header>

      <RankingClient initialData={initialData} userCampus={userCampus} />
    </div>
  );
}
