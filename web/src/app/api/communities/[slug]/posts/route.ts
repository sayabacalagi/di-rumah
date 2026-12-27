import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const postSchema = z.object({
  content: z.string().trim().min(3, "Tulisan minimal 3 karakter.").max(5000),
  identityMode: z.enum(["pseudonymous", "professional", "anonymous"]).default("pseudonymous"),
  postType: z.enum(["discussion", "note", "experience", "checkin"]).default("discussion"),
  referenceSource: z.string().trim().max(240).optional().default(""),
});

export async function POST(
  req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk mengirim diskusi." }, { status: 401 });
    }

    const { data: community } = await supabase
      .from("communities")
      .select("id, slug, name, category")
      .eq("slug", slug)
      .is("deleted_at", null)
      .maybeSingle();

    if (!community) {
      return NextResponse.json({ ok: false, error: "Komunitas tidak ditemukan." }, { status: 404 });
    }

    const body = await req.json().catch(() => null);
    const parsed = postSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Isi tulisan tidak valid." },
        { status: 400 }
      );
    }

    const { content, postType, referenceSource } = parsed.data;
    const identityMode = "pseudonymous" as const;

    // Untuk komunitas non-Dominion, semua user login otomatis bisa langsung berdiskusi tanpa perlu tombol Gabung
    if (community.category !== "dominion") {
      try {
        const admin = createAdminClient();
        await admin.from("community_members").upsert(
          { community_id: community.id, user_id: user.id, role: "member", status: "active" },
          { onConflict: "community_id,user_id", ignoreDuplicates: true }
        );
      } catch (err) {
        console.error("[api/communities/[slug]/posts]", err);
        // Lanjutkan; jika sudah anggota atau RLS mengizinkan, insert tetap berhasil
      }
    }
    const { data: inserted, error: insErr } = await supabase
      .from("posts")
      .insert({
        author_id: user.id,
        community_id: community.id,
        identity_mode: identityMode,
        is_anonymous: false,
        post_type: postType,
        medical_label: postType === "note" ? "student_notes" : "community_discussion",
        content,
        reference_meta: referenceSource ? { source: referenceSource } : null,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      return NextResponse.json(
        { ok: false, error: "Pastikan kamu sudah bergabung di komunitas ini sebelum mengirim diskusi." },
        { status: 403 }
      );
    }

    // Kirim notifikasi ke anggota aktif komunitas (selain pengirim)
    try {
      const admin = createAdminClient();
      const [{ data: members }, { data: senderProf }] = await Promise.all([
        admin
          .from("community_members")
          .select("user_id")
          .eq("community_id", community.id)
          .eq("status", "active")
          .neq("user_id", user.id)
          .limit(200),
        admin.from("profiles").select("handle").eq("id", user.id).maybeSingle(),
      ]);

      const senderLabel =
        senderProf?.handle ?? "@sejawat";
      const basePayload = {
        communitySlug: community.slug,
        communityName: community.name,
        senderHandle: senderLabel,
        preview: content.slice(0, 80),
      };

      if ((members ?? []).length > 0) {
        const rows = (members ?? []).map((m) => ({
          recipient_id: m.user_id,
          actor_id: user.id,
          type: "community_post",
          entity_id: inserted.id,
          payload: basePayload,
        }));

        const { error: notifErr } = await admin.from("notifications").insert(rows);
        if (notifErr) {
          await admin.from("notifications").insert(
            rows.map((r) => ({ ...r, type: "community" }))
          );
        }
      }
    } catch (err) {
      console.error("[api/communities/[slug]/posts]", err);
      // Jangan gagalkan pengiriman post jika notifikasi gagal dicatat
    }

    const { data: safePost } = await supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .eq("id", inserted.id)
      .single();

    return NextResponse.json({ ok: true, post: safePost }, { status: 201 });
  } catch (err) {
    console.error("[api/communities/[slug]/posts]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
