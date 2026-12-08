import Link from "next/link";
import { CreateCommunityForm } from "@/components/communities/CreateCommunityForm";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

const CATEGORY_ORDER = [
  "faculty",
  "study_group",
  "exam_prep",
  "case_discussion",
  "specialty",
  "research",
  "general",
] as const;

const CAT_LABEL: Record<string, string> = {
  faculty: "Fakultas",
  study_group: "Kelompok belajar",
  exam_prep: "OSCE & UKMPPD",
  case_discussion: "Kasus klinis",
  specialty: "Spesialis",
  research: "Riset",
  general: "Umum",
};

interface CommunityRow {
  id: string;
  slug: string;
  name: string;
  category: string;
  description: string | null;
}

export default async function CommunitiesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: communities } = await supabase
    .from("communities")
    .select("id, slug, name, category, description")
    .is("deleted_at", null)
    .order("name", { ascending: true })
    .limit(120);

  const list = (communities ?? []) as CommunityRow[];

  const grouped = new Map<string, CommunityRow[]>();
  for (const c of list) {
    const key = c.category || "general";
    const arr = grouped.get(key) ?? [];
    arr.push(c);
    grouped.set(key, arr);
  }

  const orderedCategories = [
    ...CATEGORY_ORDER.filter((k) => grouped.has(k)),
    ...Array.from(grouped.keys()).filter(
      (k) => !(CATEGORY_ORDER as readonly string[]).includes(k)
    ),
  ];

  return (
    <div className="space-y-10">
      <header className="flex flex-wrap items-end justify-between gap-4 pt-6 sm:pt-12">
        <div className="space-y-1.5">
          <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
            Komunitas
          </h1>
          <p className="dr-meta-row dr-tabular">
            <span>{list.length} ruang diskusi aktif</span>
          </p>
        </div>

        <CreateCommunityForm isLoggedIn={Boolean(user)} />
      </header>

      {list.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Belum ada komunitas aktif.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Buat lingkar belajar pertamamu di atas.
          </p>
        </div>
      ) : (
        <section
          aria-label="Indeks papan komunitas"
          className="grid grid-cols-2 gap-x-8 gap-y-10 border-t pt-8 sm:grid-cols-3 lg:grid-cols-4"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {orderedCategories.map((cat) => {
            const boards = grouped.get(cat) ?? [];
            return (
              <div key={cat} className="min-w-0 space-y-2.5">
                <h2
                  className="border-b pb-1.5 text-xs font-semibold tracking-wide"
                  style={{
                    borderColor: "var(--dr-divider)",
                    color: "var(--dr-terracotta)",
                  }}
                >
                  {CAT_LABEL[cat] ?? cat}
                </h2>
                <ul className="space-y-1">
                  {boards.map((c) => (
                    <li key={c.id} className="truncate">
                      <Link
                        href={`/communities/${c.slug}`}
                        title={c.description || c.name}
                        className="text-sm leading-6 transition-colors hover:underline"
                        style={{ color: "var(--dr-forest)" }}
                      >
                        {c.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
