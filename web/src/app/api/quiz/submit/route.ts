import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerQuizAnswers } from "@/lib/content/obsidian";
import { createAdminClient, createClient } from "@/lib/supabase/server";

const submitSchema = z.object({
  systemSlug: z.string().min(1),
  lessonSlug: z.string().min(1),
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

    const { systemSlug, lessonSlug, mode, answers, timedOut, durationSec } = parsed.data;
    const questions = getServerQuizAnswers(systemSlug, lessonSlug);
    if (!questions || questions.length === 0) {
      return NextResponse.json({ ok: false, error: "Bank soal tidak ditemukan." }, { status: 404 });
    }

    let correct = 0;
    const wrongNums: number[] = [];
    const answerKey: Record<number, string> = {};

    for (const q of questions) {
      answerKey[q.num] = q.answer;
      const chosen = String(answers[String(q.num)] ?? "").toUpperCase();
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

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: existing } = await supabase
        .from("learning_progress")
        .select("pretest_submitted_at, posttest_submitted_at")
        .eq("user_id", user.id)
        .eq("module_slug", fullSlug)
        .maybeSingle();

      const isAlreadyDone =
        mode === "pretest"
          ? Boolean(existing?.pretest_submitted_at)
          : Boolean(existing?.posttest_submitted_at);

      if (isAlreadyDone) {
        alreadyLocked = true;
        saved = true;
      } else {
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
                raw_record: { lastMode: mode, durationSec, wrongNums },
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
                raw_record: { lastMode: mode, durationSec, wrongNums },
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
      score,
      correct,
      total,
      wrongNums,
      timedOut,
      saved,
      alreadyLocked,
      pointsEarned,
      correctAnswers: mode === "posttest" ? answerKey : undefined,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Gagal menilai kuis di server." }, { status: 500 });
  }
}
