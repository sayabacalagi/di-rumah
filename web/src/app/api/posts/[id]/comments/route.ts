import { NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeGifAttachment } from "@/lib/feed/gif";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const commentSchema = z.object({
  content: z
    .string()
    .trim()
    .max(2500, "Balasan maksimal 2500 karakter.")
    .optional()
    .default(""),
  identityMode: z.enum(["pseudonymous", "professional", "anonymous"]).default("pseudonymous").transform(() => "pseudonymous" as const),
  parentCommentId: z.string().uuid().nullable().optional().default(null),
  referenceSource: z.string().trim().max(240).optional().default(""),
  gif: z.unknown().optional().nullable(),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id: postId } = await context.params;
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("feed_comments_view")
    .select(
      "id, post_id, parent_comment_id, public_author_id, author_display_name, author_handle, identity_mode, is_anonymous, is_owner, content, reference_meta, is_helpful, created_at"
    )
    .eq("post_id", postId)
    .order("is_helpful", { ascending: false })
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memuat komentar." }, { status: 500 });
  }

  return NextResponse.json({ ok: true, items: data ?? [] });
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
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk membalas diskusi." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = commentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Isi balasan tidak valid." },
        { status: 400 }
      );
    }

    const { content, identityMode, parentCommentId, referenceSource, gif } = parsed.data;
    const safeGif = sanitizeGifAttachment(gif);
    if (!safeGif && content.length < 2) {
      return NextResponse.json(
        { ok: false, error: "Balasan minimal 2 karakter atau lampirkan GIF." },
        { status: 400 }
      );
    }

    const referenceMeta =
      referenceSource || safeGif
        ? {
            ...(referenceSource ? { source: referenceSource } : {}),
            ...(safeGif ? { gif: safeGif } : {}),
          }
        : null;

    const { data: inserted, error: insErr } = await supabase
      .from("comments")
      .insert({
        post_id: postId,
        parent_comment_id: parentCommentId,
        author_id: user.id,
        identity_mode: identityMode,
        is_anonymous: false,
        content: content || (safeGif ? (safeGif.alt || "GIF") : ""),
        reference_meta: referenceMeta,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      return NextResponse.json({ ok: false, error: "Gagal mengirim balasan." }, { status: 500 });
    }

    // Kirim notifikasi langsung ke pemilik post dan/atau penulis komentar induk
    try {
      const admin = createAdminClient();
      const [postRes, parentRes, senderRes] = await Promise.all([
        admin.from("posts").select("author_id").eq("id", postId).maybeSingle(),
        parentCommentId
          ? admin.from("comments").select("author_id").eq("id", parentCommentId).maybeSingle()
          : Promise.resolve({ data: null }),
        admin.from("profiles").select("handle").eq("id", user.id).maybeSingle(),
      ]);

      const senderLabel =
        senderRes.data?.handle ?? "@sejawat";
      const notifRows: Array<{
        recipient_id: string;
        actor_id: string;
        type: string;
        entity_id: string;
        payload: Record<string, string>;
      }> = [];
      const seen = new Set<string>([user.id]);

      const parentAuthorId = parentRes.data?.author_id;
      if (parentAuthorId && !seen.has(parentAuthorId)) {
        seen.add(parentAuthorId);
        notifRows.push({
          recipient_id: parentAuthorId,
          actor_id: user.id,
          type: "reply",
          entity_id: postId,
          payload: { senderHandle: senderLabel, preview: content ? content.slice(0, 80) : "[GIF]" },
        });
      }

      const postAuthorId = postRes.data?.author_id;
      if (postAuthorId && !seen.has(postAuthorId)) {
        seen.add(postAuthorId);
        notifRows.push({
          recipient_id: postAuthorId,
          actor_id: user.id,
          type: "comment",
          entity_id: postId,
          payload: { senderHandle: senderLabel, preview: content ? content.slice(0, 80) : "[GIF]" },
        });
      }

      if (notifRows.length > 0) {
        await admin.from("notifications").insert(notifRows);
      }
    } catch (err) {
      console.error("[api/posts/[id]/comments]", err);
      // Jangan gagalkan pengiriman balasan jika notifikasi gagal dicatat
    }

    const { data: safeComment } = await supabase
      .from("feed_comments_view")
      .select(
        "id, post_id, parent_comment_id, public_author_id, author_display_name, author_handle, identity_mode, is_anonymous, is_owner, content, reference_meta, is_helpful, created_at"
      )
      .eq("id", inserted.id)
      .single();

    return NextResponse.json({ ok: true, comment: safeComment }, { status: 201 });
  } catch (err) {
    console.error("[api/posts/[id]/comments]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
