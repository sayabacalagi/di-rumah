import type { SupabaseClient } from "@supabase/supabase-js";

export interface DerivedPendingPosttestNotification {
  id: string;
  type: "pending_posttest";
  entity_id: string | null;
  payload: Record<string, string>;
  is_read: boolean;
  created_at: string;
}

function formatSlugLabel(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

export async function getPendingPosttestNotifications(
  supabase: SupabaseClient,
  userId: string
): Promise<DerivedPendingPosttestNotification[]> {
  try {
    const { data, error } = await supabase
      .from("learning_progress")
      .select("module_slug, pretest_submitted_at, updated_at, raw_record")
      .eq("user_id", userId)
      .not("pretest_submitted_at", "is", null)
      .is("posttest_submitted_at", null)
      .order("updated_at", { ascending: false })
      .limit(10);

    if (error || !data) return [];

    return data.map((row) => {
      const moduleSlug = String(row.module_slug ?? "");
      const [branchSlug = "", lessonSlug = ""] = moduleSlug.split("/");
      const raw =
        row.raw_record && typeof row.raw_record === "object"
          ? (row.raw_record as Record<string, unknown>)
          : {};
      const title =
        typeof raw.lessonTitle === "string" && raw.lessonTitle.trim()
          ? raw.lessonTitle.trim()
          : formatSlugLabel(lessonSlug || moduleSlug);
      const systemName =
        typeof raw.systemName === "string" && raw.systemName.trim()
          ? raw.systemName.trim()
          : formatSlugLabel(branchSlug);

      return {
        id: `pending-posttest:${moduleSlug}`,
        type: "pending_posttest",
        entity_id: moduleSlug,
        payload: {
          moduleSlug,
          title,
          systemName,
          href: branchSlug && lessonSlug ? `/materi/${branchSlug}/${lessonSlug}` : "/materi",
          preview: "Pretest sudah selesai. Lanjutkan baca materi dan cek perkembanganmu lewat Posttest.",
        },
        is_read: false,
        created_at: String(row.updated_at || row.pretest_submitted_at || new Date().toISOString()),
      };
    });
  } catch {
    return [];
  }
}
