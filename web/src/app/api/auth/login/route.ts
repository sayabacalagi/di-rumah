import { NextResponse } from "next/server";
import { handleToInternalEmail, loginSchema } from "@/lib/auth/handle";
import { createClient } from "@/lib/supabase/server";

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = loginSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Input login tidak valid." },
        { status: 400 }
      );
    }

    const { handle, password } = parsed.data;
    const supabase = await createClient();
    const { data, error } = await supabase.auth.signInWithPassword({
      email: handleToInternalEmail(handle),
      password,
    });

    if (error || !data.user) {
      return NextResponse.json(
        { ok: false, error: "Akun atau password tidak sesuai. Periksa kembali informasi loginmu." },
        { status: 401 }
      );
    }

    return NextResponse.json({ ok: true, handle });
  } catch (err) {
    console.error("[api/auth/login]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
