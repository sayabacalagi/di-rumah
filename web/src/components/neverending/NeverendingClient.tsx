"use client";

import { AnimatedNumber } from "@/components/ui/AnimatedNumber";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  CheckCircle2,
  Compass,
  Flag,
  Layers,
  RefreshCw,
  RotateCcw,
  Sparkles,
  XCircle,
} from "lucide-react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";
import type {
  MasteryState,
  NeverendingMode,
  PublicNeverendingQuestion,
} from "@/lib/neverending/engine";

interface SummaryStats {
  totalAttempted: number;
  accuracy: number;
  mistakesCount: number;
  dueCount: number;
  masteredCount: number;
  bookmarkedCount: number;
  lastDisciplineCode: string | null;
  lastAnsweredAt: string | null;
}

interface DisciplineOption {
  code: string;
  label: string;
  packCount: number;
}

interface AnswerFeedback {
  isCorrect: boolean;
  selectedOption: string;
  correctAnswer: string;
  explanation: string;
  masteryState: MasteryState;
  nextReviewAt: string;
  pointsEarned: number;
}

type SessionTarget = 5 | 10 | 20 | 0; // 0 = Mode Bebas (Endless)

const MASTERY_LABEL: Record<MasteryState, string> = {
  new: "Baru",
  learning: "Sedang Dipelajari",
  review: "Tahap Ulas",
  mastered: "Terkendali",
};

const MODE_LABEL: Record<NeverendingMode, string> = {
  mixed: "Latihan Campuran",
  discipline: "Latihan Disiplin",
  mistakes: "Ulas Salah",
  due: "Jadwal Ulas",
  bookmarked: "Soal Tersimpan",
};

