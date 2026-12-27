import { NextResponse } from "next/server";
import { z } from "zod";
import { handleToInternalEmail } from "@/lib/auth/handle";
import { createAdminClient } from "@/lib/supabase/server";

const schema = z.object({
  handle: z.string().trim().min(2).max(64),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: "Masukkan handle yang valid." },
        { status: 400 }
      );
    }

    const rawHandle = parsed.data.handle.replace(/^@/, "").toLowerCase();
    const normalizedHandle = `@${rawHandle}`;
    const admin = createAdminClient();

    const { data: profile } = await admin
      .from("profiles")
      .select("id, handle")
      .eq("handle", normalizedHandle)
      .maybeSingle();

    const siteBase = (process.env.NEXT_PUBLIC_SITE_URL || "https://di-rumah.com").replace(/\/+$/, "");
    const allowedOrigins = new Set([siteBase, "https://di-rumah.com", "https://www.di-rumah.com"]);
    const reqOrigin = req.headers.get("origin")?.replace(/\/+$/, "");
    const origin = reqOrigin && allowedOrigins.has(reqOrigin) ? reqOrigin : siteBase;

    if (profile?.id) {
      const { data: authUserRes } = await admin.auth.admin.getUserById(profile.id);
      const authEmail = authUserRes?.user?.email;
      const internalEmail = handleToInternalEmail(normalizedHandle);

      // Hanya kirim reset link jika akun punya email eksternal (bukan pseudo-email internal)
      if (authEmail && authEmail !== internalEmail && !authEmail.endsWith(".local")) {
        await admin.auth.resetPasswordForEmail(authEmail, {
          redirectTo: `${origin}/auth/reset-password`,
        });
      }
    }

    // Respons generik agar aman dari user enumeration
    return NextResponse.json({
      ok: true,
      message:
        "Jika akun memiliki email pemulihan terdaftar, tautan reset password telah dikirim.",
    });
  } catch (err) {
    console.error("[api/auth/forgot-password]", err);
    return NextResponse.json(
      { ok: false, error: "Gagal memproses permintaan reset password." },
      { status: 500 }
    );
  }
}
