import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerQuizAnswers } from "@/lib/content/obsidian";
import { findPrePostest, parseServerQuizQuestions, readPrePostestMarkdownWithMeta } from "@/lib/prepostest/catalog";
import { DEFAULT_PASSING_SCORE, isScoreRemedial } from "@/lib/feed-and-raport";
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
  materialCompleted: z.boolean().default(true),
  isRetake: z.boolean().default(false),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = submitSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Payload kuis tidak valid." }, { status: 400 });
    }

    const {
      systemSlug,
      lessonSlug,
      mode,
      answers,
      timedOut,
      durationSec,
      materialCompleted,
      isRetake,
    } = parsed.data;

    const legacyQuestions = getServerQuizAnswers(systemSlug, lessonSlug);
    let questions: Array<{ num: number; answer: string; explanation?: string }> =
      legacyQuestions ? [...legacyQuestions] : [];
    let debugInfo: Record<string, unknown> | undefined;

    if (questions.length === 0) {
      const entry = findPrePostest(systemSlug, lessonSlug, parsed.data.lessonTitle);
      if (entry) {
        const readRes = await readPrePostestMarkdownWithMeta(entry);
        const parsedAll = parseServerQuizQuestions(readRes.text);
        questions = parsedAll
          .filter((q) => Boolean(q.answer))
          .map((q) => ({
            num: q.num,
            answer: q.answer.toUpperCase(),
            explanation: q.explanation,
          }));
        if (questions.length === 0) {
          debugInfo = {
            entryFound: true,
            source: readRes.source,
            hasBucket: readRes.hasBucket ?? null,
            readError: readRes.error ?? null,
            mdLen: readRes.text.length,
            parsedTotal: parsedAll.length,
          };
        }
      } else {
        debugInfo = { entryFound: false, systemSlug, lessonSlug };
      }
    }
    if (!questions || questions.length === 0) {
      return NextResponse.json(
        { ok: false, error: "Bank soal tidak ditemukan.", debug: debugInfo },
        { status: 404 }
      );
    }

    let correct = 0;
    const wrongNums: number[] = [];
    const idkNums: number[] = [];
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
        if (mode === "pretest" && chosen === "IDK") {
          idkNums.push(q.num);
        }
      }
    }

    const total = questions.length;
    const score = Math.round((correct / total) * 100);
    const fullSlug = `${systemSlug}/${lessonSlug}`;
    const now = new Date().toISOString();

    let saved = false;
    let alreadyLocked = false;
    let pointsEarned = 0;
    let attemptNumber = 1;

    let finalScore = score;
    let finalCorrect = correct;
    let finalTotal = total;
    let finalTimedOut = timedOut;
    let finalWrongNums = wrongNums;
    let finalIdkNums = idkNums;

    const supabase = await createClient();
    const {
      data: { user },
      error: authErr,
    } = await supabase.auth.getUser();
    if (authErr || !user) {
      return NextResponse.json(
        { ok: false, error: "Buat akun dan masuk dulu untuk mengerjakan tes." },
        { status: 401 }
      );
    }

    if (user) {
      const { data: existing } = await supabase
        .from("learning_progress")
        .select(
          "pretest_score, pretest_correct, pretest_total, pretest_timed_out, pretest_submitted_at, posttest_score, posttest_correct, posttest_total, posttest_timed_out, posttest_submitted_at, completed, raw_record"
        )
        .eq("user_id", user.id)
        .eq("module_slug", fullSlug)
        .maybeSingle();

      const prevRaw =
        existing?.raw_record && typeof existing.raw_record === "object"
          ? (existing.raw_record as Record<string, unknown>)
          : {};

      const prevAttempts = Array.isArray(prevRaw.posttestAttempts)
        ? (prevRaw.posttestAttempts as Array<Record<string, unknown>>)
        : [];
      const canOverwritePosttest = true;

      const isAlreadyDone =
        mode === "pretest"
          ? Boolean(existing?.pretest_submitted_at)
          : !canOverwritePosttest;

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
          if (Array.isArray(prevRaw.pretestIdkNums)) {
            finalIdkNums = prevRaw.pretestIdkNums as number[];
          }
        } else {
          finalScore = existing.posttest_score ?? score;
          finalCorrect = existing.posttest_correct ?? correct;
          finalTotal = existing.posttest_total ?? total;
          finalTimedOut = Boolean(existing.posttest_timed_out);
          attemptNumber = Math.max(1, prevAttempts.length);
          if (Array.isArray(prevRaw.posttestWrongNums)) {
            finalWrongNums = prevRaw.posttestWrongNums as number[];
          }
        }
      } else {
        attemptNumber = mode === "posttest" ? prevAttempts.length + 1 : 1;
        const nextAttempts =
          mode === "posttest"
            ? [
                ...prevAttempts,
                {
                  attemptNumber,
                  score,
                  correctCount: correct,
                  totalQuestions: total,
                  isRetake: isRetake || prevAttempts.length > 0,
                  submittedAt: now,
                },
              ]
            : prevAttempts;

        const mergedRaw =
          mode === "pretest"
            ? {
                ...prevRaw,
                lastMode: mode,
                pretestDurationSec: durationSec,
                ...(parsed.data.lessonTitle ? { lessonTitle: parsed.data.lessonTitle } : {}),
                ...(parsed.data.systemName ? { systemName: parsed.data.systemName } : {}),
                pretestWrongNums: wrongNums,
                pretestIdkNums: idkNums,
                pretestAnswers: normalizedAnswers,
              }
            : {
                ...prevRaw,
                lastMode: mode,
                materialCompleted: Boolean(materialCompleted || prevRaw.materialCompleted),
                posttestDurationSec: durationSec,
                posttestWrongNums: wrongNums,
                posttestAnswers: normalizedAnswers,
                posttestAttempts: nextAttempts,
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
                completed: Boolean(materialCompleted || existing?.completed),
                raw_record: mergedRaw,
              };

        const { error: dbErr } = await supabase
          .from("learning_progress")
          .upsert(updateRow, { onConflict: "user_id,module_slug" });

        if (!dbErr) {
          saved = true;
          try {
            const admin = createAdminClient();
            const { data: roleRows } = await admin
              .from("user_roles")
              .select("role")
              .eq("user_id", user.id)
              .in("role", ["admin", "superadmin"])
              .limit(1);
            const isAdminAccount = Boolean(roleRows && roleRows.length > 0);

            if (!isAdminAccount) {
              if (mode === "pretest") {
                const { data: p1 } = await admin.rpc("award_learning_points", {
                  p_user_id: user.id,
                  p_event_key: `pretest:${fullSlug}`,
                  p_points: 10,
                  p_reason: `Selesai Pretest (${lessonSlug})`,
                });
                pointsEarned += Number(p1 ?? 0);
              } else if (materialCompleted) {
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
            }
          } catch (err) {
            console.error("[api/quiz/submit]", err);
            // Diabaikan bila fungsi SQL belum terpasang
          }
        }
      }
    }

    const remedial = mode === "posttest" && isScoreRemedial(finalScore, DEFAULT_PASSING_SCORE);

    return NextResponse.json({
      ok: true,
      mode,
      score: finalScore,
      correct: finalCorrect,
      total: finalTotal,
      wrongNums: finalWrongNums,
      idkNums: mode === "pretest" ? finalIdkNums : undefined,
      timedOut: finalTimedOut,
      saved,
      alreadyLocked,
      pointsEarned,
      attemptNumber,
      passingScore: DEFAULT_PASSING_SCORE,
      isRemedial: remedial,
      canRetake: remedial && !alreadyLocked,
      autoPostedToFeed: false,
      correctAnswers: mode === "posttest" ? answerKey : undefined,
      explanations:
        mode === "posttest" && Object.keys(explanationMap).length > 0
          ? explanationMap
          : undefined,
    });
  } catch (err) {
    console.error("[api/quiz/submit]", err);
    return NextResponse.json({ ok: false, error: "Gagal menilai kuis di server." }, { status: 500 });
  }
}
