"use client";

import { useCallback, useEffect, useState } from "react";
import { ModalPortal } from "@/components/ui/ModalPortal";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowRight, BookOpen, CheckCircle2, Crown, HelpCircle, Lock,
  Maximize2, MessageSquare, Minimize2, RotateCcw, Sparkles, Trophy, X,
} from "lucide-react";

type TourStage =
  | "welcome" | "pick_system" | "pick_lesson" | "pretest"
  | "read_and_posttest" | "go_ranking" | "ranking_explain" | "feed_crown";

interface TourState {
  active: boolean;
  completed: boolean;
  dismissed: boolean;
  stage: TourStage;
  minimized: boolean;
  lastPostScore: number | null;
}

const STORAGE_KEY = "dr_guided_tour_v2";
const STAGES: TourStage[] = [
  "welcome", "pick_system", "pick_lesson", "pretest",
  "read_and_posttest", "go_ranking", "ranking_explain", "feed_crown",
];
const DEFAULT_STATE: TourState = {
  active: false, completed: false, dismissed: false,
  stage: "welcome", minimized: false, lastPostScore: null,
};

function readTour(): TourState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_STATE;
    const p = JSON.parse(raw) as Partial<TourState>;
    return {
      active: Boolean(p.active),
      completed: Boolean(p.completed),
      dismissed: Boolean(p.dismissed),
      stage: STAGES.includes(p.stage as TourStage) ? (p.stage as TourStage) : "welcome",
      minimized: Boolean(p.minimized),
      lastPostScore: typeof p.lastPostScore === "number" ? p.lastPostScore : null,
    };
  } catch {
    return DEFAULT_STATE;
  }
}

