import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const equipSchema = z.object({
  itemId: z.string().min(1).max(80),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = equipSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Data aksesoris tidak valid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: item } = await admin
      .from("shop_items")
      .select("id, category, tier, cost_points")
      .eq("id", parsed.data.itemId)
      .maybeSingle();

    if (!item) {
      return NextResponse.json({ ok: false, error: "Item tidak ditemukan." }, { status: 404 });
    }

    const isFreeDefault =
      (item.tier === "points" || item.tier === "free") && Number(item.cost_points ?? 0) === 0;
    if (!isFreeDefault) {
      const { data: owned } = await admin
        .from("user_inventory")
        .select("item_id")
        .eq("user_id", user.id)
        .eq("item_id", item.id)
        .maybeSingle();

      if (!owned) {
        return NextResponse.json(
          { ok: false, error: "Miliki item ini di Toko terlebih dahulu sebelum dipakai." },
          { status: 403 }
        );
      }
    }

    const columnMap: Record<string, string> = {
      frame: "equipped_frame",
      banner: "equipped_banner",
      theme: "equipped_theme",
      avatar: "equipped_avatar",
    };
    const col = columnMap[item.category];
    if (!col) {
      return NextResponse.json({ ok: false, error: "Kategori tidak dikenali." }, { status: 400 });
    }

    const { error: updErr } = await admin
      .from("profiles")
      .update({ [col]: item.id })
      .eq("id", user.id);

    if (updErr) {
      return NextResponse.json({ ok: false, error: "Gagal memasang aksesoris." }, { status: 500 });
    }

    return NextResponse.json({ ok: true, category: item.category, equippedId: item.id });
  } catch (err) {
    console.error("[api/shop/equip]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
