import Link from "next/link";
import { ScrollChapterReveal } from "@/components/home/ScrollChapterReveal";
import { SeyaEmotionsShowcase } from "@/components/home/SeyaEmotionsShowcase";
import { TrakteerButton } from "@/components/support/TrakteerButton";
import { HippocraticOathSection } from "@/components/home/HippocraticOathSection";
import {
  MaterialRequestSection,
  type MaterialRequestItem,
} from "@/components/home/MaterialRequestSection";
import homeStats from "@/generated/home-stats.json";
import { createAdminClient, createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

let homeReqCache: { expiresAt: number; items: MaterialRequestItem[] } | null = null;

async function getInitialRequests(): Promise<MaterialRequestItem[]> {
  const now = Date.now();
  if (homeReqCache && homeReqCache.expiresAt > now) return homeReqCache.items;
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("material_requests")
    .select("id, requester_label, organ_system, topic, note, status, created_at")
    .order("created_at", { ascending: false })
    .limit(12);
  const items = (data ?? []) as MaterialRequestItem[];
  homeReqCache = { expiresAt: now + 60_000, items };
  return items;
}

interface ResumeLessonInfo {
  href: string;
  title: string;
  systemName: string;
  statusLabel: string;
}

function formatSlugTitle(slug: string): string {
  return slug
    .split("-")
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

async function getResumeLesson(): Promise<ResumeLessonInfo | null> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return null;

    const { data } = await supabase
      .from("learning_progress")
      .select("module_slug, pretest_score, posttest_score, completed, raw_record, updated_at")
      .eq("user_id", user.id)
      .eq("completed", false)
      .order("updated_at", { ascending: false })
      .limit(1);

    const row = data?.[0];
    if (!row || !row.module_slug) return null;

    const parts = String(row.module_slug).split("/").filter(Boolean);
    if (parts.length < 2) return null;

    const [branchSlug, lessonSlug] = parts;
    const raw = (row.raw_record ?? {}) as Record<string, unknown>;
    const title =
      typeof raw.lessonTitle === "string" && raw.lessonTitle.trim()
        ? raw.lessonTitle.trim()
        : formatSlugTitle(lessonSlug);
    const systemName =
      typeof raw.systemName === "string" && raw.systemName.trim()
        ? raw.systemName.trim()
        : formatSlugTitle(branchSlug);

    const statusLabel =
      row.pretest_score !== null && row.posttest_score === null
        ? "Pretest selesai · Lanjut baca & Posttest"
        : row.posttest_score !== null
          ? "Posttest belum dikunci · Lanjutkan"
          : "Sedang dipelajari";

    return {
      href: `/materi/${branchSlug}/${lessonSlug}`,
      title,
      systemName,
      statusLabel,
    };
  } catch {
    return null;
  }
}

