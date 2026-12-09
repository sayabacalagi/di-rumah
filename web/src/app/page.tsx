import { cookies } from "next/headers";
import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { TrakteerButton } from "@/components/support/TrakteerButton";
import { HippocraticOathSection } from "@/components/home/HippocraticOathSection";
import {
  MaterialRequestSection,
  type MaterialRequestItem,
} from "@/components/home/MaterialRequestSection";
import { getAllOrganSystems } from "@/lib/content/obsidian";
import { createClient } from "@/lib/supabase/server";

export default async function HomePage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  const supabase = await createClient();

  const [, reqRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } }),
    supabase
      .from("material_requests")
      .select("id, requester_label, organ_system, topic, note, status, created_at")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const initialRequests = (reqRes.data ?? []) as MaterialRequestItem[];

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* 1. HERO SATU KOLOM LAPANG */}
      <section className="space-y-5 pt-2">
        <p className="dr-eyebrow">Ruang Belajar &amp; Komunitas Sejawat</p>
        <h1 className="font-editorial text-3xl leading-tight tracking-tight sm:text-5xl">
          Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna.
        </h1>
        <p className="max-w-2xl text-sm leading-relaxed sm:text-base" style={{ color: "var(--dr-muted)" }}>
          Akses {totalLessons} submateri di {systems.length} sistem, cek baseline lewat Pretest,
          bedah konsep bersama Seya, dan pantau progres belajarmu.
        </p>
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <Link
            href="/materi"
            className="inline-block rounded-full px-5 py-2.5 text-xs font-medium transition-opacity hover:opacity-90 sm:text-sm"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Jelajahi Materi
          </Link>
          <Link
            href="/feed"
            className="inline-block rounded-full border px-5 py-2.5 text-xs font-medium transition-colors hover:opacity-80 sm:text-sm"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-ink)",
            }}
          >
            Ke Feed
          </Link>
        </div>
      </section>

      {/* 2. USULAN MATERI */}
      <section className="border-t pt-14" style={{ borderColor: "var(--dr-divider)" }}>
        <MaterialRequestSection initialRequests={initialRequests} />
      </section>

      {/* 3. SUMPAH HIPOKRATES */}
      <section className="space-y-6 border-t pt-14" style={{ borderColor: "var(--dr-divider)" }}>
        <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
          Sumpah Hipokrates
        </h2>
        <div className="dr-justify">
          <HippocraticOathSection />
        </div>
      </section>

      {/* 4. KOTAK PERKENALAN SEYA (BUDI PANASEA) */}
      <section className="border-t pt-14" style={{ borderColor: "var(--dr-divider)" }}>
        <div className="dr-card p-6 sm:p-8">
          <div className="flex flex-col gap-6 sm:flex-row sm:items-start">
            <BrotyPortrait
              emotion="thinking"
              size={84}
              className="shrink-0 border"
              style={{ borderColor: "var(--dr-border)" }}
            />

            <div className="min-w-0 flex-1 space-y-3">
              <div className="space-y-1">
                <p className="dr-eyebrow">Kenalan dulu</p>
                <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
                  Ayo belajar bersama Seya — Budi Panasea.
                </h2>
              </div>

              <p className="dr-justify text-sm leading-relaxed sm:text-[15px]" style={{ color: "var(--dr-muted)" }}>
                Nama panjangnya <strong style={{ color: "var(--dr-ink)" }}>Budi Panasea</strong>.
                Orang tuanya memberi nama <em>Panasea</em> karena dalam mitologi, Panasea adalah
                lambang obat dari segala penyakit—harapan besar supaya kelak ia bisa menolong banyak
                orang.
              </p>

              <p className="dr-justify text-sm leading-relaxed sm:text-[15px]" style={{ color: "var(--dr-muted)" }}>
                Kenapa ia ada di sini? Jujur saja, Seya sebenarnya sangat takut menghadapi{" "}
                <strong style={{ color: "var(--dr-ink)" }}>OSCE</strong> dan sering lupa materi
                yang baru semalam dibaca. Karena itu ia ingin belajar bersama kalian semua di
                di-rumah. Yuk, bantu Seya mengulang blok, menaklukkan soal, dan pelan-pelan jadi
                sejawat yang lebih siap.
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <Link
                  href="/materi"
                  className="inline-block rounded-full px-5 py-2 text-xs font-medium transition-opacity hover:opacity-90 sm:text-sm"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  Bantu Seya belajar
                </Link>
                <TrakteerButton />
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
