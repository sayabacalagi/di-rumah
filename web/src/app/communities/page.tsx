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
    <div className="space-y-12">
      <header className="space-y-3 pt-6 sm:pt-12">
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Komunitas
        </h1>
        <p className="max-w-[52ch] text-base leading-relaxed" style={{ color: "var(--dr-muted)" }}>
          Lingkar belajar lintas kampus.
        </p>
        <div className="pt-2">
          <CreateCommunityForm isLoggedIn={Boolean(user)} />
        </div>
      </header>

      {list.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Belum ada komunitas aktif.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Buat lingkar belajar pertamamu di atas.
          </p>
        </div>
      ) : (
        <div
          className="grid grid-cols-1 border-t sm:grid-cols-2 sm:gap-x-12"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {list.map((c) => (
            <Link
              key={c.id}
              href={`/communities/${c.slug}`}
              className="group block border-b py-6 transition-opacity hover:opacity-80"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="flex items-baseline justify-between gap-4">
                <h2 className="font-editorial text-xl leading-snug group-hover:underline sm:text-2xl">
                  {c.name}
                </h2>
                <span
                  className="shrink-0 text-xs font-medium"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {CAT_LABEL[c.category] ?? c.category}
                </span>
              </div>
              <p
                className="mt-1.5 line-clamp-2 text-sm leading-relaxed"
                style={{ color: "var(--dr-muted)" }}
              >
                {c.description || "Ruang diskusi belajar bersama sejawat."}
              </p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
