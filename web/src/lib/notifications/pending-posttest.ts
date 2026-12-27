import type { SupabaseClient } from "@supabase/supabase-js";
import { resolveCatalogLesson } from "@/lib/materi/resolve-module";

export interface DerivedPendingPosttestNotification {
  id: string;
  type: "pending_posttest";
  entity_id: string | null;
  payload: Record<string, string>;
  is_read: boolean;
  created_at: string;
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

    const notifications: DerivedPendingPosttestNotification[] = [];

    for (const row of data) {
      const moduleSlug = String(row.module_slug ?? "");
      const resolved = resolveCatalogLesson(moduleSlug);
      if (!resolved) continue;

      notifications.push({
        id: `pending-posttest:${resolved.fullSlug}`,
        type: "pending_posttest",
        entity_id: resolved.fullSlug,
        payload: {
          moduleSlug: resolved.fullSlug,
          title: resolved.title,
          systemName: resolved.systemName,
          href: resolved.href,
          preview:
            "Pretest sudah selesai. Lanjutkan baca materi dan cek perkembanganmu lewat Posttest.",
        },
        is_read: false,
        created_at: String(
          row.updated_at || row.pretest_submitted_at || new Date().toISOString()
        ),
      });
    }

    return notifications;
  } catch {
    return [];
  }
}
