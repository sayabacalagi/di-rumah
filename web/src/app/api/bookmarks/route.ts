import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const bmSchema = z.object({
  postId: z.string().uuid(),
  collectionName: z.string().trim().min(1).max(60).optional().default("Tersimpan"),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data: bms } = await supabase
    .from("bookmarks")
    .select("post_id, collection_name, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  const postIds = (bms ?? []).map((b) => b.post_id);
  if (postIds.length === 0) {
    return NextResponse.json({ ok: true, items: [] });
  }

  const { data: posts } = await supabase
    .from("feed_posts_view")
    .select(
      "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
    )
    .in("id", postIds);

  return NextResponse.json({ ok: true, items: posts ?? [] });
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk menyimpan ke koleksi." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = bmSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Data bookmark tidak valid." }, { status: 400 });
    }

    const { postId, collectionName } = parsed.data;
    const { data: existing } = await supabase
      .from("bookmarks")
      .select("post_id")
      .eq("user_id", user.id)
      .eq("post_id", postId)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("bookmarks")
        .delete()
        .eq("user_id", user.id)
        .eq("post_id", postId);
      return NextResponse.json({ ok: true, bookmarked: false });
    }

    const { error: insErr } = await supabase.from("bookmarks").insert({
      user_id: user.id,
      post_id: postId,
      collection_name: collectionName,
    });

    if (insErr) {
      return NextResponse.json({ ok: false, error: "Gagal menyimpan bookmark." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, bookmarked: true });
  } catch (err) {
    console.error("[api/bookmarks]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
