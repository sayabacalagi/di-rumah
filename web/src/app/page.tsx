import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { InteractiveLearningDemo } from "@/components/home/InteractiveLearningDemo";
import { ScrollChapterReveal } from "@/components/home/ScrollChapterReveal";
import { getAllOrganSystems } from "@/lib/content/obsidian";

export default function HomePage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);
  const highlightedSystems = systems.filter((s) => s.lessons.length >= 10).slice(0, 6);
  const curriculumPreview = highlightedSystems.length > 0 ? highlightedSystems : systems.slice(0, 6);

  return (
    <div className="space-y-24 pb-8 sm:space-y-36">
      {/* HERO: ONE MESSAGE, ONE VISUAL */}
      <section className="dr-reveal space-y-12 pt-4 sm:space-y-16 sm:pt-10">
        <div className="mx-auto max-w-4xl space-y-6 text-center">
          <p className="dr-eyebrow">di-rumah Belajar FK</p>
          <h1 className="font-editorial dr-hero-display">
            Belajar kedokteran, dengan cara yang lebih bermakna.
          </h1>
          <p
            className="mx-auto max-w-[44ch] text-base leading-[1.7] sm:text-lg"
            style={{ color: "var(--dr-muted)" }}
          >
            Ruang belajar untuk memahami kedokteran, bukan sekadar menghafalnya.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
            <Link
              href="/materi"
              className="dr-btn-primary rounded-full px-7 py-3.5 text-sm font-semibold"
            >
              Mulai Belajar
            </Link>
            <a
              href="#chapter-04"
              className="dr-btn-secondary rounded-full px-6 py-3.5 text-sm font-medium"
            >
              Jelajahi Kurikulum
            </a>
          </div>
        </div>

        {/* Dominant editorial medical composition */}
        <figure className="dr-hero-stage overflow-hidden rounded-[28px] p-5 sm:p-10">
          <div className="mx-auto max-w-3xl overflow-hidden rounded-2xl bg-[#FAF8F3] p-4 sm:p-6">
            <img
              src="/images/FIGURE_2-1_Anterior_abdominal_wall_anatomy.png"
              alt="Ilustrasi anatomi dinding abdomen anterior sebagai representasi belajar kedokteran berbasis visual"
              loading="eager"
              className="mx-auto max-h-[430px] w-full object-contain"
            />
          </div>
          <figcaption className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-[#F4F1EA]/70">
            <span>Visualisasi Anatomi &amp; Klinis Terstruktur</span>
            <span className="dr-tabular">
              {systems.length} Modul · {totalLessons} Submateri
            </span>
          </figcaption>
        </figure>
      </section>

      {/* CHAPTER 01: THE PROBLEM */}
      <ScrollChapterReveal
        className="border-t pt-16 sm:pt-24"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <section
          id="chapter-01"
          aria-labelledby="chapter-01-heading"
          className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-center lg:gap-14"
        >
          <div className="space-y-5 lg:col-span-6">
            <p className="dr-eyebrow">01 / The Problem</p>
            <h2 id="chapter-01-heading" className="font-editorial dr-chapter-display">
              Medicine is more than memorizing facts.
            </h2>
          </div>

          <div className="space-y-5 lg:col-span-6">
            <p className="text-base leading-[1.8] sm:text-lg" style={{ color: "var(--dr-ink)" }}>
              Tumpukan catatan tanpa struktur membuat ilmu kedokteran terasa seperti daftar hafalan
              yang cepat menguap sebelum ujian maupun stase.
            </p>
            <p className="text-sm leading-[1.8] sm:text-base" style={{ color: "var(--dr-muted)" }}>
              Pemahaman klinis yang tahan lama lahir saat kamu bisa menghubungkan anatomi,
              fisiologi, patofisiologi, dan pengambilan keputusan pasien dalam satu benang merah
              yang jernih.
            </p>
          </div>
        </section>
      </ScrollChapterReveal>

      {/* CHAPTER 02: THE EXPERIENCE (FULL-BLEED DARK CONTRAST BAND) */}
      <ScrollChapterReveal className="dr-full-bleed dr-contrast-band border-y py-20 sm:py-28">
        <section
          id="chapter-02"
          aria-labelledby="chapter-02-heading"
          className="mx-auto max-w-5xl px-4 sm:px-6"
        >
          <div className="grid grid-cols-1 gap-12 lg:grid-cols-12 lg:items-start">
            <div className="space-y-6 lg:sticky lg:top-28 lg:col-span-5">
              <p className="dr-eyebrow">02 / The Experience</p>
              <h2 id="chapter-02-heading" className="font-editorial dr-chapter-display">
                See how everything connects.
              </h2>
              <p className="dr-contrast-muted text-sm leading-[1.8] sm:text-base">
                Setiap topik disusun seperti publikasi akademik yang tenang: dimulai dari peta
                kompetensi, berlanjut ke diagram anatomi dan mekanisme, hingga rangkuman klinis yang
                nyaman dibaca lama.
              </p>
              <div className="pt-2">
                <Link
                  href="/materi"
                  className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-opacity hover:opacity-90"
                  style={{ backgroundColor: "#FAF8F3", color: "#1C2420" }}
                >
                  <span>Lihat contoh materi</span>
                  <span className="dr-arrow-glide">→</span>
                </Link>
              </div>
            </div>

            <div className="space-y-6 lg:col-span-7">
              <figure className="dr-contrast-surface overflow-hidden rounded-[24px] border p-4 sm:p-6">
                <div className="overflow-hidden rounded-2xl bg-[#FAF8F3] p-4">
                  <img
                    src="/images/FIGURE_2-2_Intercostal_and_subcostal_nerves.png"
                    alt="Diagram jaras saraf interkostal dan subkostal"
                    loading="lazy"
                    className="max-h-[380px] w-full object-contain"
                  />
                </div>
                <figcaption className="mt-3.5 text-xs text-[#F4F1EA]/70">
                  Bagan anatomi terintegrasi langsung di dalam alur bacaan submateri.
                </figcaption>
              </figure>

              <div className="dr-contrast-surface space-y-4 rounded-[24px] border p-6">
                <p className="text-[11px] font-semibold uppercase tracking-widest text-[#A7B5A0]">
                  Struktur Submateri Nyata
                </p>
                <div className="divide-y divide-[#F4F1EA]/10">
                  {curriculumPreview.slice(0, 3).map((sys) => (
                    <Link
                      key={sys.slug}
                      href={`/materi/${sys.slug}`}
                      className="group flex items-center justify-between gap-4 py-3.5 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <p className="font-editorial text-lg text-[#F4F1EA]">{sys.name}</p>
                        <p className="truncate text-xs text-[#F4F1EA]/65">
                          {sys.lessons
                            .slice(0, 2)
                            .map((l) => l.title)
                            .join(" · ")}
                        </p>
                      </div>
                      <span className="shrink-0 text-xs font-semibold text-[#A7B5A0]">
                        {sys.lessons.length} topik <span className="dr-arrow-glide">→</span>
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </ScrollChapterReveal>

      {/* CHAPTER 03: THE INTERACTION (LIVE FUNCTIONAL UI DEMO) */}
      <ScrollChapterReveal>
        <section id="chapter-03" aria-labelledby="chapter-03-heading" className="space-y-8">
          <div className="max-w-2xl space-y-3">
            <p className="dr-eyebrow">03 / The Interaction</p>
            <h2 id="chapter-03-heading" className="font-editorial dr-chapter-display">
              Knowledge becomes understanding through practice.
            </h2>
            <p className="text-sm leading-[1.75] sm:text-base" style={{ color: "var(--dr-muted)" }}>
              Rasakan langsung alur belajar di-rumah: uji pengetahuan awal lewat Pretest, pelajari
              intinya secara aktif, lalu ukur kemajuan lewat Posttest dan Rapor.
            </p>
          </div>

          <InteractiveLearningDemo />
        </section>
      </ScrollChapterReveal>

      {/* CHAPTER 04: THE CURRICULUM (EDITORIAL INDEX, NOT REPEATED CARD GRID) */}
      <ScrollChapterReveal
        className="border-t pt-16 sm:pt-24"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <section id="chapter-04" aria-labelledby="chapter-04-heading" className="space-y-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div className="space-y-2">
              <p className="dr-eyebrow">04 / The Curriculum</p>
              <h2 id="chapter-04-heading" className="font-editorial dr-chapter-display">
                Explore the science behind medicine.
              </h2>
            </div>
            <Link
              href="/materi"
              className="group inline-flex items-center gap-1.5 text-sm font-semibold"
              style={{ color: "var(--dr-forest)" }}
            >
              <span>Jelajahi seluruh {systems.length} modul</span>
              <span className="dr-arrow-glide">→</span>
            </Link>
          </div>

          <div
            className="divide-y overflow-hidden rounded-[24px] border"
            style={{ borderColor: "var(--dr-border)" }}
          >
            {curriculumPreview.map((sys, idx) => (
              <Link
                key={sys.slug}
                href={`/materi/${sys.slug}`}
                className="dr-curriculum-row group grid grid-cols-1 gap-3 px-5 py-5 sm:grid-cols-12 sm:items-center sm:px-7 sm:py-6"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <div className="flex items-baseline gap-4 sm:col-span-5">
                  <span
                    className="dr-tabular text-xs font-semibold tracking-widest"
                    style={{ color: "var(--dr-terracotta)" }}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <h3 className="font-editorial text-xl sm:text-2xl">{sys.name}</h3>
                </div>

                <p
                  className="line-clamp-1 text-xs sm:col-span-5 sm:text-sm"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {sys.lessons
                    .slice(0, 3)
                    .map((l) => l.title)
                    .join(" · ")}
                </p>

                <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:justify-end">
                  <span
                    className="dr-tabular text-xs font-medium"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    {sys.lessons.length} topik
                  </span>
                  <span className="text-sm font-semibold" style={{ color: "var(--dr-forest)" }}>
                    <span className="dr-arrow-glide">→</span>
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </ScrollChapterReveal>

      {/* CHAPTER 05: THE DESTINATION */}
      <ScrollChapterReveal>
        <section
          id="chapter-05"
          aria-labelledby="chapter-05-heading"
          className="dr-card dr-card-elevated grid grid-cols-1 gap-10 rounded-[28px] p-8 sm:p-12 lg:grid-cols-12 lg:items-center"
        >
          <div className="space-y-5 lg:col-span-8">
            <p className="dr-eyebrow">05 / The Destination</p>
            <h2 id="chapter-05-heading" className="font-editorial dr-chapter-display">
              Find your place in medicine.
            </h2>
            <p
              className="max-w-[50ch] text-sm leading-[1.8] sm:text-base"
              style={{ color: "var(--dr-muted)" }}
            >
              Belajar sedikit demi sedikit, pahami lebih dalam, dan bertumbuh bersama sejawat
              ditemani Seya—dari blok preklinik hingga persiapan stase klinis.
            </p>
            <div className="flex flex-wrap items-center gap-3.5 pt-2">
              <Link
                href="/materi"
                className="dr-btn-primary rounded-full px-7 py-3.5 text-sm font-semibold"
              >
                Mulai Belajar
              </Link>
              <Link
                href="/raport"
                className="dr-btn-secondary rounded-full px-6 py-3.5 text-sm font-medium"
              >
                Lihat Rapor
              </Link>
            </div>
          </div>

          <div
            className="flex flex-col items-center justify-center gap-4 rounded-2xl border p-7 text-center lg:col-span-4"
            style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
          >
            <BrotyPortrait
              emotion="explaining"
              size={92}
              className="border"
              style={{ borderColor: "var(--dr-border)" }}
            />
            <div className="space-y-1">
              <p className="text-sm font-semibold">Seya • Teman Belajar</p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Hadir di setiap pretest, catatan klinis, dan evaluasi belajarmu.
              </p>
            </div>
            <Link
              href="/toko"
              className="text-xs font-semibold hover:underline"
              style={{ color: "var(--dr-forest)" }}
            >
              Kustomisasi Seya <span className="dr-arrow-glide">→</span>
            </Link>
          </div>
        </section>
      </ScrollChapterReveal>
    </div>
  );
}
