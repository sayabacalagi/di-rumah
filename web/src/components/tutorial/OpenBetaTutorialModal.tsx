"use client";

import { useEffect, useMemo, useState } from "react";
import { usePathname } from "next/navigation";
import { BookOpen, CheckCircle2, ChevronLeft, ChevronRight, HelpCircle, MapPin, Sparkles, X } from "lucide-react";

interface TutorialStep {
  title: string;
  body: string;
  tip: string;
}

interface TutorialDeck {
  key: string;
  badge: string;
  steps: TutorialStep[];
}

function getTutorialForPath(pathname: string): TutorialDeck {
  if (pathname.startsWith("/communities")) {
    return {
      key: "beta-tut-dominion-v1",
      badge: "Panduan Peta Dominion",
      steps: [
        {
          title: "Peta Area Dominion FK Indonesia",
          body: "Seluruh Fakultas Kedokteran di Indonesia dikelompokkan ke dalam 12 Area Dominion berdasarkan wilayah geografis dan satwa endemik Nusantara.",
          tip: "Klik pin bernomor 1–12 di peta untuk melihat daftar FK di wilayah tersebut.",
        },
        {
          title: "Cari Kampusmu Secara Instan",
          body: "Gunakan kotak pencarian di bagian atas peta untuk mengetik nama universitas atau singkatan (misal: UI, UGM, UNPAD, UNAIR, UNHAS).",
          tip: "Dominion yang cocok akan langsung tersorot di peta dan nama kampusmu ditandai.",
        },
      ],
    };
  }

  const segments = pathname.split("/").filter(Boolean);
  if (segments[0] === "materi" && segments.length >= 3 && segments[1] !== "osce" && segments[1] !== "farmakologi") {
    return {
      key: "beta-tut-lesson-v1",
      badge: "Panduan Belajar & Kuis",
      steps: [
        {
          title: "Mulai dari Pretest Singkat",
          body: "Setiap materi di fase Open Beta sudah dilengkapi bank soal. Kerjakan pretest lebih dulu untuk mengukur pemahaman awalmu sebelum membaca ringkasan.",
          tip: "Tidak perlu takut salah di pretest—tujuannya memetakan bagian mana yang perlu difokuskan.",
        },
        {
          title: "Pelajari Ringkasan Klinis Terstruktur",
          body: "Setelah pretest, baca ringkasan konsep inti, tabel banding, dan poin klinis SKDI yang sudah dikurasi.",
          tip: "Gunakan mode terang/gelap di pojok kanan atas agar mata tetap nyaman saat belajar malam.",
        },
        {
          title: "Kunci Pemahaman di Posttest Akhir",
          body: "Selesaikan posttest di bagian akhir untuk melihat kunci jawaban dan pembahasan lengkap setiap nomor.",
          tip: "Di fase Open Beta, seluruh materi yang tampil adalah materi lengkap yang sudah memiliki soal.",
        },
      ],
    };
  }

  if (segments[0] === "materi" && segments.length === 2) {
    return {
      key: "beta-tut-system-v1",
      badge: "Panduan Modul Sistem",
      steps: [
        {
          title: "Daftar Submateri Siap Belajar",
          body: "Halaman ini menampilkan submateri yang sudah lengkap beserta jumlah soal latihannya. Materi yang masih draft disembunyikan sementara selama Open Beta.",
          tip: "Klik judul submateri mana saja untuk langsung masuk ke alur Pretest → Materi → Posttest.",
        },
        {
          title: "Navigasi Cepat Antar Bagian",
          body: "Kamu bisa menyaring atau mencari topik spesifik di dalam blok ini tanpa harus kembali ke katalog utama.",
          tip: "Klik tombol 'Panduan Beta' di pojok kanan bawah kapan saja jika butuh membuka ulang tutorial.",
        },
      ],
    };
  }

  return {
    key: "beta-tut-catalog-v1",
    badge: "Selamat Datang di Open Beta",
    steps: [
      {
        title: "Selamat Datang di Open Beta di-rumah!",
        body: "Terima kasih sudah ikut menguji di-rumah. Selama fase Open Beta, kami memfokuskan platform pada pengalaman belajar materi klinis yang bersih, cepat, dan bebas gangguan.",
        tip: "Hanya materi yang sudah lengkap & siap uji yang ditampilkan agar kamu tidak menemui halaman kosong selama Open Beta.",
      },
      {
        title: "Jelajahi 3 Pilar Kurikulum",
        body: "Gunakan tab pilar di atas katalog untuk berpindah antara Sistem Organ / Blok Klinis, OSCE & Keterampilan Klinis, serta Penelitian & EBM.",
        tip: "Semua modul yang tampil di Open Beta sudah memiliki materi lengkap dan bank soal aktif.",
      },
      {
        title: "Temukan Topik Lebih Cepat",
        body: "Ketik nama penyakit, sindrom, atau keterampilan klinis di kolom pencarian katalog untuk langsung melompat ke modul yang kamu cari.",
        tip: "Buka menu 'Komunitas' untuk berdiskusi di board sejawat dan melihat Peta Area Dominion FK di bagian bawah.",
      },
    ],
  };
}

