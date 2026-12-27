import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const reportSchema = z.object({
  targetType: z.enum(["post", "comment", "profile", "community", "message"]),
  targetId: z.string().uuid(),
  reason: z.enum([
    "patient_privacy_violation",
    "medical_misinformation",
    "harassment",
    "spam",
    "inappropriate_content",
    "other",
  ]),
  details: z.string().trim().max(1000).optional().default(""),
});

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk melaporkan konten." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data laporan tidak valid." },
        { status: 400 }
      );
    }

    const { targetType, targetId, reason, details } = parsed.data;
    const { error } = await supabase.from("reports").insert({
      reporter_id: user.id,
      target_type: targetType,
      target_id: targetId,
      reason,
      details,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: "Gagal mengirim laporan." }, { status: 500 });
    }

    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (err) {
    console.error("[api/reports]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
