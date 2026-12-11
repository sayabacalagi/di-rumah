import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const finishSchema = z.object({
  systemSlug: z.string().min(1),
  lessonSlug: z.string().min(1),
  lessonTitle: z.string().trim().max(180).optional(),
  systemName: z.string().trim().max(120).optional(),
  materialCompleted: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = finishSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Payload tidak valid." }, { status: 400 });
    }

    const { systemSlug, lessonSlug, lessonTitle, systemName, materialCompleted } = parsed.data;
    if (!materialCompleted) {
      return NextResponse.json(
        { ok: false, error: "Selesaikan materi terlebih dahulu sebelum memposting skor." },
        { status: 400 }
      );
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const fullSlug = `${systemSlug}/${lessonSlug}`;
    const { data: existing } = await supabase
      .from("learning_progress")
      .select("posttest_score, completed, raw_record")
      .eq("user_id", user.id)
      .eq("module_slug", fullSlug)
      .maybeSingle();

    if (!existing || typeof existing.posttest_score !== "number") {
      return NextResponse.json(
        { ok: false, error: "Posttest belum diselesaikan." },
        { status: 400 }
      );
    }

    const prevRaw =
      existing.raw_record && typeof existing.raw_record === "object"
        ? (existing.raw_record as Record<string, unknown>)
        : {};

    if (prevRaw.posttestFinishedAt) {
      return NextResponse.json({
        ok: true,
        alreadyFinished: true,
        score: existing.posttest_score,
        autoPostedToFeed: true,
      });
    }

    const now = new Date().toISOString();
    const mergedRaw = {
      ...prevRaw,
      materialCompleted: true,
      posttestFinishedAt: now,
    };

    await supabase
      .from("learning_progress")
      .update({
        completed: true,
        raw_record: mergedRaw,
      })
      .eq("user_id", user.id)
      .eq("module_slug", fullSlug);

    let autoPostedToFeed = false;
    try {
      const admin = createAdminClient();
      const { data: prof } = await admin
        .from("profiles")
        .select("default_identity_mode")
        .eq("id", user.id)
        .maybeSingle();

      const identityMode =
        prof?.default_identity_mode === "professional" ||
        prof?.default_identity_mode === "anonymous"
          ? prof.default_identity_mode
          : "pseudonymous";

      const finalTitle = lessonTitle && lessonTitle.length > 0 ? lessonTitle : lessonSlug;
      const finalSystem = systemName && systemName.length > 0 ? systemName : systemSlug;
      const autoContent = `Skor Posttest: ${existing.posttest_score}% — "${finalTitle}" (${finalSystem})`;

      const { error: postErr } = await admin.from("posts").insert({
        author_id: user.id,
        identity_mode: identityMode,
        is_anonymous: identityMode === "anonymous",
        post_type: "achievement",
        medical_label: "community_discussion",
        content: autoContent,
        reference_meta: { source: `Modul ${finalSystem} — ${finalTitle}`, moduleSlug: fullSlug },
      });

      if (!postErr) {
        autoPostedToFeed = true;
      }
    } catch {
      // Tetap kembalikan ok jika penyimpanan status selesai berhasil
    }

    return NextResponse.json({
      ok: true,
      alreadyFinished: false,
      score: existing.posttest_score,
      autoPostedToFeed,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Gagal menyelesaikan sesi posttest." }, { status: 500 });
  }
}
