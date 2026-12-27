import { NextResponse } from "next/server";
import { z } from "zod";
import { createAdminClient, createClient } from "@/lib/supabase/server";
import {
  computeNextReview,
  findEntryBySlug,
  getEntryDiscipline,
  loadQuestionsFromEntries,
  parseQuestionKey,
} from "@/lib/neverending/engine";

const answerSchema = z.object({
  questionKey: z.string().min(3).max(240),
  selectedOption: z.string().min(1).max(4),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = answerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Jawaban tidak valid." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const keyParts = parseQuestionKey(parsed.data.questionKey);
    if (!keyParts) {
      return NextResponse.json({ ok: false, error: "Kode soal tidak dikenali." }, { status: 400 });
    }

    const entry = findEntryBySlug(keyParts.branchSlug, keyParts.quizSlug);
    if (!entry) {
      return NextResponse.json({ ok: false, error: "Bank soal tidak ditemukan." }, { status: 404 });
    }

    const loaded = await loadQuestionsFromEntries([entry]);
    const matched = loaded.find((x) => x.publicQuestion.questionNum === keyParts.questionNum);
    if (!matched) {
      return NextResponse.json({ ok: false, error: "Nomor soal tidak ditemukan." }, { status: 404 });
    }

    const chosen = parsed.data.selectedOption.trim().toUpperCase();
    const isCorrect = chosen === matched.answer;
    const { code: disciplineCode } = getEntryDiscipline(entry);
    const nowIso = new Date().toISOString();

    const { data: existing } = await supabase
      .from("neverending_question_progress")
      .select("attempts, correct_count, incorrect_count, streak, last_correct, bookmarked")
      .eq("user_id", user.id)
      .eq("question_key", parsed.data.questionKey)
      .maybeSingle();

    const prevAttempts = Number(existing?.attempts ?? 0);
    const prevCorrect = Number(existing?.correct_count ?? 0);
    const prevIncorrect = Number(existing?.incorrect_count ?? 0);
    const prevStreak = Number(existing?.streak ?? 0);
    const wasIncorrect = existing?.last_correct === false;

    const schedule = computeNextReview({
      isCorrect,
      prevStreak,
      prevCorrectCount: prevCorrect,
      prevIncorrectCount: prevIncorrect,
    });

    await supabase.from("neverending_question_progress").upsert(
      {
        user_id: user.id,
        question_key: parsed.data.questionKey,
        discipline_code: disciplineCode,
        entry_slug: keyParts.entrySlug,
        question_num: keyParts.questionNum,
        attempts: prevAttempts + 1,
        correct_count: prevCorrect + (isCorrect ? 1 : 0),
        incorrect_count: prevIncorrect + (isCorrect ? 0 : 1),
        streak: schedule.nextStreak,
        last_correct: isCorrect,
        mastery_state: schedule.masteryState,
        next_review_at: schedule.nextReviewAt,
        bookmarked: Boolean(existing?.bookmarked),
        last_answered_at: nowIso,
        updated_at: nowIso,
      },
      { onConflict: "user_id,question_key" }
    );

    // Integrasi EXP tunggal & anti-farming (server-side idempotent via event_key)
    let pointsEarned = 0;
    if (isCorrect) {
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
          const eventKey = wasIncorrect
            ? `neverending:fix:${parsed.data.questionKey}`
            : `neverending:correct:${parsed.data.questionKey}`;
          const pts = wasIncorrect ? 3 : 5;
          const reason = wasIncorrect
            ? `NEVERENDING: Berhasil ulas soal (${disciplineCode})`
            : `NEVERENDING: Tepat menjawab (${disciplineCode})`;

          const { data: awarded } = await admin.rpc("award_learning_points", {
            p_user_id: user.id,
            p_event_key: eventKey,
            p_points: pts,
            p_reason: reason,
          });
          pointsEarned = Number(awarded ?? 0);
        }
      } catch (err) {
        console.error("[api/neverending/answer] award_learning_points failed:", err);
      }
    }

    return NextResponse.json({
      ok: true,
      isCorrect,
      selectedOption: chosen,
      correctAnswer: matched.answer,
      explanation: matched.explanation,
      masteryState: schedule.masteryState,
      nextReviewAt: schedule.nextReviewAt,
      pointsEarned,
    });
  } catch (err) {
    console.error("[api/neverending/answer] unhandled error:", err);
    return NextResponse.json({ ok: false, error: "Gagal menilai jawaban." }, { status: 500 });
  }
}
