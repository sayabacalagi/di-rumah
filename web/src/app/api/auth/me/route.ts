import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getTopThreeRankMap } from "@/lib/ranking/leaderboard";
import { createClient } from "@/lib/supabase/server";

export async function GET() {
  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  if (!hasAuthCookie) {
    return NextResponse.json({ ok: true, user: null });
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: true, user: null });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, handle, display_name, bio, academic_affiliation, education_stage, default_identity_mode")
    .eq("id", user.id)
    .maybeSingle();

  const rankMap = await getTopThreeRankMap();
  return NextResponse.json({ ok: true, user: profile ? { ...profile, rank: rankMap.get(user.id) ?? null } : null });
}
