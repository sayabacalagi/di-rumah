import { getDominionByCampus } from "@/lib/constants/fk";
import { createAdminClient } from "@/lib/supabase/server";

/**
 * Sinkronkan keanggotaan komunitas Dominion user berdasarkan FK (academic_affiliation).
 * - Jika FK cocok dengan salah satu Dominion, user otomatis masuk ke Dominion tersebut
 *   dan dikeluarkan dari Dominion lain (bila sebelumnya pindah FK).
 * - Aman jika seed Dominion belum dijalankan di Supabase (tidak memblokir daftar/simpan profil).
 */
export async function syncUserDominionMembership(
  userId: string,
  academicAffiliation: string | null | undefined
): Promise<void> {
  try {
    const admin = createAdminClient();
    const targetDominion = getDominionByCampus(academicAffiliation);

    const { data: dominionRows, error: fetchErr } = await admin
      .from("communities")
      .select("id, slug")
      .eq("category", "dominion");

    if (fetchErr || !dominionRows || dominionRows.length === 0) {
      return;
    }

    const targetRow = targetDominion
      ? dominionRows.find((r) => r.slug === targetDominion.slug)
      : null;

    const otherDominionIds = dominionRows
      .filter((r) => !targetRow || r.id !== targetRow.id)
      .map((r) => r.id);

    if (otherDominionIds.length > 0) {
      await admin
        .from("community_members")
        .delete()
        .eq("user_id", userId)
        .in("community_id", otherDominionIds);
    }

    if (targetRow) {
      const { data: existing } = await admin
        .from("community_members")
        .select("community_id")
        .eq("user_id", userId)
        .eq("community_id", targetRow.id)
        .maybeSingle();

      if (!existing) {
        await admin.from("community_members").insert({
          community_id: targetRow.id,
          user_id: userId,
        });
      }
    }
  } catch {
    // Jangan sampai kegagalan sinkronisasi komunitas memblokir proses register/update profil
  }
}
