import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import {
  getRankingData,
  type RankingPeriod,
  type RankingScope,
} from "@/lib/ranking/leaderboard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const periodParam = searchParams.get("period");
    const scopeParam = searchParams.get("scope");
    const campus = searchParams.get("campus") ?? "";
    const subject = searchParams.get("subject") ?? "";

    const period: RankingPeriod = periodParam === "monthly" ? "monthly" : "all";
    const scope: RankingScope =
      scopeParam === "preklinik" ||
      scopeParam === "koas" ||
      scopeParam === "campus" ||
      scopeParam === "materi"
        ? scopeParam
        : "global";

    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

    let currentUserId: string | null = null;
    if (hasAuthCookie) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      currentUserId = user?.id ?? null;
    }

    const data = await getRankingData({
      period,
      scope,
      campus,
      subject,
      currentUserId,
    });

    const headers: Record<string, string> = hasAuthCookie
      ? { "Cache-Control": "private, no-store, max-age=0" }
      : { "Cache-Control": "public, s-maxage=60, stale-while-revalidate=60" };

    return NextResponse.json({ ok: true, ...data }, { headers });
  } catch (err) {
    console.error("[api/ranking]", err);
    return NextResponse.json(
      { ok: false, error: "Gagal memuat papan peringkat." },
      { status: 500 }
    );
  }
}