export function OpenBetaTutorialModal() {
  const pathname = usePathname() || "/materi";
  const deck = useMemo(() => getTutorialForPath(pathname), [pathname]);
  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    setStepIdx(0);
    try {
      const seen = window.localStorage.getItem(deck.key);
      if (!seen) {
        const t = window.setTimeout(() => setOpen(true), 450);
        return () => window.clearTimeout(t);
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [deck.key]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") closeAndRemember();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  function closeAndRemember() {
    setOpen(false);
    try {
      window.localStorage.setItem(deck.key, "1");
    } catch {
      // Abaikan
    }
  }

  const current = deck.steps[stepIdx] ?? deck.steps[0];
  const isLast = stepIdx >= deck.steps.length - 1;

  return (
    <>
      {/* Tombol Mengambang untuk Membuka Ulang Tutorial */}
      <button
        type="button"
        onClick={() => {
          setStepIdx(0);
          setOpen(true);
        }}
        className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full border border-black/15 px-3.5 py-2 text-xs font-semibold shadow-lg transition hover:scale-[1.02]"
        style={{
          backgroundColor: "var(--dr-forest)",
          color: "#ffffff",
        }}
        aria-label="Buka panduan tutorial Open Beta"
      >
        <HelpCircle className="h-4 w-4" />
        <span>Panduan Beta</span>
      </button>

      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={deck.badge}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-[2px]"
          onClick={closeAndRemember}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-black/15 p-6 shadow-2xl"
            style={{
              backgroundColor: "var(--dr-surface, #faf8f3)",
              color: "var(--dr-ink, #1d2621)",
            }}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3">
              <span
                className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide"
                style={{ backgroundColor: "rgba(44,95,78,0.14)", color: "var(--dr-forest)" }}
              >
                {pathname.startsWith("/communities") ? (
                  <MapPin className="h-3.5 w-3.5" />
                ) : pathname.startsWith("/materi") ? (
                  <BookOpen className="h-3.5 w-3.5" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {deck.badge}
              </span>
              <button
                type="button"
                onClick={closeAndRemember}
                aria-label="Tutup tutorial"
                className="rounded-lg p-1 transition hover:bg-black/5"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-3">
              <h2 className="font-editorial text-2xl leading-snug">{current.title}</h2>
              <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                {current.body}
              </p>
              <div
                className="rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed"
                style={{
                  borderColor: "rgba(44,95,78,0.22)",
                  backgroundColor: "rgba(44,95,78,0.08)",
                }}
              >
                <strong>Tips:</strong> {current.tip}
              </div>
            </div>

            {/* Indikator Langkah & Tombol Navigasi */}
            <div className="mt-6 flex items-center justify-between gap-3 border-t border-black/10 pt-4">
              <div className="flex items-center gap-1.5" aria-label="Progres langkah">
                {deck.steps.map((s, idx) => (
                  <span
                    key={s.title}
                    className="h-2 rounded-full transition-all"
                    style={{
                      width: idx === stepIdx ? "20px" : "8px",
                      backgroundColor: idx === stepIdx ? "var(--dr-forest)" : "rgba(0,0,0,0.18)",
                    }}
                  />
                ))}
              </div>

              <div className="flex items-center gap-2">
                {stepIdx > 0 ? (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.max(0, i - 1))}
                    className="inline-flex items-center gap-1 rounded-xl border border-black/15 px-3 py-1.5 text-xs font-medium hover:bg-black/5"
                  >
                    <ChevronLeft className="h-3.5 w-3.5" />
                    Kembali
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={closeAndRemember}
                    className="rounded-xl px-3 py-1.5 text-xs font-medium hover:bg-black/5"
                    style={{ color: "var(--dr-muted)" }}
                  >
                    Lewati
                  </button>
                )}

                {isLast ? (
                  <button
                    type="button"
                    onClick={closeAndRemember}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-1.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    Mulai Belajar
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => setStepIdx((i) => Math.min(deck.steps.length - 1, i + 1))}
                    className="inline-flex items-center gap-1 rounded-xl px-4 py-1.5 text-xs font-semibold text-white"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                  >
                    Lanjut
                    <ChevronRight className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