export function NeverendingClient() {
  const [loadingSummary, setLoadingSummary] = useState(true);
  const [stats, setStats] = useState<SummaryStats | null>(null);
  const [disciplines, setDisciplines] = useState<DisciplineOption[]>([]);
  const [summaryError, setSummaryError] = useState("");

  // Pilihan sesi
  const [sessionTarget, setSessionTarget] = useState<number>(10);
  const [showDisciplines, setShowDisciplines] = useState(false);

  // State Question Player
  const [inSession, setInSession] = useState(false);
  const [activeMode, setActiveMode] = useState<NeverendingMode>("mixed");
  const [activeDiscipline, setActiveDiscipline] = useState<string | undefined>(undefined);
  const [queue, setQueue] = useState<PublicNeverendingQuestion[]>([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [seenKeys, setSeenKeys] = useState<string[]>([]);
  const [loadingQueue, setLoadingQueue] = useState(false);
  const [queueError, setQueueError] = useState("");

  const [selectedOption, setSelectedOption] = useState<string>("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<AnswerFeedback | null>(null);

  // Statistik sesi berjalan
  const [sessionAnswered, setSessionAnswered] = useState(0);
  const [sessionCorrect, setSessionCorrect] = useState(0);
  const [sessionComplete, setSessionComplete] = useState(false);

  // Bookmark & Report
  const [bookmarkBusy, setBookmarkBusy] = useState(false);
  const prefetchedBatchRef = useRef<{ key: string; items: PublicNeverendingQuestion[] }>({
    key: "",
    items: [],
  });
  const prefetchingRef = useRef(false);
  const swipeStartRef = useRef<{ x: number; y: number } | null>(null);
  const nextQuestionRef = useRef<() => void>(() => {});
  const submitAnswerRef = useRef<() => void>(() => {});

  useEffect(() => {
    if (!inSession || sessionComplete || !feedback) return;
    const onTouchStart = (e: TouchEvent) => {
      if (e.touches.length !== 1) return;
      const target = e.target as HTMLElement | null;
      if (target?.closest("table, .dr-table-wrap, input, textarea, select")) return;
      swipeStartRef.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    };
    const onTouchEnd = (e: TouchEvent) => {
      const start = swipeStartRef.current;
      swipeStartRef.current = null;
      if (!start || e.changedTouches.length !== 1) return;
      const dx = e.changedTouches[0].clientX - start.x;
      const dy = e.changedTouches[0].clientY - start.y;
      if (dx < -65 && Math.abs(dy) < 48) {
        nextQuestionRef.current();
      }
    };
    window.addEventListener("touchstart", onTouchStart, { passive: true });
    window.addEventListener("touchend", onTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("touchstart", onTouchStart);
      window.removeEventListener("touchend", onTouchEnd);
    };
  }, [feedback, inSession, sessionComplete]);

  const prefetchNextBatchSilently = useCallback(
    async (
      mode: NeverendingMode,
      discipline: string | undefined,
      exclude: string[]
    ) => {
      const cacheKey = `${mode}:${discipline ?? ""}`;
      if (prefetchingRef.current) return;
      if (
        prefetchedBatchRef.current.key === cacheKey &&
        prefetchedBatchRef.current.items.length > 0
      ) {
        return;
      }
      prefetchingRef.current = true;
      try {
        const res = await fetch("/api/neverending/queue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            disciplineCode: discipline,
            limit: 10,
            excludeKeys: exclude.slice(-200),
          }),
        });
        const data = await res.json();
        if (res.ok && data.ok && Array.isArray(data.questions) && data.questions.length > 0) {
          prefetchedBatchRef.current = { key: cacheKey, items: data.questions };
        }
      } catch {
        // Prefetch bersifat opsional; fallback ke fetchBatch normal bila gagal
      } finally {
        prefetchingRef.current = false;
      }
    },
    []
  );

  useEffect(() => {
    if (!inSession || sessionComplete || queue.length === 0) return;
    const remainingInQueue = queue.length - 1 - currentIdx;
    const needsMoreForSession =
      sessionTarget === 0 || sessionAnswered + remainingInQueue < sessionTarget;
    if (remainingInQueue <= 2 && needsMoreForSession) {
      void prefetchNextBatchSilently(activeMode, activeDiscipline, seenKeys);
    }
  }, [
    activeDiscipline,
    activeMode,
    currentIdx,
    inSession,
    prefetchNextBatchSilently,
    queue.length,
    seenKeys,
    sessionAnswered,
    sessionComplete,
    sessionTarget,
  ]);
  const [reportOpen, setReportOpen] = useState(false);

  useEffect(() => {
    if (!inSession || sessionComplete || reportOpen) return;
    const currentQ = queue[currentIdx];
    if (!currentQ) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key;
      const lower = key.toLowerCase();
      const optionLetters = Object.keys(currentQ.options);

      if (!feedback) {
        const digitMap: Record<string, string> = {
          "1": "A",
          "2": "B",
          "3": "C",
          "4": "D",
          "5": "E",
        };
        const mapped = digitMap[key] ?? (lower.length === 1 ? lower.toUpperCase() : "");
        if (mapped && optionLetters.includes(mapped)) {
          e.preventDefault();
          setSelectedOption(mapped);
          return;
        }
        if ((key === "Enter" || key === " ") && selectedOption && !submitting) {
          e.preventDefault();
          submitAnswerRef.current();
        }
      } else if (key === "Enter" || key === " " || key === "ArrowRight") {
        e.preventDefault();
        nextQuestionRef.current();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [currentIdx, feedback, inSession, queue, reportOpen, selectedOption, sessionComplete, submitting]);
  const [reportReason, setReportReason] = useState("");
  const [reportStatus, setReportStatus] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [shareCopied, setShareCopied] = useState(false);

  async function handleShareSession() {
    const url = "https://di-rumah.com/neverending";
    const pct = sessionAnswered > 0 ? Math.round((sessionCorrect / sessionAnswered) * 100) : 0;
    const text =
      sessionAnswered > 0
        ? `Baru saja menuntaskan sesi Neverending di di-rumah: ${sessionCorrect}/${sessionAnswered} soal tepat (${pct}%).`
        : "Baru saja menuntaskan antrean latihan Neverending di di-rumah!";
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title: "Ringkasan Sesi Neverending · di-rumah", text, url });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2200);
      }
    } catch {
      // Pengguna membatalkan dialog share
    }
  }

  const loadSummary = useCallback(async () => {
    setLoadingSummary(true);
    setSummaryError("");
    try {
      const res = await fetch("/api/neverending/summary", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setSummaryError(data.error || "Gagal memuat ringkasan NEVERENDING.");
      } else {
        setStats(data.stats);
        setDisciplines(data.disciplines ?? []);
      }
    } catch {
      setSummaryError("Koneksi terganggu saat memuat ringkasan.");
    } finally {
      setLoadingSummary(false);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch("/api/neverending/summary", { cache: "no-store" });
        const data = await res.json();
        if (cancelled) return;
        if (!res.ok || !data.ok) {
          setSummaryError(data.error || "Gagal memuat ringkasan NEVERENDING.");
        } else {
          setStats(data.stats);
          setDisciplines(data.disciplines ?? []);
        }
      } catch {
        if (!cancelled) {
          setSummaryError("Koneksi terganggu saat memuat ringkasan.");
        }
      } finally {
        if (!cancelled) {
          setLoadingSummary(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchBatch = useCallback(
    async (
      mode: NeverendingMode,
      disciplineCode: string | undefined,
      excludeKeys: string[],
      limit: number
    ): Promise<PublicNeverendingQuestion[]> => {
      setLoadingQueue(true);
      setQueueError("");
      try {
        const res = await fetch("/api/neverending/queue", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode,
            disciplineCode,
            limit,
            excludeKeys,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          setQueueError(data.error || "Gagal memuat antrean soal.");
          return [];
        }
        return (data.questions ?? []) as PublicNeverendingQuestion[];
      } catch {
        setQueueError("Terjadi gangguan jaringan saat mengambil soal.");
        return [];
      } finally {
        setLoadingQueue(false);
      }
    },
    []
  );

  async function startSession(mode: NeverendingMode, disciplineCode?: string) {
    const batchSize = sessionTarget === 0 ? 10 : sessionTarget;
    setActiveMode(mode);
    setActiveDiscipline(disciplineCode);
    setInSession(true);
    setSessionComplete(false);
    setSessionAnswered(0);
    setSessionCorrect(0);
    setSelectedOption("");
    setFeedback(null);
    setReportOpen(false);
    setReportReason("");
    setReportStatus("idle");
    setCurrentIdx(0);
    setQueue([]);
    setSeenKeys([]);

    const batch = await fetchBatch(mode, disciplineCode, [], batchSize);
    setQueue(batch);
    setSeenKeys(batch.map((q) => q.questionKey));
  }

  submitAnswerRef.current = () => {
    void handleSubmitAnswer();
  };

  async function handleSubmitAnswer() {
    const current = queue[currentIdx];
    if (!current || !selectedOption || submitting || feedback) return;

    setSubmitting(true);
    setQueueError("");
    try {
      const res = await fetch("/api/neverending/answer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionKey: current.questionKey,
          selectedOption,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setQueueError(data.error || "Gagal menilai jawaban.");
      } else {
        setFeedback({
          isCorrect: Boolean(data.isCorrect),
          selectedOption: data.selectedOption,
          correctAnswer: data.correctAnswer,
          explanation: data.explanation || "",
          masteryState: data.masteryState || "learning",
          nextReviewAt: data.nextReviewAt || "",
          pointsEarned: Number(data.pointsEarned ?? 0),
        });
        setSessionAnswered((n) => n + 1);
        if (data.isCorrect) setSessionCorrect((n) => n + 1);
      }
    } catch {
      setQueueError("Terjadi gangguan jaringan saat mengirim jawaban.");
    } finally {
      setSubmitting(false);
    }
  }

  nextQuestionRef.current = () => {
    void handleNextQuestion();
  };

  async function handleNextQuestion() {
    const nextAnswered = sessionAnswered;
    if (sessionTarget > 0 && nextAnswered >= sessionTarget) {
      setSessionComplete(true);
      void loadSummary();
      return;
    }

    setSelectedOption("");
    setFeedback(null);
    setReportOpen(false);
    setReportReason("");
    setReportStatus("idle");

    if (currentIdx + 1 < queue.length) {
      setCurrentIdx((i) => i + 1);
      return;
    }

    // Gunakan batch hasil prefetch jika sudah siap, kalau belum baru fetch langsung
    const cacheKey = `${activeMode}:${activeDiscipline ?? ""}`;
    let batch: PublicNeverendingQuestion[] = [];
    if (
      prefetchedBatchRef.current.key === cacheKey &&
      prefetchedBatchRef.current.items.length > 0
    ) {
      batch = prefetchedBatchRef.current.items;
      prefetchedBatchRef.current = { key: "", items: [] };
    } else {
      batch = await fetchBatch(activeMode, activeDiscipline, seenKeys, 10);
    }

    if (batch.length === 0) {
      setSessionComplete(true);
      void loadSummary();
    } else {
      setQueue(batch);
      setCurrentIdx(0);
      setSeenKeys((prev) => [...prev, ...batch.map((q) => q.questionKey)]);
    }
  }

  async function handleContinueMore(extraCount: number) {
    setSessionComplete(false);
    setSessionTarget((prev) => (prev === 0 ? 0 : prev + extraCount));
    setSelectedOption("");
    setFeedback(null);

    if (currentIdx + 1 < queue.length) {
      setCurrentIdx((i) => i + 1);
      return;
    }
    const batch = await fetchBatch(activeMode, activeDiscipline, seenKeys, extraCount);
    setQueue(batch);
    setCurrentIdx(0);
    setSeenKeys((prev) => [...prev, ...batch.map((q) => q.questionKey)]);
  }

  async function handleToggleBookmark() {
    const current = queue[currentIdx];
    if (!current || bookmarkBusy) return;
    const prevVal = Boolean(current.bookmarked);
    const nextVal = !prevVal;
    const targetKey = current.questionKey;

    // Optimistic UI: langsung ubah status bookmark tanpa menunggu jaringan
    if (typeof navigator !== "undefined" && "vibrate" in navigator) {
      navigator.vibrate(10);
    }
    setQueue((prev) =>
      prev.map((q) => (q.questionKey === targetKey ? { ...q, bookmarked: nextVal } : q))
    );
    setBookmarkBusy(true);
    try {
      const res = await fetch("/api/neverending/bookmark", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ questionKey: targetKey, bookmarked: nextVal }),
      });
      if (!res.ok) {
        setQueue((prev) =>
          prev.map((q) => (q.questionKey === targetKey ? { ...q, bookmarked: prevVal } : q))
        );
      }
    } catch {
      setQueue((prev) =>
        prev.map((q) => (q.questionKey === targetKey ? { ...q, bookmarked: prevVal } : q))
      );
    } finally {
      setBookmarkBusy(false);
    }
  }

  async function handleSendReport() {
    const current = queue[currentIdx];
    if (!current || reportReason.trim().length < 3) return;
    setReportStatus("sending");
    try {
      const res = await fetch("/api/neverending/report", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionKey: current.questionKey,
          reason: reportReason.trim(),
        }),
      });
      if (res.ok) {
        setReportStatus("sent");
        setReportReason("");
      } else {
        setReportStatus("error");
      }
    } catch {
      setReportStatus("error");
    }
  }

  function exitSession() {
    setInSession(false);
    setSessionComplete(false);
    setFeedback(null);
    setSelectedOption("");
    void loadSummary();
  }

  // ==========================================
  // VIEW: QUESTION PLAYER
  // ==========================================
  if (inSession) {
    const current = queue[currentIdx];

    return (
      <div className="mx-auto max-w-2xl space-y-6" data-tutorial="neverending-entry">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={exitSession}
            className="inline-flex items-center gap-1.5 text-xs font-medium hover:underline sm:text-sm"
            style={{ color: "var(--dr-muted)" }}
          >
            <ArrowLeft className="h-4 w-4" />
            Beranda NEVERENDING
          </button>

          <div className="flex items-center gap-2 text-xs font-semibold">
            <span
              className="rounded-full border px-3 py-1"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-forest)",
              }}
            >
              {activeMode === "discipline" && activeDiscipline
                ? activeDiscipline
                : MODE_LABEL[activeMode]}
            </span>
            <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
              {sessionTarget > 0
                ? `${Math.min(sessionAnswered + (feedback ? 0 : 1), sessionTarget)} / ${sessionTarget}`
                : `Soal #${sessionAnswered + (feedback ? 0 : 1)}`}
            </span>
          </div>
        </div>

        {loadingQueue ? (
          <div
            className="rounded-2xl border p-10 text-center text-sm"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
              color: "var(--dr-muted)",
            }}
          >
            Lagi nyiapin soal berikutnya…
          </div>
        ) : sessionComplete ? (
          <div
            className="space-y-6 rounded-2xl border p-6 text-center sm:p-8"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex justify-center">
              <BrotyPortrait
                emotion="celebrate"
                size={68}
                className="border"
                style={{ borderColor: "var(--dr-border)" }}
              />
            </div>
            <div className="space-y-1.5">
              <p
                className="text-xs font-semibold uppercase tracking-wider"
                style={{ color: "var(--dr-forest)" }}
              >
                Sesi Selesai
              </p>
              <h2 className="font-editorial text-2xl sm:text-3xl" style={{ color: "var(--dr-ink)" }}>
                {sessionAnswered > 0
                  ? <><AnimatedNumber value={sessionCorrect} /> dari {sessionAnswered} soal terjawab tepat</>
                  : "Antrean untuk mode ini sudah habis"}
              </h2>
              <p className="mx-auto max-w-md text-sm" style={{ color: "var(--dr-muted)" }}>
                Semua jawaban barusan sudah masuk jadwal ulangmu.
                seya~ mau lanjut lagi atau istirahat dulu?
              </p>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => void handleContinueMore(5)}
                className="dr-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Lanjut 5 soal lagi
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void startSession("mixed")}
                className="dr-btn-secondary rounded-full px-5 py-2.5 text-sm font-medium"
              >
                Latihan campuran
              </button>
              <button
                type="button"
                onClick={() => void handleShareSession()}
                className="dr-btn-secondary rounded-full px-5 py-2.5 text-sm font-medium"
              >
                {shareCopied ? "Teks Tersalin ✓" : "Bagikan Hasil"}
              </button>
              <button
                type="button"
                onClick={exitSession}
                className="rounded-full border px-5 py-2.5 text-sm font-medium"
                style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
              >
                Selesai dulu
              </button>
            </div>
            <p
              className="pt-1 text-[11px] tracking-wide opacity-60"
              style={{ color: "var(--dr-muted)" }}
            >
              di-rumah.com · Neverending Practice
            </p>
          </div>
        ) : !current ? (
          <div
            className="space-y-4 rounded-2xl border p-8 text-center"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex justify-center">
              <BrotyPortrait
                emotion="happy"
                size={60}
                className="border"
                style={{ borderColor: "var(--dr-border)" }}
              />
            </div>
            <h2 className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
              Belum ada soal di antrean ini
            </h2>
            <p className="mx-auto max-w-md text-sm" style={{ color: "var(--dr-muted)" }}>
              {queueError ||
                "Antrean untuk kategori ini masih kosong atau semua soal sudah selesai diulas. Coba Latihan Campuran untuk soal baru."}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => void startSession("mixed")}
                className="dr-btn-primary rounded-full px-5 py-2.5 text-sm font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Mulai Latihan Campuran
              </button>
              <button
                type="button"
                onClick={exitSession}
                className="dr-btn-secondary rounded-full px-5 py-2.5 text-sm font-medium"
              >
                Kembali
              </button>
            </div>
          </div>
        ) : (
          <article
            className="space-y-6 rounded-2xl border p-5 sm:p-7"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-paper)",
            }}
          >
            {/* Meta bar */}
            <div
              className="flex flex-wrap items-center justify-between gap-2 border-b pb-4"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="space-y-0.5">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-semibold uppercase tracking-wider">
                  <span style={{ color: "var(--dr-forest)" }}>
                    {current.disciplineCode} · {current.disciplineLabel}
                  </span>
                  {current.masteryState && (
                    <span
                      className="rounded-full px-2 py-0.5 text-[10px] normal-case"
                      style={{
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-muted)",
                      }}
                    >
                      {MASTERY_LABEL[current.masteryState]}
                    </span>
                  )}
                </div>
                <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  {current.topicTitle}
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  disabled={bookmarkBusy}
                  onClick={() => void handleToggleBookmark()}
                  title={current.bookmarked ? "Hapus dari tersimpan" : "Simpan soal"}
                  className={`dr-tactile inline-flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${current.bookmarked ? "dr-anim-pop" : ""}`}
                  style={{
                    borderColor: current.bookmarked ? "var(--dr-forest)" : "var(--dr-border)",
                    backgroundColor: current.bookmarked
                      ? "var(--dr-surface-soft)"
                      : "var(--dr-surface)",
                    color: current.bookmarked ? "var(--dr-forest)" : "var(--dr-muted)",
                  }}
                >
                  <Bookmark className="h-3.5 w-3.5" />
                  {current.bookmarked ? "Tersimpan" : "Simpan"}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setReportOpen((v) => !v);
                    setReportStatus("idle");
                  }}
                  title="Laporkan kendala soal"
                  className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1.5 text-xs font-medium transition-colors"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                    color: "var(--dr-muted)",
                  }}
                >
                  <Flag className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Report box */}
            {reportOpen && (
              <div
                className="space-y-2.5 rounded-xl border p-3.5 text-xs"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                  Laporkan kendala pada soal ini
                </p>
                {reportStatus === "sent" ? (
                  <p style={{ color: "var(--dr-forest)" }}>
                    Terima kasih, laporanmu sudah dicatat untuk ditinjau tim reviewer.
                  </p>
                ) : (
                  <>
                    <textarea
                      rows={2}
                      maxLength={500}
                      value={reportReason}
                      onChange={(e) => setReportReason(e.target.value)}
                      placeholder="Contoh: kunci jawaban tampak kurang sesuai, kalimat ambigu, atau referensi perlu diperbarui…"
                      className="w-full rounded-lg border px-3 py-2 text-xs"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-paper)",
                        color: "var(--dr-ink)",
                      }}
                    />
                    <div className="flex items-center justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setReportOpen(false)}
                        className="px-3 py-1 text-xs"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        disabled={reportStatus === "sending" || reportReason.trim().length < 3}
                        onClick={() => void handleSendReport()}
                        className="rounded-full px-3.5 py-1 text-xs font-semibold disabled:opacity-50"
                        style={{
                          backgroundColor: "var(--dr-forest)",
                          color: "var(--dr-on-primary)",
                        }}
                      >
                        {reportStatus === "sending" ? "Mengirim…" : "Kirim laporan"}
                      </button>
                    </div>
                  </>
                )}
              </div>
            )}

            {/* Question stem */}
            <div
              className="prose-sm max-w-none text-base leading-relaxed sm:text-[17px]"
              style={{ color: "var(--dr-ink)" }}
              dangerouslySetInnerHTML={{ __html: current.questionHtml }}
            />

            {/* Options */}
            <div className="space-y-2.5">
              {Object.entries(current.options).map(([letter, optHtml]) => {
                const isSelected = selectedOption === letter;
                const isCorrectOpt = feedback?.correctAnswer === letter;
                const isWrongSelected = Boolean(
                  feedback && !feedback.isCorrect && feedback.selectedOption === letter
                );

                let borderColor = isSelected ? "var(--dr-forest)" : "var(--dr-border)";
                let bgColor = isSelected ? "var(--dr-surface-soft)" : "var(--dr-surface)";

                if (feedback) {
                  if (isCorrectOpt) {
                    borderColor = "var(--dr-forest)";
                    bgColor = "rgba(37, 76, 67, 0.12)";
                  } else if (isWrongSelected) {
                    borderColor = "var(--dr-terracotta)";
                    bgColor = "rgba(199, 123, 91, 0.12)";
                  } else {
                    borderColor = "var(--dr-border)";
                    bgColor = "var(--dr-paper)";
                  }
                }

                return (
                  <button
                    key={letter}
                    type="button"
                    disabled={Boolean(feedback)}
                    onClick={() => setSelectedOption(letter)}
                    className={`dr-tactile flex min-h-[52px] w-full items-start gap-3 rounded-xl border px-4 py-3 text-left text-sm transition-all sm:text-[15px] ${isWrongSelected ? "dr-anim-wrong" : feedback && isCorrectOpt ? "dr-anim-correct" : ""}`}
                    style={{ borderColor, backgroundColor: bgColor, color: "var(--dr-ink)" }}
                  >
                    <span
                      className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border text-xs font-bold"
                      style={{
                        borderColor,
                        color: isCorrectOpt
                          ? "var(--dr-forest)"
                          : isWrongSelected
                            ? "var(--dr-terracotta)"
                            : "var(--dr-ink)",
                      }}
                    >
                      {letter}
                    </span>
                    <span
                      className="flex-1 leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: optHtml }}
                    />
                    {feedback && isCorrectOpt && (
                      <CheckCircle2
                        className="mt-0.5 h-5 w-5 shrink-0"
                        style={{ color: "var(--dr-forest)" }}
                      />
                    )}
                    {feedback && isWrongSelected && (
                      <XCircle
                        className="mt-0.5 h-5 w-5 shrink-0"
                        style={{ color: "var(--dr-terracotta)" }}
                      />
                    )}
                  </button>
                );
              })}
            </div>

            {queueError && (
              <p className="text-xs font-medium text-red-700 dark:text-red-300">{queueError}</p>
            )}

            {/* Feedback & Explanation */}
            {feedback && (
              <div
                className="dr-anim-feedback space-y-3 rounded-xl border p-4 sm:p-5"
                style={{
                  borderColor: feedback.isCorrect
                    ? "rgba(37, 76, 67, 0.35)"
                    : "rgba(199, 123, 91, 0.4)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span
                    className="text-sm font-semibold"
                    style={{
                      color: feedback.isCorrect ? "var(--dr-forest)" : "var(--dr-terracotta)",
                    }}
                  >
                    {feedback.isCorrect
                      ? "Tepat sekali!"
                      : `Belum tepat · Kunci jawaban: ${feedback.correctAnswer}`}
                  </span>
                  <div className="flex items-center gap-2 text-xs">
                    <span
                      className="rounded-full px-2.5 py-0.5 font-medium"
                      style={{
                        backgroundColor: "var(--dr-paper)",
                        color: "var(--dr-muted)",
                      }}
                    >
                      Status: {MASTERY_LABEL[feedback.masteryState]}
                    </span>
                    {feedback.pointsEarned > 0 && (
                      <span
                        className="dr-tabular rounded-full px-2.5 py-0.5 font-semibold"
                        style={{
                          backgroundColor: "var(--dr-surface-soft)",
                          color: "var(--dr-forest)",
                        }}
                      >
                        +{feedback.pointsEarned} XP
                      </span>
                    )}
                  </div>
                </div>

                {feedback.explanation ? (
                  <div
                    className="border-t pt-3 text-sm leading-relaxed"
                    style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
                    dangerouslySetInnerHTML={{ __html: feedback.explanation }}
                  />
                ) : (
                  <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                    Catat poin pentingnya—soal ini akan muncul lagi pada jadwal ulas berikutnya.
                  </p>
                )}
              </div>
            )}

            {/* Primary CTA */}
            <div className="dr-quiz-sticky-bar flex flex-wrap items-center justify-between gap-3 border-t pt-3 md:border-t-0 md:pt-2" style={{ borderColor: "var(--dr-divider)" }}>
              <button
                type="button"
                onClick={exitSession}
                className="text-xs font-medium hover:underline"
                style={{ color: "var(--dr-muted)" }}
              >
                Berhenti sejenak
              </button>

              {!feedback ? (
                <button
                  type="button"
                  disabled={!selectedOption || submitting}
                  onClick={() => void handleSubmitAnswer()}
                  className="dr-btn-primary rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-45"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  {submitting ? "Memeriksa…" : "Periksa Jawaban"}
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleNextQuestion()}
                  className="dr-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  {sessionTarget > 0 && sessionAnswered >= sessionTarget
                    ? "Lihat Ringkasan Sesi"
                    : "Soal Berikutnya"}
                  <ArrowRight className="h-4 w-4" />
                </button>
              )}
            </div>
          </article>
        )}
      </div>
    );
  }

  // ==========================================
  // VIEW: LANDING NEVERENDING
  // ==========================================
  const hasHistory = Boolean(stats && stats.totalAttempted > 0);

  return (
    <div className="space-y-8">
      {/* Breadcrumb */}
      <nav className="text-xs" style={{ color: "var(--dr-muted)" }}>
        <Link href="/materi" className="font-semibold hover:underline" style={{ color: "var(--dr-forest)" }}>
          Materi
        </Link>{" "}
        / <span>NEVERENDING</span>
      </nav>

      {/* Hero */}
      <section
        className="relative overflow-hidden rounded-3xl border p-6 sm:p-9"
        style={{
          borderColor: "var(--dr-border)",
          background:
            "linear-gradient(135deg, var(--dr-surface) 0%, var(--dr-surface-soft) 60%, var(--dr-paper) 100%)",
        }}
      >
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center sm:justify-between">
          <div className="max-w-xl space-y-3">
            <div className="inline-flex items-center gap-2 rounded-full border px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.14em]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-forest)",
              }}
            >
              <Sparkles className="h-3.5 w-3.5" />
              NEVERENDING · Long Live the Learner
            </div>
            <h1 className="font-editorial text-3xl leading-tight sm:text-4xl" style={{ color: "var(--dr-ink)" }}>
              Aku juga sering salah. Bedanya, kalau salah di sini, ketahuan sekarang, bukan pas ujian blok.
            </h1>
            <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--dr-muted)" }}>
              Belajar tidak berhenti setelah menyelesaikan materi. Terus asah pemahamanmu, satu soal
              setiap kali—tanpa timer yang menekan dan tanpa hukuman saat salah.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-2">
              <button
                type="button"
                onClick={() =>
                  void startSession(
                    stats?.lastDisciplineCode ? "discipline" : "mixed",
                    stats?.lastDisciplineCode ?? undefined
                  )
                }
                className="dr-btn-primary inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                {hasHistory ? "Lanjutkan Latihan" : "Mulai Latihan"}
                <ArrowRight className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => void startSession("mixed")}
                className="dr-btn-secondary rounded-full px-5 py-2.5 text-sm font-medium"
              >
                Latihan Campuran
              </button>
            </div>
          </div>

          <div className="flex shrink-0 flex-col items-center gap-2 self-center sm:self-auto">
            <BrotyPortrait
              emotion="happy"
              size={92}
              className="border-2 shadow-sm"
              style={{ borderColor: "var(--dr-forest)" }}
            />
            <span className="text-[11px] font-medium" style={{ color: "var(--dr-muted)" }}>
              Coba satu soal dulu?
            </span>
          </div>
        </div>
      </section>

      {/* Session length selector */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border px-5 py-3.5"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
      >
        <div className="text-xs sm:text-sm">
          <span className="font-semibold" style={{ color: "var(--dr-ink)" }}>
            Panjang sesi:
          </span>{" "}
          <span style={{ color: "var(--dr-muted)" }}>
            Pilih target ringan agar mudah mulai, berhenti kapan saja.
          </span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {([5, 10, 20, 0] as SessionTarget[]).map((opt) => {
            const active = sessionTarget === opt;
            return (
              <button
                key={opt}
                type="button"
                onClick={() => setSessionTarget(opt)}
                className="dr-tabular rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  borderColor: active ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface)",
                  color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                }}
              >
                {opt === 0 ? "Bebas" : `${opt} soal`}
              </button>
            );
          })}
        </div>
      </section>

      {/* Personal progress compact bar */}
      {summaryError && (
        <p className="text-xs font-medium text-red-700 dark:text-red-300">{summaryError}</p>
      )}

      {!loadingSummary && stats && (
        <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Total Soal
            </p>
            <p className="dr-tabular font-editorial mt-1 text-2xl font-bold" style={{ color: "var(--dr-ink)" }}>
              {stats.totalAttempted}
            </p>
          </div>
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Akurasi
            </p>
            <p className="dr-tabular font-editorial mt-1 text-2xl font-bold" style={{ color: "var(--dr-forest)" }}>
              {stats.accuracy}%
            </p>
          </div>
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Siap Diulas
            </p>
            <p className="dr-tabular font-editorial mt-1 text-2xl font-bold" style={{ color: "var(--dr-terracotta)" }}>
              {stats.dueCount}
            </p>
          </div>
          <div
            className="rounded-2xl border p-4"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
              Terkendali
            </p>
            <p className="dr-tabular font-editorial mt-1 text-2xl font-bold" style={{ color: "var(--dr-forest)" }}>
              {stats.masteredCount}
            </p>
          </div>
        </section>
      )}

      {/* Practice Entry Points */}
      <section className="space-y-3">
        <h2 className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
          Pilih Jalur Latihan
        </h2>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => void startSession("mixed")}
            className="group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <Compass className="h-5 w-5" style={{ color: "var(--dr-forest)" }} />
            <div className="mt-4 space-y-1">
              <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                Latihan Campuran
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Soal acak lintas disiplin untuk menjaga ketajaman klinis umum.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => setShowDisciplines((v) => !v)}
            className="group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--dr-forest)]"
            style={{
              borderColor: showDisciplines ? "var(--dr-forest)" : "var(--dr-border)",
              backgroundColor: showDisciplines ? "var(--dr-surface-soft)" : "var(--dr-paper)",
            }}
          >
            <Layers className="h-5 w-5" style={{ color: "var(--dr-forest)" }} />
            <div className="mt-4 space-y-1">
              <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                Pilih Disiplin
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Fokus pada sistem organ atau pilar tertentu ({disciplines.length} tersedia).
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void startSession("mistakes")}
            className="group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--dr-terracotta)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <div className="flex items-center justify-between">
              <RotateCcw className="h-5 w-5" style={{ color: "var(--dr-terracotta)" }} />
              {stats && stats.mistakesCount > 0 && (
                <span
                  className="dr-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: "rgba(199, 123, 91, 0.14)", color: "var(--dr-terracotta)" }}
                >
                  {stats.mistakesCount}
                </span>
              )}
            </div>
            <div className="mt-4 space-y-1">
              <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                Ulas Salah
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Latih ulang soal yang sebelumnya belum tepat sampai paham.
              </p>
            </div>
          </button>

          <button
            type="button"
            onClick={() => void startSession("due")}
            className="group flex flex-col justify-between rounded-2xl border p-5 text-left transition-all hover:-translate-y-0.5 hover:border-[var(--dr-forest)]"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          >
            <div className="flex items-center justify-between">
              <RefreshCw className="h-5 w-5" style={{ color: "var(--dr-forest)" }} />
              {stats && stats.dueCount > 0 && (
                <span
                  className="dr-tabular rounded-full px-2 py-0.5 text-[11px] font-semibold"
                  style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
                >
                  {stats.dueCount}
                </span>
              )}
            </div>
            <div className="mt-4 space-y-1">
              <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                Jadwal Ulas
              </p>
              <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                Spaced retrieval untuk soal yang sudah waktunya diingat kembali.
              </p>
            </div>
          </button>
        </div>

        {stats && stats.bookmarkedCount > 0 && (
          <div className="pt-1">
            <button
              type="button"
              onClick={() => void startSession("bookmarked")}
              className="inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-colors hover:border-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              <Bookmark className="h-3.5 w-3.5" style={{ color: "var(--dr-forest)" }} />
              Latih Soal Tersimpan ({stats.bookmarkedCount})
            </button>
          </div>
        )}
      </section>

      {/* Discipline Directory */}
      {showDisciplines && (
        <section
          className="space-y-4 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center justify-between">
            <h3 className="font-editorial text-lg" style={{ color: "var(--dr-ink)" }}>
              Direktori Disiplin
            </h3>
            <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Pilih salah satu untuk langsung mulai
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
            {disciplines.map((d) => (
              <button
                key={d.code}
                type="button"
                onClick={() => void startSession("discipline", d.code)}
                className="flex items-center justify-between rounded-xl border px-4 py-3 text-left transition-colors hover:border-[var(--dr-forest)]"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              >
                <div>
                  <span
                    className="dr-tabular text-[11px] font-bold tracking-wider"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    {d.code}
                  </span>
                  <p className="text-sm font-medium" style={{ color: "var(--dr-ink)" }}>
                    {d.label}
                  </p>
                </div>
                <span className="dr-tabular text-xs" style={{ color: "var(--dr-muted)" }}>
                  {d.packCount} paket
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