export default async function HomePage() {
  const { systemCount, totalLessons } = homeStats;
  const [initialRequests, resumeLesson] = await Promise.all([getInitialRequests(), getResumeLesson()]);

  return (
    <div className="space-y-24 pb-12 sm:space-y-36">
      {/* 1. HERO: ONE MESSAGE, ONE VISUAL (FRAMELESS SEYA FULL BODY) */}
      <section className="dr-reveal space-y-10 pt-6 sm:space-y-14 sm:pt-12">
        <div className="mx-auto max-w-4xl space-y-6 text-center">
          <p className="dr-eyebrow">Ruang Belajar &amp; Komunitas Sejawat</p>
          <h1 className="font-editorial dr-hero-display">
            Belajar bareng, tumbuh bareng, tanpa harus selalu terlihat sempurna.
          </h1>
          <p
            className="mx-auto max-w-[54ch] text-base leading-[1.75] sm:text-lg"
            style={{ color: "var(--dr-muted)" }}
          >
            Akses {totalLessons} submateri di {systemCount} sistem, cek baseline lewat Pretest,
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

          {resumeLesson && (
            <div className="mx-auto max-w-xl pt-3 text-left">
              <Link
                href={resumeLesson.href}
                className="group flex items-center justify-between gap-4 rounded-2xl border px-4 py-3.5 transition-colors hover:border-[var(--dr-forest)]"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div className="min-w-0 space-y-0.5">
                  <p
                    className="text-[11px] font-semibold uppercase tracking-wider"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    Lanjutkan Terakhir Dibaca · {resumeLesson.systemName}
                  </p>
                  <p
                    className="truncate text-sm font-semibold sm:text-base"
                    style={{ color: "var(--dr-ink)" }}
                  >
                    {resumeLesson.title}
                  </p>
                  <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                    {resumeLesson.statusLabel}
                  </p>
                </div>
                <span
                  className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-transform group-hover:translate-x-0.5"
                  style={{
                    backgroundColor: "var(--dr-forest)",
                    color: "var(--dr-on-primary)",
                  }}
                >
                  Lanjut →
                </span>
              </Link>
            </div>
          )}
        </div>

        {/* Dominant frameless visual — Seya full body directly on canvas */}
        <div className="relative mx-auto flex max-w-3xl items-center justify-center pt-2">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute h-72 w-72 rounded-full blur-3xl opacity-30 sm:h-96 sm:w-96"
            style={{ backgroundColor: "var(--dr-sage)" }}
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/seya/seya-full.png"
            width={620}
            height={720}
            alt="Seya (Budi Panasea) — pendamping belajar di ruang belajar di-rumah"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            className="dr-seya-frameless relative max-h-[440px] w-auto object-contain sm:max-h-[520px]"
          />
        </div>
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

      {/* 3. USULAN MATERI: CLEAN EDITORIAL SURFACE */}
      <ScrollChapterReveal>
        <MaterialRequestSection initialRequests={initialRequests} />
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

      {/* 5. KENALAN DULU — SEYA & EMOSINYA (FRAMELESS APPLE-STYLE SPOTLIGHT) */}
      <ScrollChapterReveal
        className="border-t pt-16 sm:pt-24"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <section className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-center lg:gap-14">
          <div className="lg:col-span-5">
            <SeyaEmotionsShowcase />
          </div>

          <div className="space-y-5 lg:col-span-7">
            <div className="space-y-2">
              <p className="dr-eyebrow">Kenalan dulu</p>
              <h2 className="font-editorial dr-chapter-display">
                Ayo belajar bersama Seya — Budi Panasea.
              </h2>
            </div>

            <p
              className="dr-justify text-sm leading-[1.85] sm:text-base"
              style={{ color: "var(--dr-muted)" }}
            >
              Nama panjangnya <strong style={{ color: "var(--dr-ink)" }}>Budi Panasea</strong>.
              Orang tuanya memberi nama <em>Panasea</em> karena dalam mitologi, Panasea adalah
              lambang obat dari segala penyakit—harapan besar supaya kelak ia bisa menolong banyak
              orang.
            </p>

            <p
              className="dr-justify text-sm leading-[1.85] sm:text-base"
              style={{ color: "var(--dr-muted)" }}
            >
              Kenapa ia ada di sini? Jujur saja, Seya sebenarnya sangat takut menghadapi{" "}
              <strong style={{ color: "var(--dr-ink)" }}>OSCE</strong> dan sering lupa materi
              yang baru semalam dibaca. Karena itu ia ingin belajar bersama kalian semua di
              di-rumah. Yuk, bantu Seya mengulang blok, menaklukkan soal, dan pelan-pelan jadi
              sejawat yang lebih siap.
            </p>

            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/materi"
                className="dr-btn-primary inline-block rounded-full px-6 py-3 text-xs font-semibold sm:text-sm"
              >
                Bantu Seya belajar
              </Link>
              <TrakteerButton />
            </div>
          </div>
        </section>
      </ScrollChapterReveal>
    </div>
  );
}
