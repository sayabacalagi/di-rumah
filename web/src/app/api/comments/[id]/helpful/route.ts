import { NextResponse } from "next/server";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function PATCH(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const { id: commentId } = await context.params;
    const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
    if (!UUID_RE.test(commentId)) {
      return NextResponse.json({ ok: false, error: "ID komentar tidak valid." }, { status: 400 });
    }
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: comment } = await admin
      .from("comments")
      .select("id, post_id, is_helpful")
      .eq("id", commentId)
      .is("deleted_at", null)
      .maybeSingle();

    if (!comment) {
      return NextResponse.json({ ok: false, error: "Komentar tidak ditemukan." }, { status: 404 });
    }

    const { data: post } = await admin
      .from("posts")
      .select("author_id")
      .eq("id", comment.post_id)
      .maybeSingle();

    if (!post || post.author_id !== user.id) {
      return NextResponse.json(
        { ok: false, error: "Hanya pembuat diskusi yang dapat menandai Helpful Answer." },
        { status: 403 }
      );
    }

    const nextHelpful = !comment.is_helpful;
    const { error: updErr } = await admin
      .from("comments")
      .update({ is_helpful: nextHelpful })
      .eq("id", commentId);

    if (updErr) {
      return NextResponse.json({ ok: false, error: "Gagal memperbarui status Helpful." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, isHelpful: nextHelpful });
  } catch (err) {
    console.error("[api/comments/[id]/helpful]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
