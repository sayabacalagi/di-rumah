import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const reportSchema = z.object({
  questionKey: z.string().min(3).max(240),
  reason: z.string().trim().min(3).max(500),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = reportSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Tuliskan alasan laporan minimal 3 karakter." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const { error } = await supabase.from("neverending_reports").insert({
      user_id: user.id,
      question_key: parsed.data.questionKey,
      reason: parsed.data.reason,
    });

    if (error) {
      return NextResponse.json({ ok: false, error: "Gagal mengirim laporan soal." }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/neverending/report]", err);
    return NextResponse.json({ ok: false, error: "Gagal mengirim laporan soal." }, { status: 500 });
  }
}
