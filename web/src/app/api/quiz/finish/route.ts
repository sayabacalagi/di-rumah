import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const finishSchema = z.object({
  systemSlug: z.string().min(1),
  lessonSlug: z.string().min(1),
  lessonTitle: z.string().trim().max(180).optional(),
  systemName: z.string().trim().max(120).optional(),
  materialCompleted: z.boolean(),
  reflection: z.string().trim().max(500).optional(),
  showScoreInFeed: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = finishSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Payload tidak valid." }, { status: 400 });
    }

    const { systemSlug, lessonSlug, lessonTitle, systemName, materialCompleted, reflection, showScoreInFeed } = parsed.data;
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
      .select("pretest_score, posttest_score, posttest_correct, posttest_total, completed, raw_record")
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

    // Sudah dikunci sebelumnya: jangan timpa refleksi dan jangan insert post baru ke feed
    if (Boolean(prevRaw.posttestFinishedAt)) {
      return NextResponse.json({
        ok: true,
        alreadyFinished: true,
        locked: true,
        score: existing.posttest_score,
        autoPostedToFeed: false,
      });
    }

    const now = new Date().toISOString();
    const cleanReflection =
      reflection && reflection.length > 0
        ? reflection
        : typeof prevRaw.posttestReflection === "string"
          ? prevRaw.posttestReflection
          : "";

    const mergedRaw = {
      ...prevRaw,
      ...(lessonTitle ? { lessonTitle } : {}),
      ...(systemName ? { systemName } : {}),
      materialCompleted: true,
      posttestFinishedAt: now,
      showScoreInFeed,
      ...(cleanReflection ? { posttestReflection: cleanReflection } : {}),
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

      // Guard idempoten di level posts sebelum insert
      const { data: existingPosts } = await admin
        .from("posts")
        .select("id")
        .eq("author_id", user.id)
        .eq("post_type", "achievement")
        .contains("reference_meta", { moduleSlug: fullSlug })
        .limit(1);

      if (!existingPosts || existingPosts.length === 0) {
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
        const scorePart =
          typeof existing.posttest_correct === "number" && typeof existing.posttest_total === "number"
            ? ` (${existing.posttest_correct}/${existing.posttest_total} benar)`
            : "";
        const prePart =
          typeof existing.pretest_score === "number" ? ` (Pretest ${existing.pretest_score}%)` : "";
        const refPart = cleanReflection ? ` Catatan refleksi: ${cleanReflection}` : "";
        const growthStatus =
          typeof existing.pretest_score === "number"
            ? existing.posttest_score > existing.pretest_score
              ? "Pemahaman meningkat"
              : existing.posttest_score === existing.pretest_score
                ? "Pemahaman terjaga"
                : "Materi tuntas diulas"
            : "Materi tuntas dipelajari";

        const autoContent = showScoreInFeed
          ? `Skor Posttest: ${existing.posttest_score}% — "${finalTitle}" (${finalSystem})${scorePart}${prePart}.${refPart}`
          : `Menyelesaikan modul "${finalTitle}" (${finalSystem}).${refPart}`;

        const { error: postErr } = await admin.from("posts").insert({
          author_id: user.id,
          identity_mode: identityMode,
          is_anonymous: identityMode === "anonymous",
          post_type: "achievement",
          medical_label: "community_discussion",
          content: autoContent,
          reference_meta: {
            source: `Modul ${finalSystem} — ${finalTitle}`,
            moduleSlug: fullSlug,
            hideScore: !showScoreInFeed,
            growthStatus,
          },
        });

        if (postErr) {
          console.error("[api/quiz/finish] posts insert failed:", postErr);
        } else {
          autoPostedToFeed = true;
        }
      }
    } catch (err) {
      console.error("[api/quiz/finish] auto-post to feed error:", err);
    }

    return NextResponse.json({
      ok: true,
      alreadyFinished: false,
      locked: true,
      score: existing.posttest_score,
      autoPostedToFeed,
    });
  } catch (err) {
    console.error("[api/quiz/finish] unhandled error:", err);
    return NextResponse.json({ ok: false, error: "Gagal menyelesaikan sesi posttest." }, { status: 500 });
  }
}
