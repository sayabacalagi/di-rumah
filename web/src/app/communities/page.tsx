import Link from "next/link";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CAT_LABEL: Record<string, string> = {
  faculty: "Fakultas",
  study_group: "Study Group",
  specialty: "Spesialis",
  research: "Riset",
  exam_prep: "OSCE / UKMPPD",
  case_discussion: "Kasus Klinis",
  general: "Umum",
};

export default async function CommunitiesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: communities } = await supabase
    .from("communities")
    .select("id, slug, name, category, description, visibility")
    .is("deleted_at", null)
    .order("created_at", { ascending: true })
    .limit(50);

  const list = communities ?? [];

  return (
    <div className="space-y-6">
      <header className="space-y-3">
        <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--dr-terracotta)" }}>
          COMMUNITIES &amp; CIRCLES
        </p>
        <h1 className="font-editorial text-3xl">Temukan teman seperjalanan.</h1>
        <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
          Bergabung dengan ruang belajar berdasarkan tahap studi, persiapan OSCE/UKMPPD, atau buat Circle sendiri.
        </p>
        <CreateCommunityForm isLoggedIn={Boolean(user)} />
      </header>

      {list.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada komunitas aktif.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Jalankan 0003_seed_communities.sql di Supabase SQL Editor atau buat Circle pertamamu di atas.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          {list.map((c) => (
            <Link
              key={c.id}
              href={`/communities/${c.slug}`}
              className="rounded-2xl border p-5 transition-colors hover:border-emerald-700/50"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
            >
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
              >
                {CAT_LABEL[c.category] ?? c.category}
              </span>
              <h2 className="font-editorial mt-3 text-xl">{c.name}</h2>
              <p className="mt-1 line-clamp-2 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                {c.description || "Ruang diskusi belajar bersama sejawat."}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
