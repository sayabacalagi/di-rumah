import { NextResponse } from "next/server";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const funnelSchema = z.object({
  moduleSlug: z.string().min(1).max(200),
  eventName: z.enum([
    "pretest_started",
    "pretest_submitted",
    "material_opened",
    "material_progressed",
    "posttest_deferred",
    "posttest_resumed",
    "posttest_started",
    "posttest_submitted",
    "posttest_finished_friendly",
    "posttest_finished_score",
  ]),
  meta: z.record(z.string(), z.unknown()).optional(),
});

export async function POST(req: Request) {
  try {
    const body = await req.json().catch(() => null);
    const parsed = funnelSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) {
      return NextResponse.json({ ok: true });
    }

    await supabase.from("learning_funnel_events").insert({
      user_id: user.id,
      module_slug: parsed.data.moduleSlug,
      event_name: parsed.data.eventName,
      meta: parsed.data.meta ?? {},
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/analytics/funnel]", err);
    return NextResponse.json({ ok: true });
  }
}
