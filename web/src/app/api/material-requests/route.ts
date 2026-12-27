import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const requestSchema = z.object({
  organSystem: z.string().trim().max(80).optional().default("Umum"),
  topic: z
    .string()
    .trim()
    .min(3, "Topik materi minimal 3 karakter.")
    .max(140, "Topik materi maksimal 140 karakter."),
  note: z.string().trim().max(600, "Catatan maksimal 600 karakter.").optional().default(""),
});

export async function GET() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("material_requests")
    .select("id, requester_label, organ_system, topic, note, status, created_at")
    .order("created_at", { ascending: false })
    .limit(12);

  if (error) {
    return NextResponse.json({ ok: true, items: [] });
  }
  return NextResponse.json({ ok: true, items: data ?? [] });
}

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = requestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Usulan materi tidak valid." },
        { status: 400 }
      );
    }

    const cookieStore = await cookies();
    const hasAuthCookie = cookieStore
      .getAll()
      .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

    const supabase = await createClient();
    const user = hasAuthCookie ? (await supabase.auth.getUser()).data.user : null;

    let requesterLabel = "Sejawat Tamu";
    if (user) {
      const { data: prof } = await supabase
        .from("profiles")
        .select("handle")
        .eq("id", user.id)
        .maybeSingle();
      if (prof?.handle) requesterLabel = `@${prof.handle.replace(/^@+/, "")}`;
    }

    const organSystem = parsed.data.organSystem || "Umum";
    const { data: inserted, error } = await supabase
      .from("material_requests")
      .insert({
        user_id: user?.id ?? null,
        requester_label: requesterLabel,
        organ_system: organSystem,
        topic: parsed.data.topic,
        note: parsed.data.note,
      })
      .select("id, requester_label, organ_system, topic, note, status, created_at")
      .single();

    if (error || !inserted) {
      return NextResponse.json(
        { ok: false, error: "Gagal menyimpan usulan. Pastikan migrasi SQL 0007 sudah dijalankan." },
        { status: 500 }
      );
    }

    return NextResponse.json({ ok: true, item: inserted }, { status: 201 });
  } catch (err) {
    console.error("[api/material-requests]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
