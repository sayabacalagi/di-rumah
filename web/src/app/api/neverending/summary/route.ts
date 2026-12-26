import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { listAvailableDisciplines } from "@/lib/neverending/engine";

export async function GET() {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { data: rows } = await supabase
      .from("neverending_question_progress")
      .select("discipline_code, attempts, correct_count, incorrect_count, last_correct, mastery_state, next_review_at, bookmarked, last_answered_at")
      .eq("user_id", user.id)
      .order("last_answered_at", { ascending: false })
      .limit(500);

    const list = rows ?? [];
    const nowIso = new Date().toISOString();

    let totalAttempted = 0;
    let totalCorrect = 0;
    let totalAnswers = 0;
    let mistakesCount = 0;
    let dueCount = 0;
    let masteredCount = 0;
    let bookmarkedCount = 0;

    for (const r of list) {
      totalAttempted++;
      totalCorrect += Number(r.correct_count ?? 0);
      totalAnswers += Number(r.attempts ?? 0);
      if (r.last_correct === false) mistakesCount++;
      if (r.next_review_at && String(r.next_review_at) <= nowIso) dueCount++;
      if (r.mastery_state === "mastered") masteredCount++;
      if (r.bookmarked) bookmarkedCount++;
    }

    const lastRow = list[0] ?? null;

    return NextResponse.json({
      ok: true,
      stats: {
        totalAttempted,
        accuracy: totalAnswers > 0 ? Math.round((totalCorrect / totalAnswers) * 100) : 0,
        mistakesCount,
        dueCount,
        masteredCount,
        bookmarkedCount,
        lastDisciplineCode: lastRow?.discipline_code ?? null,
        lastAnsweredAt: lastRow?.last_answered_at ?? null,
      },
      disciplines: listAvailableDisciplines(),
    });
  } catch (err) {
    console.error("[api/neverending/summary]", err);
    return NextResponse.json({ ok: false, error: "Gagal memuat ringkasan NEVERENDING." }, { status: 500 });
  }
}
