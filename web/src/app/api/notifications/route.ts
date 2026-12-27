import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getPendingPosttestNotifications } from "@/lib/notifications/pending-posttest";

const markSchema = z.object({
  id: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data, error } = await supabase
    .from("notifications")
    .select("id, type, entity_id, payload, is_read, created_at")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memuat notifikasi." }, { status: 500 });
  }

  const pendingPosttests = await getPendingPosttestNotifications(supabase, user.id);
  return NextResponse.json({ ok: true, items: [...pendingPosttests, ...(data ?? [])] });
}

export async function PATCH(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = markSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Payload tidak valid." }, { status: 400 });
    }

    if (parsed.data.markAll) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("recipient_id", user.id)
        .eq("is_read", false);
      return NextResponse.json({ ok: true });
    }

    if (parsed.data.id) {
      await supabase
        .from("notifications")
        .update({ is_read: true })
        .eq("recipient_id", user.id)
        .eq("id", parsed.data.id);
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/notifications]", err);
    return NextResponse.json({ ok: false, error: "Gagal memperbarui notifikasi." }, { status: 500 });
  }
}
