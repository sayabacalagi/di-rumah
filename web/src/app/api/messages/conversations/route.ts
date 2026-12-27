import { NextResponse } from "next/server";
import { z } from "zod";
import { normalizeHandle } from "@/lib/auth/handle";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const startDmSchema = z.object({
  targetHandle: z.string().transform(normalizeHandle),
});

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
  }

  const { data: myMemberships } = await supabase
    .from("conversation_members")
    .select("conversation_id")
    .eq("user_id", user.id);

  const convIds = (myMemberships ?? []).map((m) => m.conversation_id);
  if (convIds.length === 0) {
    return NextResponse.json({ ok: true, items: [] });
  }

  const admin = createAdminClient();
  const [convsRes, membersRes] = await Promise.all([
    admin
      .from("conversations")
      .select("id, is_group, title, updated_at")
      .in("id", convIds)
      .order("updated_at", { ascending: false }),
    admin
      .from("conversation_members")
      .select("conversation_id, user_id, profiles(id, handle, display_name)")
      .in("conversation_id", convIds),
  ]);

  const membersByConv = new Map<string, { id: string; handle: string; display_name: string }[]>();
  for (const row of membersRes.data ?? []) {
    const profRaw = row.profiles as unknown as
      | { id: string; handle: string; display_name: string }
      | { id: string; handle: string; display_name: string }[]
      | null;
    const prof = Array.isArray(profRaw) ? profRaw[0] : profRaw;
    if (!prof) continue;
    const arr = membersByConv.get(row.conversation_id) ?? [];
    arr.push(prof);
    membersByConv.set(row.conversation_id, arr);
  }

  const items = (convsRes.data ?? []).map((c) => {
    const members = membersByConv.get(c.id) ?? [];
    const peer = members.find((m) => m.id !== user.id) ?? members[0] ?? null;
    return {
      id: c.id,
      is_group: c.is_group,
      title: c.is_group ? c.title || "Grup Diskusi" : peer?.display_name ?? "Sejawat",
      peerHandle: c.is_group ? null : peer?.handle ?? null,
      updated_at: c.updated_at,
    };
  });

  return NextResponse.json({ ok: true, items });
}

export async function POST(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Masuk dulu untuk mengirim pesan." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = startDmSchema.safeParse(body);
    if (!parsed.success || parsed.data.targetHandle.length < 3) {
      return NextResponse.json({ ok: false, error: "Format @handle tujuan tidak valid." }, { status: 400 });
    }

    const admin = createAdminClient();
    const { data: target } = await admin
      .from("profiles")
      .select("id, handle, display_name")
      .eq("handle", parsed.data.targetHandle)
      .maybeSingle();

    if (!target) {
      return NextResponse.json({ ok: false, error: "Akun @handle tidak ditemukan." }, { status: 404 });
    }

    if (target.id === user.id) {
      return NextResponse.json({ ok: false, error: "Tidak bisa membuat percakapan dengan diri sendiri." }, { status: 400 });
    }

    const [blockRes, settingRes] = await Promise.all([
      admin
        .from("blocks")
        .select("blocker_id")
        .or(`and(blocker_id.eq.${user.id},blocked_id.eq.${target.id}),and(blocker_id.eq.${target.id},blocked_id.eq.${user.id})`)
        .limit(1),
      admin
        .from("user_settings")
        .select("allow_direct_messages")
        .eq("user_id", target.id)
        .maybeSingle(),
    ]);

    if ((blockRes.data ?? []).length > 0) {
      return NextResponse.json({ ok: false, error: "Tidak dapat mengirim pesan ke akun ini." }, { status: 403 });
    }

    if (settingRes.data?.allow_direct_messages === "none") {
      return NextResponse.json({ ok: false, error: "Pengguna ini menonaktifkan pesan langsung." }, { status: 403 });
    }

    const { data: myConvs } = await admin
      .from("conversation_members")
      .select("conversation_id")
      .eq("user_id", user.id);

    const myIds = (myConvs ?? []).map((x) => x.conversation_id);
    if (myIds.length > 0) {
      const { data: shared } = await admin
        .from("conversation_members")
        .select("conversation_id, conversations!inner(id, is_group)")
        .eq("user_id", target.id)
        .in("conversation_id", myIds);

      const existingDm = (shared ?? []).find((row) => {
        const conv = row.conversations as unknown as { id: string; is_group: boolean } | { id: string; is_group: boolean }[];
        const c = Array.isArray(conv) ? conv[0] : conv;
        return c && !c.is_group;
      });

      if (existingDm) {
        return NextResponse.json({ ok: true, conversationId: existingDm.conversation_id });
      }
    }

    const { data: created, error: cErr } = await admin
      .from("conversations")
      .insert({ is_group: false, created_by: user.id })
      .select("id")
      .single();

    if (cErr || !created) {
      return NextResponse.json({ ok: false, error: "Gagal memulai percakapan." }, { status: 500 });
    }

    await admin.from("conversation_members").insert([
      { conversation_id: created.id, user_id: user.id, role: "admin" },
      { conversation_id: created.id, user_id: target.id, role: "member" },
    ]);

    return NextResponse.json({ ok: true, conversationId: created.id }, { status: 201 });
  } catch (err) {
    console.error("[api/messages/conversations]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
