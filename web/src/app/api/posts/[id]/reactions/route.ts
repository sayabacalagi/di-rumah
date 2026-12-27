import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const toggleSchema = z.object({
  reactionType: z.enum(["appreciate", "learned", "helpful", "support", "relatable"]),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: postId } = await context.params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: rows, error } = await supabase
    .from("reactions")
    .select("user_id, reaction_type")
    .eq("post_id", postId);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memuat reaksi." }, { status: 500 });
  }

  const counts: Record<string, number> = {
    appreciate: 0,
    learned: 0,
    helpful: 0,
    support: 0,
    relatable: 0,
  };
  const mine: string[] = [];

  for (const r of rows ?? []) {
    if (r.reaction_type in counts) {
      counts[r.reaction_type] += 1;
    }
    if (user && r.user_id === user.id) {
      mine.push(r.reaction_type);
    }
  }

  let bookmarked = false;
  if (user) {
    const { data: bm } = await supabase
      .from("bookmarks")
      .select("post_id")
      .eq("user_id", user.id)
      .eq("post_id", postId)
      .maybeSingle();
    bookmarked = Boolean(bm);
  }

  return NextResponse.json({ ok: true, counts, mine, bookmarked });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: postId } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk memberi reaksi." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Tipe reaksi tidak valid." }, { status: 400 });
    }

    const { reactionType } = parsed.data;
    const { data: existing } = await supabase
      .from("reactions")
      .select("id")
      .eq("user_id", user.id)
      .eq("post_id", postId)
      .eq("reaction_type", reactionType)
      .maybeSingle();

    if (existing) {
      await supabase.from("reactions").delete().eq("id", existing.id);
      return NextResponse.json({ ok: true, active: false, reactionType });
    }

    const { error: insErr } = await supabase.from("reactions").insert({
      user_id: user.id,
      post_id: postId,
      reaction_type: reactionType,
    });

    if (insErr) {
      return NextResponse.json({ ok: false, error: "Gagal menyimpan reaksi." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, active: true, reactionType });
  } catch (err) {
    console.error("[api/posts/[id]/reactions]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
