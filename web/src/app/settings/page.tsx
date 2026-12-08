import Link from "next/link";
import { AccountSecurityForm } from "@/components/profile/AccountSecurityForm";
import {
  ProfileEditForm,
  type CompletedAchievementOption,
} from "@/components/profile/ProfileEditForm";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface SettingsProfileRow {
  id: string;
  handle: string;
  display_name: string;
  bio: string | null;
  academic_affiliation: string | null;
  education_stage: string | null;
  study_focus: string | null;
  status_text?: string | null;
  avatar_url?: string | null;
  pinned_achievements?: string[] | null;
  show_detailed_scores: boolean | null;
  default_identity_mode: string | null;
}

export default async function SettingsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
          Masuk untuk mengatur akun.
        </h1>
        <p
          className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          Ubah foto profil, universitas, jenjang, status, 3 badge publik, serta keamanan akun.
        </p>
        <Link
          href="/auth"
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk atau buat akun
        </Link>
      </div>
    );
  }

  let profile: SettingsProfileRow | null = null;
  const fullRes = await supabase
    .from("profiles")
    .select(
      "id, handle, display_name, bio, academic_affiliation, education_stage, study_focus, status_text, avatar_url, pinned_achievements, show_detailed_scores, default_identity_mode"
    )
    .eq("id", user.id)
    .maybeSingle();

  if (fullRes.error) {
    const fallbackRes = await supabase
      .from("profiles")
      .select(
        "id, handle, display_name, bio, academic_affiliation, education_stage, study_focus, show_detailed_scores, default_identity_mode"
      )
      .eq("id", user.id)
      .maybeSingle();
    profile = (fallbackRes.data as SettingsProfileRow | null) ?? null;
  } else {
    profile = (fullRes.data as SettingsProfileRow | null) ?? null;
  }

  if (!profile) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-editorial text-2xl">Profil belum lengkap.</h1>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-full px-5 py-2 text-sm font-medium"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Lengkapi di halaman akun
        </Link>
      </div>
    );
  }

  const { data: completedRows } = await supabase
    .from("learning_progress")
    .select("module_slug, posttest_score")
    .eq("user_id", user.id)
    .not("posttest_score", "is", null)
    .order("posttest_score", { ascending: false })
    .limit(50);

  const lessonMap = new Map<string, { title: string; systemName: string }>();
  for (const sys of getAllOrganSystems()) {
    for (const ls of sys.lessons) {
      lessonMap.set(`${sys.slug}/${ls.slug}`, { title: ls.title, systemName: sys.name });
    }
  }

  const completedOptions: CompletedAchievementOption[] = (completedRows ?? []).map((r) => {
    const meta = lessonMap.get(r.module_slug);
    return {
      moduleSlug: r.module_slug,
      title: meta?.title ?? r.module_slug,
      systemName: meta?.systemName ?? "Materi",
      score: Number(r.posttest_score ?? 0),
    };
  });

  const cleanHandle = String(profile.handle ?? "").replace(/^@+/, "");

  return (
    <div className="mx-auto max-w-[680px] space-y-10">
      <header className="flex flex-wrap items-baseline justify-between gap-4 pt-4 sm:pt-8">
        <div className="space-y-1">
          <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
            Pengaturan akun
          </h1>
          <p className="dr-meta-row">
            <span>@{cleanHandle}</span>
            <span aria-hidden="true">·</span>
            <span>Profil, badge publik, dan keamanan</span>
          </p>
        </div>

        <Link
          href={`/u/${cleanHandle}`}
          className="text-xs font-medium hover:underline sm:text-sm"
          style={{ color: "var(--dr-forest)" }}
        >
          Lihat profil publik
        </Link>
      </header>

      <ProfileEditForm
        profile={{
          display_name: profile.display_name,
          bio: profile.bio ?? "",
          academic_affiliation: profile.academic_affiliation ?? "",
          education_stage: profile.education_stage ?? "preklinik",
          study_focus: profile.study_focus ?? "",
          status_text: profile.status_text ?? "",
          avatar_url: profile.avatar_url ?? null,
          pinned_achievements: profile.pinned_achievements ?? [],
          show_detailed_scores: Boolean(profile.show_detailed_scores),
          default_identity_mode: profile.default_identity_mode ?? "pseudonymous",
        }}
        completedModules={completedOptions}
      />

      <AccountSecurityForm currentEmail={user.email ?? ""} />
    </div>
  );
}
