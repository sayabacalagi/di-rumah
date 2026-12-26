import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getDominionByCampus } from "@/lib/constants/fk";
import { syncUserDominionMembership } from "@/lib/communities/dominion";

const schema = z.object({
  academicAffiliation: z.string().trim().min(2).max(160),
  educationStage: z.string().trim().min(1).max(64).optional(),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();

    if (authErr || !user) {
      return NextResponse.json(
        { ok: false, error: "Sesi berakhir. Silakan masuk kembali." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Pilih asal kampus terlebih dahulu." },
        { status: 400 }
      );
    }

    const campus = parsed.data.academicAffiliation.trim();
    if (!campus || campus.toLowerCase() === "lainnya") {
      return NextResponse.json(
        { ok: false, error: "Pilih asal kampus yang valid (bukan Lainnya)." },
        { status: 400 }
      );
    }

    const updatePayload: {
      academic_affiliation: string;
      education_stage?: string;
    } = {
      academic_affiliation: campus,
    };
    if (parsed.data.educationStage) {
      updatePayload.education_stage = parsed.data.educationStage;
    }

    const { error: upErr } = await supabase
      .from("profiles")
      .update(updatePayload)
      .eq("id", user.id);

    if (upErr) {
      return NextResponse.json(
        { ok: false, error: "Gagal menyimpan profil kampus." },
        { status: 500 }
      );
    }

    try {
      await syncUserDominionMembership(user.id, campus);
    } catch (err) {
      console.error("[api/auth/complete-profile]", err);
      // Aman jika seed Dominion belum aktif
    }

    const dominion = getDominionByCampus(campus);
    return NextResponse.json({ ok: true, dominion });
  } catch (err) {
    console.error("[api/auth/complete-profile]", err);
    return NextResponse.json(
      { ok: false, error: "Terjadi kesalahan saat menyimpan profil." },
      { status: 500 }
    );
  }
}
