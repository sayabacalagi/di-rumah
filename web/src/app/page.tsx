import { cookies } from "next/headers";
import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { FeedClient } from "@/components/feed/FeedClient";
import { MaterialRequestSection, type MaterialRequestItem } from "@/components/home/MaterialRequestSection";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { hydrateFeedPosts } from "@/lib/feed/hydrate";
import { createClient } from "@/lib/supabase/server";
import type { CurrentUserProfile, FeedPost } from "@/types/social";

export default async function HomePage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  const supabase = await createClient();

  const feedPromise = supabase
    .from("feed_posts_view")
    .select(
      "id, public_author_id, author_display_name, author_handle, author_avatar_url, author_stage, author_affiliation, identity_mode, is_anonymous, is_owner, post_type, medical_label, content, reference_meta, created_at"
    )
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(16);

  const reqPromise = supabase
    .from("material_requests")
    .select("id, requester_label, organ_system, topic, note, status, created_at")
    .order("created_at", { ascending: false })
    .limit(12);

  const [authRes, feedRes, reqRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } }),
    feedPromise,
    reqPromise,
  ]);
  const initialRequests = (reqRes.data ?? []) as MaterialRequestItem[];

  const user = authRes.data.user;
  let currentUser: CurrentUserProfile | null = null;
  if (user) {
    const { data: prof } = await supabase
      .from("profiles")
      .select("id, handle, display_name, bio, academic_affiliation, education_stage, default_identity_mode")
      .eq("id", user.id)
      .maybeSingle();
    if (prof) {
      currentUser = {
        id: prof.id,
        handle: prof.handle,
        display_name: prof.display_name,
        bio: prof.bio ?? "",
        academic_affiliation: prof.academic_affiliation ?? "",
        education_stage: prof.education_stage ?? "preklinik",
        default_identity_mode:
          prof.default_identity_mode === "professional" ? "professional" : "pseudonymous",
      };
    }
  }

  const rows = (feedRes.data ?? []) as FeedPost[];
  const hasMore = rows.length > 15;
  const rawPosts = hasMore ? rows.slice(0, 15) : rows;
  const initialPosts = await hydrateFeedPosts(supabase, rawPosts, user?.id ?? null);
  const initialCursor =
    hasMore && initialPosts.length > 0 ? initialPosts[initialPosts.length - 1].created_at : null;

  return (
    <div className="space-y-12">
      <section
        className="grid grid-cols-1 items-center gap-8 border-b pb-10 lg:grid-cols-12"
        style={{ borderColor: "var(--dr-border)" }}
      >
        <div className="space-y-5 lg:col-span-7">
          <p
            className="text-xs font-bold tracking-widest uppercase"
            style={{ color: "var(--dr-terracotta)" }}
          >
            RUANG BELAJAR UNTUK SEJAWAT
          </p>
          <h1 className="font-editorial text-4xl leading-[1.12] sm:text-5xl">
            Setiap dokter pernah menjadi pembelajar.
          </h1>
          <p className="max-w-xl text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            Belajar bersama, bertumbuh sebagai sejawat. Ruang tenang bernuansa editorial untuk
            mengulas blok, berdiskusi lintas kampus, dan saling menyemangati di perjalanan
            preklinik maupun koas.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              href={currentUser ? "/materi" : "/auth"}
              className="rounded-md px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {currentUser ? "Lanjutkan Belajar" : "Mulai Belajar"}
            </Link>
            <Link
              href="/materi"
              className="rounded-md border px-5 py-2.5 text-sm font-semibold transition-colors"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              Jelajahi Materi
            </Link>
          </div>
        </div>

        <div
          className="rounded-lg border p-6 lg:col-span-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center gap-3.5">
            <BrotyPortrait emotion="explaining" size={56} className="border" style={{ borderColor: "var(--dr-border)" }} />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dr-forest)" }}>
                Ringkasan Ruang Belajar
              </p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Halo sejawat! Broty siap menemani blok &amp; stasemu.
              </p>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-4 border-y py-4" style={{ borderColor: "var(--dr-border)" }}>
            <div>
              <p className="font-editorial text-3xl">{systems.length}</p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>Sistem Organ</p>
            </div>
            <div>
              <p className="font-editorial text-3xl">{totalLessons}</p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>Submateri Aktif</p>
            </div>
          </div>
          <blockquote
            className="font-editorial mt-4 border-l-2 pl-3.5 text-base leading-snug"
            style={{ borderColor: "var(--dr-terracotta)" }}
          >
            “Belajar bersama. Bertumbuh sebagai sejawat.”
          </blockquote>
        </div>
      </section>

      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p
              className="text-xs font-bold tracking-widest uppercase"
              style={{ color: "var(--dr-terracotta)" }}
            >
              LINI MASA SEJAWAT
            </p>
            <h2 className="font-editorial mt-1 text-2xl sm:text-3xl">
              Diskusi, catatan, &amp; pencapaian belajar.
            </h2>
          </div>
          <Link
            href="/ranking"
            className="text-xs font-semibold hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Lihat Peringkat Posttest →
          </Link>
        </div>

        <FeedClient
          initialPosts={initialPosts}
          initialCursor={initialCursor}
          currentUser={currentUser}
        />
      </section>

      <MaterialRequestSection initialRequests={initialRequests} />
    </div>
  );
}
