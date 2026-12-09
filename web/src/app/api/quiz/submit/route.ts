import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerQuizAnswers } from "@/lib/content/obsidian";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const submitSchema = z.object({
  systemSlug: z.string().min(1),
  lessonSlug: z.string().min(1),
  lessonTitle: z.string().trim().max(180).optional(),
  systemName: z.string().trim().max(120).optional(),
  mode: z.enum(["pretest", "posttest"]),
  answers: z.record(z.string(), z.string()),
  timedOut: z.boolean().default(false),
  durationSec: z.number().int().min(0).max(7200).default(0),
});

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Payload kuis tidak valid." }, { status: 400 });
    }

    const { systemSlug, lessonSlug, lessonTitle, systemName, mode, answers, timedOut, durationSec } = parsed.data;
    const questions = getServerQuizAnswers(systemSlug, lessonSlug);
    if (!questions || questions.length === 0) {
      return NextResponse.json({ ok: false, error: "Bank soal tidak ditemukan." }, { status: 404 });
    }

    let correct = 0;
    const wrongNums: number[] = [];
    const answerKey: Record<number, string> = {};
    const explanationMap: Record<number, string> = {};
    const normalizedAnswers: Record<string, string> = {};

    for (const q of questions) {
      answerKey[q.num] = q.answer;
      if (q.explanation) explanationMap[q.num] = q.explanation;
      const chosen = String(answers[String(q.num)] ?? "").toUpperCase();
      if (chosen) normalizedAnswers[String(q.num)] = chosen;
      if (chosen === q.answer) {
        correct++;
      } else {
        wrongNums.push(q.num);
      }
    }

    const total = questions.length;
    const score = Math.round((correct / total) * 100);
    const fullSlug = `${systemSlug}/${lessonSlug}`;
    const now = new Date().toISOString();

    let saved = false;
    let alreadyLocked = false;
    let pointsEarned = 0;
    let autoPostedToFeed = false;

    let finalScore = score;
    let finalCorrect = correct;
    let finalTotal = total;
    let finalTimedOut = timedOut;
    let finalWrongNums = wrongNums;

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: existing } = await supabase
        .from("learning_progress")
        .select(
          "pretest_score, pretest_correct, pretest_total, pretest_timed_out, pretest_submitted_at, posttest_score, posttest_correct, posttest_total, posttest_timed_out, posttest_submitted_at, raw_record"
        )
        .eq("user_id", user.id)
        .eq("module_slug", fullSlug)
        .maybeSingle();

      const prevRaw =
        existing?.raw_record && typeof existing.raw_record === "object"
          ? (existing.raw_record as Record<string, unknown>)
          : {};

      const isAlreadyDone =
        mode === "pretest"
          ? Boolean(existing?.pretest_submitted_at)
          : Boolean(existing?.posttest_submitted_at);

      if (isAlreadyDone && existing) {
        alreadyLocked = true;
        saved = true;
        if (mode === "pretest") {
          finalScore = existing.pretest_score ?? score;
          finalCorrect = existing.pretest_correct ?? correct;
          finalTotal = existing.pretest_total ?? total;
          finalTimedOut = Boolean(existing.pretest_timed_out);
          if (Array.isArray(prevRaw.pretestWrongNums)) {
            finalWrongNums = prevRaw.pretestWrongNums as number[];
          }
        } else {
          finalScore = existing.posttest_score ?? score;
          finalCorrect = existing.posttest_correct ?? correct;
          finalTotal = existing.posttest_total ?? total;
          finalTimedOut = Boolean(existing.posttest_timed_out);
          if (Array.isArray(prevRaw.posttestWrongNums)) {
            finalWrongNums = prevRaw.posttestWrongNums as number[];
          }
        }
      } else {
        const mergedRaw =
          mode === "pretest"
            ? {
                ...prevRaw,
                lastMode: mode,
                pretestDurationSec: durationSec,
                pretestWrongNums: wrongNums,
                pretestAnswers: normalizedAnswers,
              }
            : {
                ...prevRaw,
                lastMode: mode,
                posttestDurationSec: durationSec,
                posttestWrongNums: wrongNums,
                posttestAnswers: normalizedAnswers,
              };

        const updateRow: Record<string, unknown> =
          mode === "pretest"
            ? {
                user_id: user.id,
                module_slug: fullSlug,
                pretest_score: score,
                pretest_correct: correct,
                pretest_total: total,
                pretest_timed_out: timedOut,
                pretest_submitted_at: now,
                raw_record: mergedRaw,
              }
            : {
                user_id: user.id,
                module_slug: fullSlug,
                posttest_score: score,
                posttest_correct: correct,
                posttest_total: total,
                posttest_timed_out: timedOut,
                posttest_submitted_at: now,
                completed: true,
                raw_record: mergedRaw,
              };

        const { error: dbErr } = await supabase
          .from("learning_progress")
          .upsert(updateRow, { onConflict: "user_id,module_slug" });

        if (!dbErr) {
          saved = true;
          try {
            const admin = createAdminClient();
            if (mode === "pretest") {
              const { data: p1 } = await admin.rpc("award_learning_points", {
                p_user_id: user.id,
                p_event_key: `pretest:${fullSlug}`,
                p_points: 10,
                p_reason: `Selesai Pretest (${lessonSlug})`,
              });
              pointsEarned += Number(p1 ?? 0);
            } else {
              const { data: p2 } = await admin.rpc("award_learning_points", {
                p_user_id: user.id,
                p_event_key: `posttest:${fullSlug}`,
                p_points: 30,
                p_reason: `Selesai Posttest (${lessonSlug})`,
              });
              pointsEarned += Number(p2 ?? 0);

              if (score >= 80) {
                const { data: p3 } = await admin.rpc("award_learning_points", {
                  p_user_id: user.id,
                  p_event_key: `posttest_high:${fullSlug}`,
                  p_points: 20,
                  p_reason: `Bonus Nilai ≥ 80% (${lessonSlug})`,
                });
                pointsEarned += Number(p3 ?? 0);
              }
              // Auto-publish hasil Posttest pertama ke Feed sebagai kartu pencapaian
              try {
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
                const prePart =
                  typeof existing?.pretest_score === "number"
                    ? ` (Pretest ${existing.pretest_score}%)`
                    : "";
                const autoContent = `Menuntaskan materi "${finalTitle}" pada blok ${finalSystem} dengan skor Posttest ${score}% (${correct}/${total} benar)${prePart}.`;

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
                // Jangan gagalkan submit kuis bila auto-post feed gagal
              }
            }
          } catch {
            // Diabaikan bila fungsi SQL 0005 belum terpasang
          }
        }
      }
    }

    return NextResponse.json({
      ok: true,
      mode,
      score: finalScore,
      correct: finalCorrect,
      total: finalTotal,
      wrongNums: finalWrongNums,
      timedOut: finalTimedOut,
      saved,
      alreadyLocked,
      pointsEarned,
      autoPostedToFeed,
      correctAnswers: mode === "posttest" ? answerKey : undefined,
      explanations: mode === "posttest" && Object.keys(explanationMap).length > 0 ? explanationMap : undefined,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Gagal menilai kuis di server." }, { status: 500 });
  }
}
