import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function POST(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  try {
    const { slug } = await context.params;
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Masuk dulu untuk bergabung ke komunitas." },
        { status: 401 }
      );
    }

    const { data: community } = await supabase
      .from("communities")
      .select("id, visibility, category")
      .eq("slug", slug)
      .is("deleted_at", null)
      .maybeSingle();

    if (!community) {
      return NextResponse.json(
        { ok: false, error: "Komunitas tidak ditemukan." },
        { status: 404 }
      );
    }

    if (community.category === "dominion") {
      return NextResponse.json(
        {
          ok: false,
          error:
            "Dominion ditentukan otomatis berdasarkan wilayah universitas di Pengaturan.",
        },
        { status: 403 }
      );
    }

    const { data: existing } = await supabase
      .from("community_members")
      .select("status")
      .eq("community_id", community.id)
      .eq("user_id", user.id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("community_members")
        .delete()
        .eq("community_id", community.id)
        .eq("user_id", user.id);
      return NextResponse.json({ ok: true, joined: false });
    }

    const status = community.visibility === "public" ? "active" : "pending";
    const { error: joinErr } = await supabase.from("community_members").insert({
      community_id: community.id,
      user_id: user.id,
      role: "member",
      status,
    });

    if (joinErr) {
      return NextResponse.json(
        { ok: false, error: "Gagal bergabung ke komunitas." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, joined: true, status });
  } catch (err) {
    console.error("[api/communities/[slug]/membership]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan server." },
      { status: 500 }
    );
  }
}
