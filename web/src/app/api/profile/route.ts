import { NextResponse } from "next/server";
import { z } from "zod";
import { syncUserDominionMembership } from "@/lib/communities/dominion";
import { createClient } from "@/lib/supabase/server";

const updateProfileSchema = z.object({
  displayName: z.string().trim().min(1, "Nama tampilan wajib diisi.").max(80),
  bio: z.string().trim().max(400).default(""),
  academicAffiliation: z.string().trim().max(120).default(""),
  educationStage: z.enum(["preklinik", "koas", "internship", "dokter", "umum"]),
  studyFocus: z.string().trim().max(120).optional().default(""),
  statusText: z.string().trim().max(80).optional().default(""),
  pinnedAchievements: z.array(z.string().trim().min(1).max(160)).max(3).optional().default([]),
  showDetailedScores: z.boolean().optional().default(false),
  defaultIdentityMode: z.enum(["pseudonymous", "professional"]).default("pseudonymous"),
});

export async function PATCH(req: Request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Silakan masuk terlebih dahulu." }, { status: 401 });
    }

    const body = await req.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { ok: false, error: parsed.error.issues[0]?.message ?? "Data profil tidak valid." },
        { status: 400 }
      );
    }

    const {
      displayName,
      bio,
      academicAffiliation,
      educationStage,
      studyFocus,
      statusText,
      pinnedAchievements,
      showDetailedScores,
      defaultIdentityMode,
    } = parsed.data;

    const dedupedPinned = Array.from(new Set(pinnedAchievements)).slice(0, 3);

    const fullPayload = {
      display_name: displayName,
      bio,
      academic_affiliation: academicAffiliation,
      education_stage: educationStage,
      study_focus: studyFocus,
      status_text: statusText,
      pinned_achievements: dedupedPinned,
      show_detailed_scores: showDetailedScores,
      default_identity_mode: defaultIdentityMode,
    };

    let { error } = await supabase.from("profiles").update(fullPayload).eq("id", user.id);

    // Fallback aman bila sebagian kolom belum ada di schema cache Supabase
    if (error && /column|schema cache/i.test(error.message)) {
      const retry = await supabase
        .from("profiles")
        .update({
          display_name: displayName,
          bio,
          academic_affiliation: academicAffiliation,
          education_stage: educationStage,
          default_identity_mode: defaultIdentityMode,
        })
        .eq("id", user.id);
      error = retry.error;
    }

    if (error) {
      return NextResponse.json({ ok: false, error: "Gagal memperbarui profil." }, { status: 500 });
    }

    await supabase.from("user_identities").upsert(
      {
        user_id: user.id,
        mode: defaultIdentityMode,
        display_name: displayName,
        bio,
      },
      { onConflict: "user_id,mode" }
    );

    await syncUserDominionMembership(user.id, academicAffiliation);

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error("[api/profile]", err);
    return NextResponse.json({ ok: false, error: "Terjadi kesalahan server." }, { status: 500 });
  }
}
