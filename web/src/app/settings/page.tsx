import type { Metadata } from "next";
import Link from "next/link";
import { AccountSecurityForm } from "@/components/profile/AccountSecurityForm";
import {
  ProfileEditForm,
  type CompletedAchievementOption,
} from "@/components/profile/ProfileEditForm";
import {
  inferSubjectMetaFromSlug,
  resolveModulePresentation,
  type ModuleLookupEntry,
} from "@/lib/constants/badges";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { getRankingData, type SubjectRankTag } from "@/lib/ranking/leaderboard";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

interface SettingsProfileRow {
  id: string;
  handle: string;
  display_name: string;
  bio?: string | null;
  academic_affiliation?: string | null;
  education_stage?: string | null;
  study_focus?: string | null;
  status_text?: string | null;
  avatar_url?: string | null;
  pinned_achievements?: string[] | null;
  show_detailed_scores?: boolean | null;
  default_identity_mode?: string | null;
  points_balance?: number | null;
  equipped_frame?: string | null;
  equipped_banner?: string | null;
  equipped_theme?: string | null;
  equipped_avatar?: string | null;
}

export const metadata: Metadata = {
  title: "Pengaturan akun",
};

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
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk atau buat akun
        </Link>
      </div>
    );
  }

  const { data: profileData } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const profile = (profileData as SettingsProfileRow | null) ?? null;

  if (!profile) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-editorial text-2xl">Profil belum ditemukan.</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--dr-muted)" }}>
          Coba keluar lalu masuk kembali melalui halaman akun.
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-full px-5 py-2 text-sm font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Buka halaman akun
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

  const byFullSlug = new Map<string, ModuleLookupEntry>();
  const byLeafSlug = new Map<string, ModuleLookupEntry>();
  for (const sys of getAllOrganSystems()) {
    const sysMeta = inferSubjectMetaFromSlug(sys.slug);
    for (const ls of sys.lessons) {
      const fullKey = `${sys.slug}/${ls.slug}`.toLowerCase();
      const entry: ModuleLookupEntry = {
        canonicalSlug: `${sys.slug}/${ls.slug}`,
        title: ls.title,
        systemName: sys.name,
        systemCode: sysMeta.code,
      };
      byFullSlug.set(fullKey, entry);
      if (!byLeafSlug.has(ls.slug.toLowerCase())) {
        byLeafSlug.set(ls.slug.toLowerCase(), entry);
      }
    }
  }

  const completedOptions: CompletedAchievementOption[] = (completedRows ?? []).map((r) => {
    const resolved = resolveModulePresentation(String(r.module_slug), byFullSlug, byLeafSlug);
    return {
      moduleSlug: String(r.module_slug),
      canonicalSlug: resolved.canonicalSlug,
      title: resolved.title,
      systemName: resolved.systemName,
      systemCode: resolved.systemCode,
      score: Number(r.posttest_score ?? 0),
    };
  });

  let overallRank: number | null = null;
  let profileRank: 1 | 2 | 3 | null = null;
  let subjectTags: SubjectRankTag[] = [];

  try {
    const rankRes = await getRankingData({ period: "all", scope: "global" });
    const entry = rankRes.entries.find((e) => e.userId === profile.id) ?? null;
    if (entry) {
      overallRank = entry.rank;
      if (entry.rank === 1 || entry.rank === 2 || entry.rank === 3) {
        profileRank = entry.rank;
      }
      subjectTags = entry.subjectTags;
    }
  } catch {
    // Abaikan jika gagal mengambil ranking
  }

  const cleanHandle = String(profile.handle ?? "").replace(/^@+/, "");

  return (
    <div className="mx-auto max-w-5xl space-y-6 pb-10">

      <ProfileEditForm
        profile={{
          handle: cleanHandle,
          display_name: profile.display_name || cleanHandle,
          bio: profile.bio ?? "",
          academic_affiliation: profile.academic_affiliation ?? "",
          education_stage: profile.education_stage ?? "preklinik",
          study_focus: profile.study_focus ?? "",
          status_text: profile.status_text ?? "",
          avatar_url: profile.avatar_url ?? null,
          pinned_achievements: Array.isArray(profile.pinned_achievements)
            ? profile.pinned_achievements
            : [],
          show_detailed_scores: Boolean(profile.show_detailed_scores),
          default_identity_mode: profile.default_identity_mode ?? "pseudonymous",
          points_balance: Number(profile.points_balance ?? 0),
          equipped_frame: profile.equipped_frame ?? "frame_classic",
          equipped_banner: profile.equipped_banner ?? "banner_paper",
          equipped_theme: profile.equipped_theme ?? "theme_editorial",
          equipped_avatar: profile.equipped_avatar ?? "broty_default",
        }}
        completedModules={completedOptions}
        honors={{
          profileRank,
          overallRank,
          subjectTags,
        }}
        afterForm={<AccountSecurityForm currentEmail={user.email ?? ""} />}
      />
    </div>
  );
}
