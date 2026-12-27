import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { getAllPrePostest } from "@/lib/prepostest/catalog";
import {
  findEntryBySlug,
  getEntryDiscipline,
  loadQuestionsFromEntries,
  parseQuestionKey,
  shuffleArray,
  type MasteryState,
  type PublicNeverendingQuestion,
} from "@/lib/neverending/engine";

const queueSchema = z.object({
  mode: z.enum(["mixed", "discipline", "mistakes", "due", "bookmarked"]).default("mixed"),
  disciplineCode: z.string().trim().max(12).optional(),
  limit: z.number().int().min(1).max(20).default(10),
  excludeKeys: z.array(z.string()).max(200).default([]),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = queueSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Parameter antrean tidak valid." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const { mode, disciplineCode, limit, excludeKeys } = parsed.data;
    const excludeSet = new Set(excludeKeys);
    let questions: PublicNeverendingQuestion[] = [];

    if (mode === "mistakes" || mode === "due" || mode === "bookmarked") {
      let query = supabase
        .from("neverending_question_progress")
        .select("question_key, bookmarked, mastery_state")
        .eq("user_id", user.id);

      if (mode === "mistakes") {
        query = query.eq("last_correct", false).order("last_answered_at", { ascending: true });
      } else if (mode === "due") {
        query = query
          .not("next_review_at", "is", null)
          .lte("next_review_at", new Date().toISOString())
          .order("next_review_at", { ascending: true });
      } else {
        query = query.eq("bookmarked", true).order("updated_at", { ascending: false });
      }

      const { data: progRows } = await query.limit(limit * 2);
      const targetKeys = (progRows ?? [])
        .filter((r) => !excludeSet.has(r.question_key))
        .slice(0, limit);

      const metaByKey = new Map(
        targetKeys.map((r) => [
          r.question_key,
          { bookmarked: Boolean(r.bookmarked), masteryState: r.mastery_state as MasteryState },
        ])
      );

      const uniqueEntriesMap = new Map<string, ReturnType<typeof findEntryBySlug>>();
      for (const row of targetKeys) {
        const parsedKey = parseQuestionKey(row.question_key);
        if (!parsedKey) continue;
        if (!uniqueEntriesMap.has(parsedKey.entrySlug) && uniqueEntriesMap.size < 5) {
          uniqueEntriesMap.set(
            parsedKey.entrySlug,
            findEntryBySlug(parsedKey.branchSlug, parsedKey.quizSlug)
          );
        }
      }

      const validEntries = Array.from(uniqueEntriesMap.values()).filter(
        (e): e is NonNullable<typeof e> => Boolean(e)
      );
      const loaded = await loadQuestionsFromEntries(validEntries);
      questions = loaded
        .filter((item) => metaByKey.has(item.publicQuestion.questionKey))
        .map((item) => ({
          ...item.publicQuestion,
          ...metaByKey.get(item.publicQuestion.questionKey),
        }))
        .slice(0, limit);
    } else {
      const allEntries = getAllPrePostest();
      const filteredEntries =
        mode === "discipline" && disciplineCode
          ? allEntries.filter((e) => getEntryDiscipline(e).code === disciplineCode.toUpperCase())
          : allEntries;

      const shuffledEntries = shuffleArray(filteredEntries);
      const collected: PublicNeverendingQuestion[] = [];
      const seenInBatch = new Set<string>(excludeSet);
      const maxEntriesToScan = Math.min(shuffledEntries.length, 16);

      for (let i = 0; i < maxEntriesToScan && collected.length < limit; i += 4) {
        const batch = shuffledEntries.slice(i, i + 4);
        const loaded = await loadQuestionsFromEntries(batch);
        const fresh = shuffleArray(loaded.map((x) => x.publicQuestion)).filter((q) => {
          if (seenInBatch.has(q.questionKey)) return false;
          seenInBatch.add(q.questionKey);
          return true;
        });
        collected.push(...fresh);
      }

      const candidates = shuffleArray(collected).slice(0, limit);

      if (candidates.length > 0) {
        const { data: userProg } = await supabase
          .from("neverending_question_progress")
          .select("question_key, bookmarked, mastery_state")
          .eq("user_id", user.id)
          .in(
            "question_key",
            candidates.map((c) => c.questionKey)
          );

        const progMap = new Map((userProg ?? []).map((p) => [p.question_key, p]));
        questions = candidates.map((q) => {
          const p = progMap.get(q.questionKey);
          return {
            ...q,
            bookmarked: Boolean(p?.bookmarked),
            masteryState: (p?.mastery_state as MasteryState) || "new",
          };
        });
      }
    }

    return NextResponse.json({
      ok: true,
      mode,
      questions,
      exhausted: questions.length === 0,
    });
  } catch (err) {
    console.error("[api/neverending/queue] unhandled error:", err);
    return NextResponse.json({ ok: false, error: "Gagal menyiapkan antrean soal." }, { status: 500 });
  }
}
