import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerQuizAnswers } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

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
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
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

      if (!dbErr) saved = true;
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
      correctAnswers: mode === "posttest" ? answerKey : undefined,
    });
  } catch {
    return NextResponse.json({ ok: false, error: "Gagal menilai kuis di server." }, { status: 500 });
  }
}
