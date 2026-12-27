import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { sanitizeGifAttachment } from "@/lib/feed/gif";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createClient } from "@/lib/supabase/server";
import type { FeedPost } from "@/types/social";

const createPostSchema = z.object({
  content: z
    .string()
    .trim()
    .max(5000, "Tulisan maksimal 5000 karakter.")
    .optional()
    .default(""),
  identityMode: z.enum(["pseudonymous", "professional", "anonymous"]).default("pseudonymous").transform(() => "pseudonymous" as const),
  postType: z.enum(["discussion", "note", "experience", "achievement", "checkin"]).default("discussion"),
  medicalLabel: z.enum(["community_discussion", "student_notes"]).default("community_discussion"),
  referenceSource: z.string().trim().max(240).optional().default(""),
  gif: z.unknown().optional().nullable(),
});

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const before = searchParams.get("before");
    const postType = searchParams.get("type");
    const scope = searchParams.get("scope") ?? "all";
    const limitRaw = Number(searchParams.get("limit") ?? "15");
    const limit = Math.min(30, Math.max(5, Number.isFinite(limitRaw) ? limitRaw : 15));

    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

    const supabase = await createClient();
    const user = hasAuthCookie ? (await supabase.auth.getUser()).data.user : null;

    let campusFilter: string | null = null;
    if (scope === "campus") {
      if (!user) {
        return NextResponse.json({
          ok: true,
          items: [],
          nextCursor: null,
          info: "Masuk dengan @handle dan isi FK/kampus di profil untuk melihat feed satu kampus.",
        });
      }

      const { data: prof } = await supabase
        .from("profiles")
        .select("academic_affiliation")
        .eq("id", user.id)
        .maybeSingle();

      const aff = (prof?.academic_affiliation ?? "").trim();
      if (!aff) {
        return NextResponse.json({
          ok: true,
          items: [],
          nextCursor: null,
          info: "Isi Universitas / FK di halaman profilmu terlebih dahulu untuk memakai filter Satu Kampus.",
        });
      }
      campusFilter = aff;
    }

    let query = supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .order("created_at", { ascending: false })
      .order("id", { ascending: false })
      .limit(limit + 1);

    if (before) query = query.lt("created_at", before);
    if (postType && postType !== "all") query = query.eq("post_type", postType);
    if (scope === "preklinik" || scope === "koas") query = query.eq("author_stage", scope);
    if (campusFilter) query = query.eq("author_affiliation", campusFilter);

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ ok: false, error: "Gagal memuat feed." }, { status: 500 });
    }

    const rows = (data ?? []) as FeedPost[];
    const hasMore = rows.length > limit;
    const rawItems = hasMore ? rows.slice(0, limit) : rows;
    const items = await hydrateFeedPosts(supabase, rawItems, user?.id ?? null);
    const nextCursor = hasMore && items.length > 0 ? items[items.length - 1].created_at : null;

    return NextResponse.json({ ok: true, items, nextCursor });
  } catch (err) {
    console.error("[api/posts]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Masuk dengan @handle dulu untuk membuat postingan." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = createPostSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Isi postingan tidak valid." },
        { status: 400 }
      );
    }

    const { content, identityMode, postType, medicalLabel, referenceSource, gif } = parsed.data;
    const safeGif = sanitizeGifAttachment(gif);
    if (!safeGif && content.length < 3) {
      return NextResponse.json(
        { ok: false, error: "Tulisan minimal 3 karakter atau lampirkan GIF." },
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
    const isAnonymous = false;

    const { data: inserted, error: insErr } = await supabase
      .from("posts")
      .insert({
        author_id: user.id,
        identity_mode: identityMode,
        is_anonymous: isAnonymous,
        post_type: postType,
        medical_label: medicalLabel,
        content: content || (safeGif ? (safeGif.alt || "GIF") : ""),
        reference_meta: referenceMeta,
      })
      .select("id")
      .single();

    if (insErr || !inserted) {
      console.error("[api/posts] insert failed:", insErr);
      return NextResponse.json(
        {
          ok: false,
          error: insErr?.message
            ? `Gagal menyimpan postingan: ${insErr.message}`
            : "Gagal menyimpan postingan.",
          code: insErr?.code ?? null,
        },
        { status: 500 }
      );
    }

    const { data: safePost } = await supabase
      .from("feed_posts_view")
      .select(
        "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
      )
      .eq("id", inserted.id)
      .single();

    const hydrated = safePost
      ? (await hydrateFeedPosts(supabase, [safePost as FeedPost], user.id))[0]
      : null;

    return NextResponse.json({ ok: true, post: hydrated }, { status: 201 });
  } catch (err) {
    console.error("[api/posts]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
