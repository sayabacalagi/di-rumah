import Link from "next/link";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CAT_LABEL: Record<string, string> = {
  faculty: "Fakultas",
  study_group: "Kelompok belajar",
  specialty: "Spesialis",
  research: "Riset",
  exam_prep: "OSCE & UKMPPD",
  case_discussion: "Kasus klinis",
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
    <div className="space-y-10">
      <header className="space-y-3 py-4 sm:py-8">
        <p className="dr-eyebrow">Komunitas</p>
        <h1 className="font-editorial text-3xl leading-[1.15] tracking-tight sm:text-4xl">
          Temukan teman seperjalanan.
        </h1>
        <p className="max-w-[65ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          Bergabung dengan ruang belajar berdasarkan tahap studi, persiapan OSCE/UKMPPD, atau buat
          lingkar belajarmu sendiri.
        </p>
        <div className="pt-2">
          <CreateCommunityForm isLoggedIn={Boolean(user)} />
        </div>
      </header>

      {list.length === 0 ? (
        <div className="dr-card p-8 text-center" style={{ borderStyle: "dashed" }}>
          <p className="font-editorial text-xl">Belum ada komunitas aktif.</p>
          <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
            Buat lingkar belajar pertamamu di atas untuk mulai berdiskusi bersama sejawat.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
          {list.map((c) => (
            <Link
              key={c.id}
              href={`/communities/${c.slug}`}
              className="dr-card group flex min-w-0 flex-col justify-between gap-3 p-6 transition-colors hover:border-[var(--dr-forest)]"
            >
              <div className="space-y-2">
                <p className="dr-meta-row">
                  <span>{CAT_LABEL[c.category] ?? c.category}</span>
                </p>
                <h2 className="font-editorial text-xl leading-snug">{c.name}</h2>
                <p
                  className="line-clamp-2 text-sm leading-relaxed"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {c.description || "Ruang diskusi belajar bersama sejawat."}
                </p>
              </div>
              <span
                className="inline-block w-fit text-sm font-medium group-hover:underline"
                style={{ color: "var(--dr-forest)" }}
              >
                Buka komunitas
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
