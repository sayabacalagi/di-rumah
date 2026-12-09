import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import { getAllOrganSystems } from "@/lib/content/obsidian";

export default function HomePage() {
  const systems = getAllOrganSystems();
  const totalLessons = systems.reduce((sum, s) => sum + s.lessons.length, 0);

  return (
    <div className="space-y-20 sm:space-y-24">
      <section className="dr-reveal grid grid-cols-1 gap-10 pt-4 sm:pt-8 lg:grid-cols-12 lg:items-center lg:gap-12">
        <div className="space-y-6 lg:col-span-7">
          <p className="dr-eyebrow">Ruang belajar untuk sejawat</p>
          <h1 className="font-editorial dr-hero-title">
            Belajar bersama, bertumbuh sebagai sejawat.
          </h1>
          <p
            className="max-w-[46ch] text-[15.5px] leading-[1.7] sm:text-[17px]"
            style={{ color: "var(--dr-muted)" }}
          >
            Ringkasan visual, peta Preklinik &amp; OSCE, serta latihan Pretest/Posttest dalam satu
            ruang yang tenang.
          </p>

          <div className="flex flex-wrap items-center gap-3.5 pt-2">
            <Link
              href="/materi"
              className="dr-btn-primary rounded-full px-6 py-3 text-sm font-semibold"
            >
              Jelajahi Materi
            </Link>
            <Link
              href="/raport"
              className="dr-btn-secondary rounded-full px-5 py-3 text-sm font-medium"
            >
              Lihat Raport
            </Link>
          </div>
        </div>

        <div className="dr-reveal dr-reveal-delay-1 dr-card dr-card-elevated flex flex-col justify-between gap-6 rounded-[24px] p-6 sm:p-7 lg:col-span-5">
          <div className="flex items-start gap-4">
            <div
              className="rounded-2xl p-1.5"
              style={{
                backgroundColor: "var(--dr-surface-soft)",
                border: "1px solid var(--dr-divider)",
              }}
            >
              <BrotyPortrait
                emotion="explaining"
                size={68}
                className="rounded-xl"
              />
            </div>
            <div className="min-w-0 space-y-1 pt-0.5">
              <p className="dr-eyebrow">Seya • Pendamping Belajar</p>
              <p className="dr-tabular text-[15px] font-semibold tracking-tight">
                {systems.length} Modul · {totalLessons} Submateri Aktif
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Mulai dari blok sistem, peta Preklinik, atau stasiun OSCE.
              </p>
            </div>
          </div>

          <div
            className="grid grid-cols-1 gap-2.5 border-t pt-5 text-xs sm:grid-cols-2"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <Link
              href="/materi"
              className="group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 font-medium transition-colors hover:border-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              <span>Peta Preklinik &amp; OSCE</span>
              <span className="dr-arrow-glide" style={{ color: "var(--dr-forest)" }}>→</span>
            </Link>
            <Link
              href="/toko"
              className="group flex items-center justify-between gap-2 rounded-xl border px-3.5 py-3 font-medium transition-colors hover:border-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              <span>Kustomisasi Seya</span>
              <span className="dr-arrow-glide" style={{ color: "var(--dr-forest)" }}>→</span>
            </Link>
          </div>
        </div>
      </section>

      <section
        className="dr-reveal dr-reveal-delay-2 space-y-7 border-t pt-12 sm:pt-14"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1.5">
            <p className="dr-eyebrow">Katalog cepat</p>
            <h2 className="font-editorial dr-section-title">Sistem &amp; Modul Aktif</h2>
          </div>
          <Link
            href="/materi"
            className="group inline-flex items-center gap-1.5 text-xs font-semibold sm:text-sm"
            style={{ color: "var(--dr-forest)" }}
          >
            <span>Lihat semua peta</span>
            <span className="dr-arrow-glide">→</span>
          </Link>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 lg:gap-5">
          {systems.slice(0, 6).map((sys, idx) => (
            <Link
              key={sys.slug}
              href={`/materi/${sys.slug}`}
              className="dr-card dr-card-interactive group flex min-h-[156px] flex-col justify-between gap-5 rounded-[20px] p-6"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className="dr-tabular text-[11px] font-semibold tracking-widest"
                    style={{ color: "var(--dr-terracotta)" }}
                  >
                    {String(idx + 1).padStart(2, "0")}
                  </span>
                  <span
                    className="dr-tabular rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                    style={{
                      backgroundColor: "var(--dr-paper)",
                      color: "var(--dr-muted)",
                    }}
                  >
                    {sys.lessons.length} submateri
                  </span>
                </div>
                <h3 className="font-editorial text-[1.35rem] leading-snug tracking-tight">
                  {sys.name}
                </h3>
              </div>

              <div
                className="flex items-center justify-between border-t pt-3.5 text-xs font-semibold"
                style={{ borderColor: "var(--dr-divider)", color: "var(--dr-forest)" }}
              >
                <span>Buka modul</span>
                <span className="dr-arrow-glide">→</span>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
