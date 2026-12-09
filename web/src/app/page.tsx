import { cookies } from "next/headers";
import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { ScrollChapterReveal } from "@/components/home/ScrollChapterReveal";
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
    <div className="space-y-24 pb-10 sm:space-y-32">
      {/* 1. HERO: CENTERED EDITORIAL DISPLAY + DOMINANT VISUAL STAGE */}
      <section className="dr-reveal space-y-12 pt-6 sm:space-y-16 sm:pt-12">
        <div className="mx-auto max-w-4xl space-y-6 text-center">
          <p className="dr-eyebrow">Ruang Belajar &amp; Komunitas Sejawat</p>
          <h1 className="font-editorial dr-hero-display">
            Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna.
          </h1>
          <p
            className="mx-auto max-w-[54ch] text-base leading-[1.75] sm:text-lg"
            style={{ color: "var(--dr-muted)" }}
          >
            Akses {totalLessons} submateri di {systems.length} sistem, cek baseline lewat Pretest,
            bedah konsep bersama Seya, dan pantau progres belajarmu.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href="/materi"
              className="dr-btn-primary rounded-full px-7 py-3.5 text-sm font-semibold"
            >
              Jelajahi Materi
            </Link>
            <Link
              href="/feed"
              className="dr-btn-secondary rounded-full px-6 py-3.5 text-sm font-medium"
            >
              Ke Feed
            </Link>
          </div>
        </div>

        <figure className="dr-hero-stage overflow-hidden rounded-[28px] p-5 sm:p-10">
          <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl bg-[#FAF8F3] p-4 sm:p-6">
            <img
              src="/images/FIGURE_2-1_Anterior_abdominal_wall_anatomy.png"
              alt="Visualisasi anatomi dinding abdomen anterior di ruang belajar di-rumah"
              loading="eager"
              className="mx-auto max-h-[420px] w-full object-contain"
            />
          </div>
        </figure>
      </section>

      {/* 2. TENTANG DI-RUMAH: FULL-BLEED DARK CONTRAST EDITORIAL BAND */}
      <ScrollChapterReveal className="dr-full-bleed dr-contrast-band border-y py-20 sm:py-28">
        <section className="mx-auto max-w-5xl px-4 sm:px-6">
          <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-14">
            <div className="space-y-4 lg:col-span-6">
              <p className="dr-eyebrow">Tentang di-rumah</p>
              <h2 className="font-editorial dr-chapter-display">
                “Belajar bersama. Bertumbuh sebagai sejawat.”
              </h2>
            </div>

            <div className="space-y-5 lg:col-span-6">
              <p className="text-base leading-[1.8] text-[#F4F1EA]/90 sm:text-lg">
                <strong>di-rumah</strong> lahir dari hal-hal yang telah kita pelajari, catat,
                diskusikan, dan lalui bersama selama perjalanan pendidikan kedokteran.
              </p>
              <p className="dr-contrast-muted text-sm leading-[1.8] sm:text-base">
                Tempat ini bukan pengganti buku teks, jurnal ilmiah, ataupun bimbingan klinis. Ia
                adalah ruang tambahan untuk memahami kembali ilmu yang kita pelajari, menguji
                pemahaman, dan berbagi pengetahuan dengan sesama sejawat.
              </p>
            </div>
          </div>
        </section>
      </ScrollChapterReveal>

      {/* 3. USULAN MATERI: CLEAN ELEVATED EDITORIAL SURFACE */}
      <ScrollChapterReveal>
        <section className="dr-card dr-card-elevated rounded-[28px] p-6 sm:p-10 lg:p-12">
          <MaterialRequestSection initialRequests={initialRequests} />
        </section>
      </ScrollChapterReveal>

      {/* 4. SUMPAH HIPOKRATES: SPACIOUS CEREMONIAL READING CHAPTER */}
      <ScrollChapterReveal
        className="border-t pt-16 sm:pt-24"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <section className="mx-auto max-w-4xl space-y-8">
          <h2 className="font-editorial dr-chapter-display text-center">
            Sumpah Hipokrates
          </h2>
          <div className="dr-justify">
            <HippocraticOathSection />
          </div>
        </section>
      </ScrollChapterReveal>

      {/* 5. KOTAK PERKENALAN SEYA (BUDI PANASEA): WARM SPLIT-SCREEN SPOTLIGHT */}
      <ScrollChapterReveal
        className="border-t pt-16 sm:pt-24"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <section className="dr-card dr-card-elevated overflow-hidden rounded-[28px]">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div
              className="flex flex-col items-center justify-center gap-4 border-b p-8 text-center lg:col-span-4 lg:border-b-0 lg:border-r lg:p-10"
              style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
            >
              <BrotyPortrait
                emotion="thinking"
                size={112}
                className="shrink-0 border"
                style={{ borderColor: "var(--dr-border)" }}
              />
              <p className="dr-eyebrow">Kenalan dulu</p>
            </div>

            <div className="flex flex-col justify-center space-y-4 p-7 sm:p-10 lg:col-span-8 lg:p-12">
              <h2 className="font-editorial text-2xl leading-snug sm:text-4xl">
                Ayo belajar bersama Seya — Budi Panasea.
              </h2>

              <p
                className="dr-justify text-sm leading-[1.8] sm:text-[15.5px]"
                style={{ color: "var(--dr-muted)" }}
              >
                Nama panjangnya <strong style={{ color: "var(--dr-ink)" }}>Budi Panasea</strong>.
                Orang tuanya memberi nama <em>Panasea</em> karena dalam mitologi, Panasea adalah
                lambang obat dari segala penyakit—harapan besar supaya kelak ia bisa menolong banyak
                orang.
              </p>

              <p
                className="dr-justify text-sm leading-[1.8] sm:text-[15.5px]"
                style={{ color: "var(--dr-muted)" }}
              >
                Kenapa ia ada di sini? Jujur saja, Seya sebenarnya sangat takut menghadapi{" "}
                <strong style={{ color: "var(--dr-ink)" }}>OSCE</strong> dan sering lupa materi
                yang baru semalam dibaca. Karena itu ia ingin belajar bersama kalian semua di
                di-rumah. Yuk, bantu Seya mengulang blok, menaklukkan soal, dan pelan-pelan jadi
                sejawat yang lebih siap.
              </p>

              <div className="flex flex-wrap items-center gap-3.5 pt-3">
                <Link
                  href="/materi"
                  className="dr-btn-primary inline-block rounded-full px-6 py-3 text-xs font-semibold sm:text-sm"
                >
                  Bantu Seya belajar
                </Link>
                <TrakteerButton />
              </div>
            </div>
          </div>
        </section>
      </ScrollChapterReveal>
    </div>
  );
}
