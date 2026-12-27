import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const purchaseSchema = z.object({
  itemId: z.string().min(1).max(80),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json(
        { ok: false, error: "Masuk dengan @handle dulu untuk mengambil atau membeli aksesoris." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = purchaseSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Permintaan item tidak valid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: item } = await admin
      .from("shop_items")
      .select("id, tier, cost_points")
      .eq("id", parsed.data.itemId)
      .maybeSingle();

    if (!item) {
      return NextResponse.json({ ok: false, error: "Item toko tidak ditemukan." }, { status: 404 });
    }

    if (item.tier === "points") {
      const { data: rpcRes, error: rpcErr } = await admin.rpc("purchase_shop_item_with_points", {
        p_user_id: user.id,
        p_item_id: item.id,
      });

      if (rpcErr || !rpcRes) {
        return NextResponse.json({ ok: false, error: "Gagal memproses penukaran poin." }, { status: 500 });
      }

      const resObj = rpcRes as { ok?: boolean; error?: string; newBalance?: number; alreadyOwned?: boolean };
      if (!resObj.ok) {
        return NextResponse.json(
          { ok: false, error: resObj.error || "Poin Belajar belum mencukupi." },
          { status: 400 }
        );
      }

      return NextResponse.json({
        ok: true,
        itemId: item.id,
        alreadyOwned: Boolean(resObj.alreadyOwned),
        pointsBalance: resObj.newBalance,
      });
    }

    // Jalur Supporter / Koin pada fase Closed Beta: catat kepemilikan sebagai supporter_beta
    // sebelum integrasi gateway pembayaran QRIS produksi.
    const { error: invErr } = await admin.from("user_inventory").upsert(
      {
        user_id: user.id,
        item_id: item.id,
        acquired_via: "supporter_beta",
      },
      { onConflict: "user_id,item_id" }
    );

    if (invErr) {
      return NextResponse.json({ ok: false, error: "Gagal menambahkan item Supporter." }, { status: 500 });
    }

    const { data: prof } = await admin
      .from("profiles")
      .select("points_balance")
      .eq("id", user.id)
      .maybeSingle();

    return NextResponse.json({
      ok: true,
      itemId: item.id,
      alreadyOwned: false,
      supporterBetaNote: "Diaktifkan lewat jalur uji Closed Beta (QRIS gateway belum ditagih).",
      pointsBalance: Number(prof?.points_balance ?? 0),
    });
  } catch (err) {
    console.error("[api/shop/purchase]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
