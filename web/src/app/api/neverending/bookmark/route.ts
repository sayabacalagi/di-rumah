import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { findEntryBySlug, getEntryDiscipline, parseQuestionKey } from "@/lib/neverending/engine";

const bookmarkSchema = z.object({
  questionKey: z.string().min(3).max(240),
  bookmarked: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = bookmarkSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Payload bookmark tidak valid." }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: false, error: "Unauthorized" }, { status: 401 });
    }

    const keyParts = parseQuestionKey(parsed.data.questionKey);
    if (!keyParts) {
      return NextResponse.json({ ok: false, error: "Kode soal tidak valid." }, { status: 400 });
    }
    const entry = findEntryBySlug(keyParts.branchSlug, keyParts.quizSlug);
    const disciplineCode = entry ? getEntryDiscipline(entry).code : "BASE";

    await supabase.from("neverending_question_progress").upsert(
      {
        user_id: user.id,
        question_key: parsed.data.questionKey,
        discipline_code: disciplineCode,
        entry_slug: keyParts.entrySlug,
        question_num: keyParts.questionNum,
        bookmarked: parsed.data.bookmarked,
        updated_at: new Date().toISOString(),
      },
      { onConflict: "user_id,question_key" }
    );

    return NextResponse.json({ ok: true, bookmarked: parsed.data.bookmarked });
  } catch (err) {
    console.error("[api/neverending/bookmark]", err);
    return NextResponse.json({ ok: false, error: "Gagal menyimpan bookmark." }, { status: 500 });
  }
}
