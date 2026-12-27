import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const followSchema = z.object({
  targetUserId: z.string().uuid(),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk mengikuti sejawat." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = followSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "ID pengguna tidak valid." }, { status: 400 });
    }

    const { targetUserId } = parsed.data;
    if (targetUserId === user.id) {
      return NextResponse.json({ ok: false, error: "Tidak bisa mengikuti akun sendiri." }, { status: 400 });
    }

    const { data: existing } = await supabase
      .from("follows")
      .select("following_id")
      .eq("follower_id", user.id)
      .eq("following_id", targetUserId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("follows")
        .delete()
        .eq("follower_id", user.id)
        .eq("following_id", targetUserId);
      return NextResponse.json({ ok: true, following: false });
    }

    const { error: insErr } = await supabase.from("follows").insert({
      follower_id: user.id,
      following_id: targetUserId,
    });

    if (insErr) {
      return NextResponse.json({ ok: false, error: "Gagal mengikuti akun." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, following: true });
  } catch (err) {
    console.error("[api/follows]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
