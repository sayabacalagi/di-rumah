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
    <div className="space-y-10">
      <header className="space-y-2.5 py-6 sm:py-10">
        <h1 className="font-editorial text-3xl leading-[1.15] tracking-tight sm:text-4xl">
          Papan peringkat
        </h1>
        <p className="max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          Kompetisi sehat lintas kampus berbasis skor posttest percobaan pertama.
        </p>
        <p className="dr-meta-row pt-0.5">
          <span>Skor dikunci di server</span>
        </p>
      </header>

      <RankingClient initialData={initialData} userCampus={userCampus} />
    </div>
  );
}