function saveTour(next: TourState) {
  try { window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
}

const isSystemPath = (p: string) => { const s = p.split("/").filter(Boolean); return s[0] === "materi" && s.length === 2; };
const isLessonPath = (p: string) => { const s = p.split("/").filter(Boolean); return s[0] === "materi" && s.length >= 3; };

export function OpenBetaTutorialModal() {
  const pathname = usePathname() || "/";
  const router = useRouter();
  const [tour, setTour] = useState<TourState>(DEFAULT_STATE);

  const updateTour = useCallback((fn: (prev: TourState) => TourState) => {
    setTour((prev) => { const next = fn(prev); saveTour(next); return next; });
  }, []);

  useEffect(() => {
    const saved = readTour();
    const delay = !saved.completed && !saved.dismissed && !saved.active ? 450 : 0;
    const t = window.setTimeout(() => {
      if (!saved.completed && !saved.dismissed && !saved.active) {
        const init: TourState = { ...DEFAULT_STATE, active: true, stage: "welcome" };
        setTour(init); saveTour(init);
      } else {
        setTour(saved);
      }
    }, delay);
    return () => window.clearTimeout(t);
  }, []);

  const stage: TourStage = (() => {
    if (!tour.active) return tour.stage;
    if (tour.stage === "pick_system" && isSystemPath(pathname)) return "pick_lesson";
    if ((tour.stage === "pick_system" || tour.stage === "pick_lesson") && isLessonPath(pathname)) return "pretest";
    if (tour.stage === "go_ranking" && pathname.startsWith("/ranking")) return "ranking_explain";
    if (tour.stage === "ranking_explain" && pathname.startsWith("/feed")) return "feed_crown";
    return tour.stage;
  })();

  useEffect(() => {
    if (!tour.active || stage === tour.stage) return;
    saveTour({ ...tour, stage, minimized: false });
  }, [stage, tour]);

  useEffect(() => {
    const onPre = () => updateTour((prev) =>
      prev.active && ["pretest", "pick_lesson", "pick_system"].includes(prev.stage)
        ? { ...prev, stage: "read_and_posttest", minimized: false }
        : prev
    );
    const onPost = (ev: Event) => {
      const sc = (ev as CustomEvent<{ score?: number }>).detail?.score;
      updateTour((prev) => prev.active
        ? { ...prev, stage: "go_ranking", minimized: false, lastPostScore: typeof sc === "number" ? sc : null }
        : prev
      );
    };
    window.addEventListener("dirumah:pretest-submitted", onPre);
    window.addEventListener("dirumah:posttest-submitted", onPost);
    return () => {
      window.removeEventListener("dirumah:pretest-submitted", onPre);
      window.removeEventListener("dirumah:posttest-submitted", onPost);
    };
  }, [updateTour]);

  const startFresh = () => {
    const next: TourState = { ...DEFAULT_STATE, active: true, stage: "welcome" };
    setTour(next); saveTour(next);
  };
  const dismiss = () => updateTour((p) => ({ ...p, active: false, dismissed: true, minimized: false }));
  const finish = () => updateTour((p) => ({ ...p, active: false, completed: true, dismissed: false, minimized: false }));

  const idx = STAGES.indexOf(stage);
  const pct = Math.round(((idx + 1) / STAGES.length) * 100);
  const isModal = tour.active && (stage === "welcome" || stage === "go_ranking" || stage === "feed_crown");

  return (
    <>
      {(!tour.active || tour.minimized) && (
        <button
          type="button"
          onClick={() => tour.active ? updateTour((p) => ({ ...p, stage, minimized: false })) : startFresh()}
          className="fixed right-4 bottom-4 z-40 inline-flex items-center gap-2 rounded-full border border-black/15 px-3.5 py-2 text-xs font-semibold text-white shadow-lg transition hover:scale-[1.02]"
          style={{ backgroundColor: "var(--dr-forest)" }}
        >
          {tour.active ? <><Maximize2 className="h-3.5 w-3.5" /><span>Lanjut Tur ({idx + 1}/{STAGES.length})</span></>
            : <><HelpCircle className="h-4 w-4" /><span>Panduan Tur</span></>}
        </button>
      )}

      {isModal && (
        <ModalPortal>
          <div role="dialog" aria-modal="true" className="fixed inset-0 z-[200] flex items-center justify-center touch-none overscroll-none bg-black/60 p-4 backdrop-blur-[2px]" style={{ backgroundColor: "rgba(15, 23, 42, 0.62)" }}>
          <div className="touch-auto max-h-[88dvh] overflow-y-auto w-full max-w-lg rounded-2xl border border-black/15 p-6 shadow-2xl" style={{ backgroundColor: "var(--dr-surface, #faf8f3)", color: "var(--dr-ink, #1d2621)" }}>
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-semibold uppercase" style={{ backgroundColor: "rgba(37,76,67,0.14)", color: "var(--dr-forest)" }}>
                {stage === "welcome" && <Sparkles className="h-3.5 w-3.5" />}
                {stage === "go_ranking" && <Trophy className="h-3.5 w-3.5" />}
                {stage === "feed_crown" && <Crown className="h-3.5 w-3.5" />}
                Langkah {idx + 1} dari {STAGES.length}
              </span>
              <button type="button" onClick={dismiss} aria-label="Tutup tur" className="rounded-lg p-1 hover:bg-black/5" style={{ color: "var(--dr-muted)" }}>
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 h-1.5 w-full overflow-hidden rounded-full bg-black/10">
              <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: "var(--dr-forest)" }} />
            </div>

            {stage === "welcome" && (
              <div className="mt-4 space-y-3">
                <h2 className="font-editorial text-2xl leading-snug">Rasakan Alur Belajar di-rumah Sekali Jalan</h2>
                <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  Yuk praktik langsung alur lengkapnya agar terasa bedanya:
                </p>
                <ol className="space-y-1.5 rounded-xl border border-black/10 bg-black/[0.03] p-3.5 text-xs leading-relaxed">
                  <li><strong>1. Kolom Materi → pilih 1 modul</strong> yang ingin diuji.</li>
                  <li><strong>2. Pretest → baca isi materi → submit Posttest</strong> sampai skor terkunci.</li>
                  <li><strong>3. Papan Peringkat</strong> untuk memahami perhitungan Indeks &amp; XP.</li>
                  <li><strong>4. Pindah ke Feed</strong> &amp; lihat keistimewaan <strong>Mahkota (Crown) Top 3</strong> di username.</li>
                </ol>
                <div className="flex items-center justify-between pt-2">
                  <button type="button" onClick={dismiss} className="rounded-xl px-3 py-2 text-xs font-medium hover:bg-black/5" style={{ color: "var(--dr-muted)" }}>Lewati dulu</button>
                  <button
                    type="button"
                    onClick={() => {
                      updateTour((p) => ({ ...p, stage: isLessonPath(pathname) ? "pretest" : isSystemPath(pathname) ? "pick_lesson" : "pick_system", minimized: false }));
                      if (!pathname.startsWith("/materi")) router.push("/materi");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                  >
                    <BookOpen className="h-3.5 w-3.5" />Mulai ke Kolom Materi<ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {stage === "go_ranking" && (
              <div className="mt-4 space-y-3">
                <h2 className="font-editorial text-2xl leading-snug">
                  Posttest Selesai! {tour.lastPostScore !== null ? `Skor kamu ${tour.lastPostScore}%` : ""}
                </h2>
                <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  Skor percobaan pertamamu langsung dicatat dan dikunci di server untuk menghitung posisi peringkat. Sekarang kita cek Papan Peringkat!
                </p>
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => { updateTour((p) => ({ ...p, stage: "ranking_explain", minimized: false })); router.push("/ranking"); }}
                    className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                  >
                    <Trophy className="h-3.5 w-3.5" />Lihat Tabel Ranking<ArrowRight className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            )}

            {stage === "feed_crown" && (
              <div className="mt-4 space-y-3">
                <h2 className="font-editorial text-2xl leading-snug">Feed Sejawat &amp; Mahkota di Username</h2>
                <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  Di <strong>Feed</strong>, penghuni <strong>Top 3 Papan Peringkat</strong> otomatis mendapat pil <code>@username</code> bermahkota:
                </p>
                <div className="flex flex-wrap gap-2 rounded-xl border border-black/10 bg-black/[0.03] p-3 text-xs font-semibold">
                  <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1" style={{ backgroundColor: "rgba(217,165,32,0.16)", borderColor: "rgba(217,165,32,0.55)", color: "#8a6200" }}><Crown className="h-3.5 w-3.5" />@rank1 · Emas</span>
                  <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1" style={{ backgroundColor: "rgba(148,163,184,0.18)", borderColor: "rgba(148,163,184,0.55)", color: "#475569" }}><Crown className="h-3.5 w-3.5" />@rank2 · Perak</span>
                  <span className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1" style={{ backgroundColor: "rgba(199,123,91,0.18)", borderColor: "rgba(199,123,91,0.55)", color: "#8c4628" }}><Crown className="h-3.5 w-3.5" />@rank3 · Perunggu</span>
                </div>
                <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  Mahkota tidak bisa dibeli—hanya diraih lewat konsistensi skor Posttest &amp; kenaikan belajarmu, dan tampil otomatis di <strong>Feed, Profil Publik, Papan Peringkat, dan Topbar</strong>.
                </p>
                <div className="flex items-center justify-between pt-2">
                  <button type="button" onClick={startFresh} className="inline-flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-medium hover:bg-black/5" style={{ color: "var(--dr-muted)" }}><RotateCcw className="h-3.5 w-3.5" />Ulangi Tur</button>
                  <button type="button" onClick={finish} className="inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white" style={{ backgroundColor: "var(--dr-forest)" }}>
                    <CheckCircle2 className="h-3.5 w-3.5" />Selesai &amp; Jelajahi Feed
                  </button>
                </div>
              </div>
            )}
          </div>
          </div>
        </ModalPortal>
      )}

      {tour.active && !isModal && !tour.minimized && (
        <aside className="fixed right-4 bottom-20 left-4 z-[60] ml-auto max-w-md rounded-2xl border border-black/15 p-4 shadow-2xl sm:bottom-4 sm:left-auto" style={{ backgroundColor: "var(--dr-surface, #faf8f3)", color: "var(--dr-ink, #1d2621)" }}>
          <div className="flex items-center justify-between gap-2">
            <span className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold" style={{ backgroundColor: "rgba(37,76,67,0.14)", color: "var(--dr-forest)" }}>
              Langkah {idx + 1}/{STAGES.length}
            </span>
            <div className="flex items-center gap-1">
              <button type="button" onClick={() => updateTour((p) => ({ ...p, stage, minimized: true }))} aria-label="Perkecil" className="rounded-lg p-1 hover:bg-black/5" style={{ color: "var(--dr-muted)" }}><Minimize2 className="h-3.5 w-3.5" /></button>
              <button type="button" onClick={dismiss} aria-label="Tutup" className="rounded-lg p-1 hover:bg-black/5" style={{ color: "var(--dr-muted)" }}><X className="h-3.5 w-3.5" /></button>
            </div>
          </div>
          <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-black/10">
            <div className="h-full rounded-full transition-all duration-300" style={{ width: `${pct}%`, backgroundColor: "var(--dr-forest)" }} />
          </div>

          {stage === "pick_system" && (
            <div className="mt-3 space-y-2">
              <h3 className="font-editorial text-lg">Pilih Satu Blok di Kolom Materi</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>Klik salah satu sistem organ, OSCE, atau EBM. Tur otomatis lanjut saat blok terbuka.</p>
              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: "var(--dr-terracotta)" }}><Lock className="h-3 w-3" />Menunggu klik 1 blok…</span>
                {!pathname.startsWith("/materi") && <button type="button" onClick={() => router.push("/materi")} className="rounded-lg px-3 py-1 text-xs font-semibold text-white" style={{ backgroundColor: "var(--dr-forest)" }}>Buka /materi</button>}
              </div>
            </div>
          )}

          {stage === "pick_lesson" && (
            <div className="mt-3 space-y-2">
              <h3 className="font-editorial text-lg">Pilih Satu Submateri</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>Klik satu judul submateri untuk mencoba alur <strong>Pretest → Isi Materi → Posttest</strong>.</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: "var(--dr-terracotta)" }}><Lock className="h-3 w-3" />Menunggu klik 1 submateri…</span>
            </div>
          )}

          {stage === "pretest" && (
            <div className="mt-3 space-y-2">
              <h3 className="font-editorial text-lg">Kerjakan Pretest untuk Membuka Isi</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>Klik <strong>Mulai Pretest</strong> &amp; kirim jawaban. Selisih kenaikan dari Pretest ke Posttest ikut menambah poin ranking.</p>
              <div className="flex items-center justify-between pt-1">
                <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: "var(--dr-terracotta)" }}><Lock className="h-3 w-3" />Terkunci sampai Pretest dikirim</span>
                <button type="button" onClick={() => updateTour((p) => ({ ...p, stage: "read_and_posttest" }))} className="text-[11px] underline" style={{ color: "var(--dr-muted)" }}>Sudah Pretest?</button>
              </div>
            </div>
          )}

          {stage === "read_and_posttest" && (
            <div className="mt-3 space-y-2">
              <h3 className="font-editorial text-lg">Baca Isi Materi, Lalu Submit Posttest</h3>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>Pelajari ringkasan &amp; <strong>Kata Seya</strong>, lalu kerjakan <strong>Posttest</strong> sampai selesai (bisa perkecil kartu ini saat fokus menjawab).</p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium" style={{ color: "var(--dr-terracotta)" }}><Lock className="h-3 w-3" />Menunggu submit Posttest…</span>
            </div>
          )}

          {stage === "ranking_explain" && (
            <div className="mt-3 space-y-2.5">
              <h3 className="font-editorial text-lg">Cara Perhitungan Papan Peringkat</h3>
              <ul className="space-y-1 text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                <li><strong style={{ color: "var(--dr-ink)" }}>Indeks Capaian:</strong> Total skor <strong>Posttest percobaan pertama</strong> + <strong>bonus kenaikan dari Pretest</strong>.</li>
                <li><strong style={{ color: "var(--dr-ink)" }}>Dikunci di Server:</strong> Percobaan pertama terkunci agar adil; mengulang soal tetap bisa tanpa mengubah ranking.</li>
                <li><strong style={{ color: "var(--dr-ink)" }}>XP Belajar:</strong> +10 Pretest, +30 Posttest, +20 bonus skor ≥ 80% (lihat di Rapor &amp; Toko).</li>
              </ul>
              <div className="flex justify-end pt-1">
                <button
                  type="button"
                  onClick={() => {
                    if (!pathname.startsWith("/ranking")) { router.push("/ranking"); return; }
                    updateTour((p) => ({ ...p, stage: "feed_crown", minimized: false }));
                    router.push("/feed");
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-white"
                  style={{ backgroundColor: "var(--dr-forest)" }}
                >
                  <MessageSquare className="h-3.5 w-3.5" />
                  {pathname.startsWith("/ranking") ? "Pindah ke Feed & Lihat Crown" : "Buka Halaman Ranking"}
                  <ArrowRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </aside>
      )}
    </>
  );
}
