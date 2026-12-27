import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const createCommunitySchema = z.object({
  name: z.string().trim().min(3, "Nama komunitas minimal 3 karakter.").max(100),
  category: z
    .enum(["faculty", "study_group", "specialty", "research", "exam_prep", "case_discussion", "general"])
    .default("study_group"),
  description: z.string().trim().max(1000).optional().default(""),
  visibility: z.enum(["public", "restricted", "private"]).default("public"),
});

function toSlug(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const category = searchParams.get("category");
    const supabase = await createClient();

    let query = supabase
      .from("communities")
      .select("id, slug, name, category, description, visibility, created_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(50);

    if (category && category !== "all") {
      query = query.eq("category", category);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ ok: false, error: "Gagal memuat daftar komunitas." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, items: data ?? [] });
  } catch (err) {
    console.error("[api/communities]", err);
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
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk membuat komunitas." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = createCommunitySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data komunitas tidak valid." },
        { status: 400 }
      );
    }

    const { name, category, description, visibility } = parsed.data;
    const baseSlug = toSlug(name);
    if (baseSlug.length < 2) {
      return NextResponse.json({ ok: false, error: "Nama komunitas tidak valid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: existing } = await admin
      .from("communities")
      .select("id")
      .eq("slug", baseSlug)
      .maybeSingle();

    const finalSlug = existing
      ? `${baseSlug.slice(0, 52)}-${Math.random().toString(36).slice(2, 6)}`
      : baseSlug;

    const { data: community, error: insErr } = await admin
      .from("communities")
      .insert({
        slug: finalSlug,
        name,
        category,
        description,
        visibility,
        created_by: user.id,
      })
      .select("id, slug, name, category, description, visibility, created_at")
      .single();

    if (insErr || !community) {
      return NextResponse.json({ ok: false, error: "Gagal membuat komunitas." }, { status: 500 });
    }

    await Promise.all([
      admin.from("community_members").insert({
        community_id: community.id,
        user_id: user.id,
        role: "admin",
        status: "active",
      }),
      admin.from("community_channels").insert({
        community_id: community.id,
        slug: "diskusi-umum",
        name: "Diskusi Umum",
        description: "Ruang percakapan utama komunitas",
        sort_order: 0,
      }),
    ]);

    return NextResponse.json({ ok: true, community }, { status: 201 });
  } catch (err) {
    console.error("[api/communities]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
