import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const sendSchema = z.object({
  content: z.string().trim().min(1, "Pesan tidak boleh kosong.").max(3000),
});

export async function GET(
  _req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  const { conversationId } = await context.params;
  if (!UUID_RE.test(conversationId)) {
    return NextResponse.json({ ok: false, error: "ID percakapan tidak valid." }, { status: 400 });
  }
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data: messages, error } = await supabase
    .from("messages")
    .select("id, conversation_id, sender_id, content, created_at")
    .eq("conversation_id", conversationId)
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(100);

  if (error) {
    return NextResponse.json({ ok: false, error: "Gagal memuat pesan." }, { status: 500 });
  }

  const list = messages ?? [];
  if (list.length > 0) {
    await supabase.from("message_reads").upsert(
      {
        conversation_id: conversationId,
        user_id: user.id,
        last_read_message_id: list[list.length - 1].id,
        read_at: new Date().toISOString(),
      },
      { onConflict: "conversation_id,user_id" }
    );
  }

  return NextResponse.json({ ok: true, currentUserId: user.id, items: list });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ conversationId: string }> }
) {
  try {
    const { conversationId } = await context.params;
  if (!UUID_RE.test(conversationId)) {
    return NextResponse.json({ ok: false, error: "ID percakapan tidak valid." }, { status: 400 });
  }
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = sendSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Pesan tidak valid." },
        { status: 400 }
      );
    }

    const { data: msg, error: insErr } = await supabase
      .from("messages")
      .insert({
        conversation_id: conversationId,
        sender_id: user.id,
        content: parsed.data.content,
      })
      .select("id, conversation_id, sender_id, content, created_at")
      .single();

    if (insErr || !msg) {
      return NextResponse.json({ ok: false, error: "Gagal mengirim pesan." }, { status: 403 });
    }

    const admin = createAdminClient();
    await admin
      .from("conversations")
      .update({ updated_at: new Date().toISOString() })
      .eq("id", conversationId);

    const { data: members } = await admin
      .from("conversation_members")
      .select("user_id")
      .eq("conversation_id", conversationId)
      .neq("user_id", user.id);

    const { data: senderProf } = await admin
      .from("profiles")
      .select("handle")
      .eq("id", user.id)
      .maybeSingle();

    const notifRows = (members ?? []).map((m) => ({
      recipient_id: m.user_id,
      actor_id: user.id,
      type: "message",
      entity_id: conversationId,
      payload: {
        senderHandle: senderProf?.handle ?? "@sejawat",
        preview: parsed.data.content.slice(0, 80),
      },
    }));

    if (notifRows.length > 0) {
      await admin.from("notifications").insert(notifRows);
    }

    return NextResponse.json({ ok: true, message: msg }, { status: 201 });
  } catch (err) {
    console.error("[api/messages/[conversationId]]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
