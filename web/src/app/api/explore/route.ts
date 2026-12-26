import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const q = (searchParams.get("q") ?? "").trim().slice(0, 80);
    const supabase = await createClient();

    if (!q) {
      const [postsRes, commRes] = await Promise.all([
        supabase
          .from("feed_posts_view")
          .select(
            "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
          )
          .order("created_at", { ascending: false })
          .limit(10),
        supabase
          .from("communities")
          .select("id, slug, name, category, description")
          .is("deleted_at", null)
          .order("created_at", { ascending: true })
          .limit(6),
      ]);

      return NextResponse.json({
        ok: true,
        posts: postsRes.data ?? [],
        profiles: [],
        communities: commRes.data ?? [],
      });
    }

    const pattern = `%${q.replace(/[%_]/g, "")}%`;
    const [postsRes, profRes, commRes] = await Promise.all([
      supabase
        .from("feed_posts_view")
        .select(
          "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
        )
        .ilike("content", pattern)
        .order("created_at", { ascending: false })
        .limit(15),
      supabase
        .from("profiles")
        .select("id, handle, display_name, bio, education_stage, academic_affiliation")
        .or(`handle.ilike.${pattern},display_name.ilike.${pattern},academic_affiliation.ilike.${pattern}`)
        .limit(10),
      supabase
        .from("communities")
        .select("id, slug, name, category, description")
        .is("deleted_at", null)
        .or(`name.ilike.${pattern},description.ilike.${pattern}`)
        .limit(10),
    ]);

    return NextResponse.json({
      ok: true,
      posts: postsRes.data ?? [],
      profiles: profRes.data ?? [],
      communities: commRes.data ?? [],
    });
  } catch (err) {
    console.error("[api/explore]", err);
    return NextResponse.json({ ok: false, error: "Gagal melakukan pencarian." }, { status: 500 });
  }
}
