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

const SHORT_SUMMARY: Record<string, string> = {
  endokrin: "Aksis hormon, metabolisme, nutrisi, dan kelainan endokrin klinis.",
  forensik: "Visum et Repertum, tanatologi, dan aspek medikolegal.",
  gastrointestinal: "Saluran cerna, hepatobilier, pankreas, dan gangguan absorpsi.",
  hematoimmuno: "Imunologi dasar, anemia, koagulasi, dan infeksi sistemik.",
  indera: "Oftalmologi (mata merah, glaukoma, kornea) serta THT-KL.",
  intergumen: "Struktur kulit, morfologi lesi, dan dermatologi klinis.",
  kardiovaskular: "EKG, gagal jantung, hipertensi, BLS/ACLS, dan kasus jantung.",
  muskuloskeletal: "Artritis, penyakit reumatik, tulang, otot, dan sendi.",
  nefro: "Fisiologi nefron, ISK, AKI/PGK, batu ginjal, dan urologi.",
  neuro: "Jaras neuroanatomi, nyeri kepala, kejang, dan penyakit saraf.",
  obsgyn: "Anatomi–fisiologi maternal, ANC, persalinan, dan ginekologi.",
  osce: "Anamnesis, pemeriksaan fisik, CXR/EKG, panel lab, obat, dan EBM.",
  pediatri: "Neonatologi, kegawatan bayi baru lahir, dan kesehatan anak.",
  psikiatri: "Wawancara status mental, gangguan mood, cemas, dan psikotik.",
  pulmo: "Ventilasi, TB paru, asma, PPOK, pneumonia, dan efusi pleura.",
  skn: "Layanan primer, keselamatan pasien, PPI, dan manajemen RS.",
};

export default async function HomePage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);
  const featuredSystems = systems.slice(0, 6);

  const cookieStore = await cookies();
  const hasAuthCookie = cookieStore
    .getAll()
    .some((c) => c.name.startsWith("sb-") && c.name.includes("auth-token"));

  const supabase = await createClient();

  const [authRes, reqRes] = await Promise.all([
    hasAuthCookie ? supabase.auth.getUser() : Promise.resolve({ data: { user: null } }),
    supabase
      .from("material_requests")
      .select("id, requester_label, organ_system, topic, note, status, created_at")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  const isLoggedIn = Boolean(authRes.data.user);
  const initialRequests = (reqRes.data ?? []) as MaterialRequestItem[];

  return (
    <div className="space-y-20 sm:space-y-24">
      {/* 1. HERO SATU KOLOM LAPANG */}
      <section className="max-w-2xl space-y-6 pt-8 sm:pt-14">
        <div className="inline-flex items-center gap-2.5">
          <BrotyPortrait
            emotion="explaining"
            size={32}
            className="border"
            style={{ borderColor: "var(--dr-border)" }}
          />
          <span className="text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Ruang belajar sejawat bersama Seya
          </span>
        </div>

        <h1 className="font-editorial text-4xl leading-[1.08] tracking-tight sm:text-6xl">
          Setiap dokter pernah menjadi pembelajar.
        </h1>

        <p
          className="dr-justify max-w-[52ch] text-lg leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          Ulas blok. Diskusi lintas kampus. Tumbuh sebagai sejawat.
        </p>

        <div className="flex flex-wrap items-center gap-5 pt-2">
          <Link
            href={isLoggedIn ? "/materi" : "/auth"}
            className="rounded-full px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {isLoggedIn ? "Lanjutkan belajar" : "Mulai belajar"}
          </Link>

          <Link
            href="/feed"
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Buka feed sejawat
          </Link>
        </div>

        <p className="dr-meta-row dr-tabular pt-2">
          <span>{systems.length} sistem organ</span>
          <span aria-hidden="true">·</span>
          <span>{totalLessons} submateri</span>
          <span aria-hidden="true">·</span>
          <span>Preklinik &amp; Koas</span>
        </p>
      </section>

      {/* 2. PREVIEW KATALOG SISTEM ORGAN */}
      <section
        className="space-y-8 border-t pt-14"
        style={{ borderColor: "var(--dr-divider)" }}
        id="katalog-sistem"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-4">
          <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
            Materi per sistem organ
          </h2>
          <Link
            href="/materi"
            className="text-sm font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Lihat semua {systems.length} sistem
          </Link>
        </div>

        <div
          className="grid grid-cols-1 border-t sm:grid-cols-2 sm:gap-x-12"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {featuredSystems.map((sys) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="group block border-b py-5 transition-opacity hover:opacity-80"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-editorial text-xl leading-snug group-hover:underline">
                  {sys.name}
                </h3>
                <span
                  className="dr-tabular shrink-0 text-xs font-medium"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {sys.lessons.length} materi
                </span>
              </div>
              <p
                className="dr-justify mt-1.5 text-sm leading-relaxed"
                style={{ color: "var(--dr-muted)" }}
              >
                {SHORT_SUMMARY[sys.slug] ?? "Konsep inti dan latihan pre/posttest."}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 3. USULAN MATERI */}
      <section
        className="border-t pt-14"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <MaterialRequestSection initialRequests={initialRequests} />
      </section>

      {/* 4. SUMPAH HIPOKRATES (TERBUKA LANGSUNG, TANPA DROPDOWN) */}
      <section
        className="space-y-6 border-t pt-14"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <h2 className="font-editorial text-2xl leading-snug sm:text-3xl">
          Sumpah Hipokrates
        </h2>
        <div className="dr-justify">
          <HippocraticOathSection />
        </div>
      </section>

      {/* 5. KOTAK PERKENALAN SEYA (BUDI PANASEA) */}
      <section
        className="border-t pt-14"
        style={{ borderColor: "var(--dr-divider)" }}
      >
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
                  Halo, ini Seya — Budi Panasea.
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
