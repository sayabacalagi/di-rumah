import { NextResponse } from "next/server";
import { handleToInternalEmail, registerSchema } from "@/lib/auth/handle";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = registerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid." },
        { status: 400 }
      );
    }

    const { handle, password, displayName, educationStage, academicAffiliation } = parsed.data;
    const admin = createAdminClient();

    const { data: existing } = await admin
      .from("profiles")
      .select("id")
      .eq("handle", handle)
      .maybeSingle();

    if (existing) {
      return NextResponse.json(
        { ok: false, error: `Handle ${handle} sudah terdaftar. Pilih handle lain atau masuk.` },
        { status: 409 }
      );
    }

    const email = handleToInternalEmail(handle);
    const { data: created, error: createErr } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: { handle },
    });

    if (createErr || !created.user) {
      return NextResponse.json(
        { ok: false, error: "Gagal membuat akun. Silakan coba lagi." },
        { status: 500 }
      );
    }

    const uid = created.user.id;
    const finalName = displayName && displayName.length > 0 ? displayName : handle.slice(1);

    const { error: profErr } = await admin.from("profiles").insert({
      id: uid,
      handle,
      display_name: finalName,
      education_stage: educationStage,
      academic_affiliation: academicAffiliation,
      default_identity_mode: "pseudonymous",
    });

    if (profErr) {
      await admin.auth.admin.deleteUser(uid);
      return NextResponse.json(
        { ok: false, error: "Gagal menginisialisasi profil akun." },
        { status: 500 }
      );
    }

    await Promise.all([
      admin.from("user_identities").insert({
        user_id: uid,
        mode: "pseudonymous",
        display_name: finalName,
      }),
      admin.from("user_settings").insert({ user_id: uid }),
      admin.from("notification_preferences").insert({ user_id: uid }),
    ]);

    const supabase = await createClient();
    await supabase.auth.signInWithPassword({ email, password });

    return NextResponse.json({ ok: true, handle, displayName: finalName }, { status: 201 });
  } catch {
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
