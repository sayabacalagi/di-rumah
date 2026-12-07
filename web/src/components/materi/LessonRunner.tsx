"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { CheckCircle2, Share2 } from "lucide-react";
import { BrotyPortrait, scoreToBrotyEmotion } from "@/components/broty/BrotyPortrait";
import type { LessonItem, PublicQuizQuestion } from "@/lib/content/obsidian";

interface GradeResult {
  score: number;
  correct: number;
  total: number;
  wrongNums: number[];
  timedOut: boolean;
  saved: boolean;
  correctAnswers?: Record<number, string>;
  pointsEarned?: number;
  alreadyLocked?: boolean;
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

export function LessonRunner({
  lesson,
  quiz,
}: {
  lesson: LessonItem;
  quiz: PublicQuizQuestion[];
}) {
  const hasQuiz = quiz.length > 0;
  const durationSec = Math.max(5, quiz.length) * 60;

  const [stage, setStage] = useState<"pretest" | "material" | "posttest">(
    hasQuiz ? "pretest" : "material"
  );
  const [preStarted, setPreStarted] = useState(false);
  const [postStarted, setPostStarted] = useState(false);

  const [preAnswers, setPreAnswers] = useState<Record<string, string>>({});
  const [postAnswers, setPostAnswers] = useState<Record<string, string>>({});

  const [preResult, setPreResult] = useState<GradeResult | null>(null);
  const [postResult, setPostResult] = useState<GradeResult | null>(null);

  const [remainingSec, setRemainingSec] = useState<number>(durationSec);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [shareNote, setShareNote] = useState("");
  const [shareIdentity, setShareIdentity] = useState<"pseudonymous" | "professional">("pseudonymous");
  const [sharing, setSharing] = useState(false);
  const [sharedDone, setSharedDone] = useState(false);
  const [shareError, setShareError] = useState("");

  const deadlineRef = useRef<number | null>(null);
  const lockedRef = useRef<boolean>(false);

  const submitQuiz = useCallback(
    async (mode: "pretest" | "posttest", timedOut: boolean) => {
      if (lockedRef.current) return;
      const ans = mode === "pretest" ? preAnswers : postAnswers;

      if (!timedOut) {
        const missing = quiz.filter((q) => !ans[String(q.num)]).map((q) => q.num);
        if (missing.length > 0) {
          setErrorMsg(
            `Masih ada ${missing.length} soal belum dipilih (Nomor: ${missing.slice(0, 6).join(", ")}).`
          );
          return;
        }
      }

      lockedRef.current = true;
      setSubmitting(true);
      setErrorMsg("");

      try {
        const elapsed = timedOut ? durationSec : Math.max(1, durationSec - remainingSec);
        const res = await fetch("/api/quiz/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemSlug: lesson.systemSlug,
            lessonSlug: lesson.slug,
            mode,
            answers: ans,
            timedOut,
            durationSec: elapsed,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          lockedRef.current = false;
          setErrorMsg(data.error || "Gagal mengirim jawaban.");
          return;
        }

        const graded: GradeResult = {
          score: data.score,
          correct: data.correct,
          total: data.total,
          wrongNums: data.wrongNums ?? [],
          timedOut: Boolean(data.timedOut),
          saved: Boolean(data.saved),
          correctAnswers: data.correctAnswers,
          pointsEarned: Number(data.pointsEarned ?? 0),
          alreadyLocked: Boolean(data.alreadyLocked),
        };

        deadlineRef.current = null;
        if (mode === "pretest") {
          setPreResult(graded);
          setStage("material");
        } else {
          setPostResult(graded);
        }
      } catch {
        lockedRef.current = false;
        setErrorMsg("Koneksi bermasalah. Coba kirim ulang.");
      } finally {
        setSubmitting(false);
      }
    },
    [durationSec, lesson.slug, lesson.systemSlug, postAnswers, preAnswers, quiz, remainingSec]
  );

  const activeMode =
    stage === "pretest" && preStarted && !preResult
      ? "pretest"
      : stage === "posttest" && postStarted && !postResult
        ? "posttest"
        : null;

  useEffect(() => {
    if (!activeMode || !deadlineRef.current) return;
    const id = window.setInterval(() => {
      const rem = Math.ceil(((deadlineRef.current ?? Date.now()) - Date.now()) / 1000);
      if (rem <= 0) {
        setRemainingSec(0);
        window.clearInterval(id);
        void submitQuiz(activeMode, true);
      } else {
        setRemainingSec(rem);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeMode, submitQuiz]);

  function startTimedMode(mode: "pretest" | "posttest") {
    lockedRef.current = false;
    setErrorMsg("");
    setRemainingSec(durationSec);
    deadlineRef.current = Date.now() + durationSec * 1000;
    if (mode === "pretest") setPreStarted(true);
    else setPostStarted(true);
  }

  async function shareAchievementToFeed() {
    if (!postResult || sharing || sharedDone) return;
    setSharing(true);
    setShareError("");

    const delta = preResult ? postResult.score - preResult.score : null;
    const deltaText =
      delta === null
        ? ""
        : delta > 0
          ? ` (naik +${delta}% dari Pretest ${preResult?.score}%)`
          : delta === 0
            ? ` (konsisten dengan Pretest ${preResult?.score}%)`
            : ` (Pretest ${preResult?.score}%)`;

    const baseLine = `Baru saja menuntaskan materi "${lesson.title}" pada blok ${lesson.systemName} dengan skor Posttest ${postResult.score}% (${postResult.correct}/${postResult.total} benar)${deltaText}.`;
    const extra = shareNote.trim();
    const content = extra ? `${baseLine}\n\nCatatan refleksi: ${extra}` : baseLine;

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          identityMode: shareIdentity,
          postType: "achievement",
          medicalLabel: "community_discussion",
          referenceSource: `Modul ${lesson.systemName} — ${lesson.title}`,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setShareError(data.error || "Masuk dengan @handle terlebih dahulu untuk membagikan ke Feed.");
        return;
      }
      setSharedDone(true);
    } catch {
      setShareError("Gagal membagikan ke Feed. Coba beberapa saat lagi.");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="space-y-6">
      {hasQuiz && (
        <div className="grid grid-cols-3 gap-2 text-center text-xs font-semibold">
          <div
            className="rounded-xl border px-3 py-2"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor:
                stage === "pretest" || preResult ? "var(--dr-surface-soft)" : "var(--dr-surface)",
              color: preResult ? "var(--dr-forest)" : "var(--dr-ink)",
            }}
          >
            1. Pretest {preResult ? `(${preResult.score}%)` : ""}
          </div>
          <div
            className="rounded-xl border px-3 py-2"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor:
                stage === "material" ? "var(--dr-surface-soft)" : "var(--dr-surface)",
            }}
          >
            2. Materi + Broty
          </div>
          <div
            className="rounded-xl border px-3 py-2"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor:
                stage === "posttest" || postResult ? "var(--dr-surface-soft)" : "var(--dr-surface)",
              color: postResult ? "var(--dr-forest)" : "var(--dr-ink)",
            }}
          >
            3. Posttest {postResult ? `(${postResult.score}%)` : ""}
          </div>
        </div>
      )}

      {hasQuiz && stage === "pretest" && !preResult && (
        <section
          className="rounded-2xl border p-6"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl">Pretest: {lesson.title}</h2>
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
            >
              1x Kesempatan • {Math.round(durationSec / 60)} Menit
            </span>
          </div>

          {!preStarted ? (
            <div
              className="mt-5 rounded-xl border border-dashed p-6 text-center"
              style={{ borderColor: "var(--dr-border)" }}
            >
              <BrotyPortrait emotion="thinking" size={64} className="mx-auto mb-3 border" style={{ borderColor: "var(--dr-border)" }} />
              <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
                Kerjakan {quiz.length} soal Pretest untuk memetakan pemahaman awalmu. Hitung mundur
                berjalan setelah tombol diklik dan jawaban terkunci otomatis di 00:00.
              </p>
              <button
                type="button"
                onClick={() => startTimedMode("pretest")}
                className="mt-4 rounded-xl px-5 py-2.5 text-sm font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Mulai Pretest ({Math.round(durationSec / 60)} Menit)
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              <div
                className="sticky top-14 z-10 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-bold"
                style={{
                  borderColor: remainingSec <= 60 ? "#dc2626" : "var(--dr-border)",
                  backgroundColor: "var(--dr-paper)",
                  color: remainingSec <= 60 ? "#dc2626" : "var(--dr-forest)",
                }}
              >
                <span>Waktu Pretest</span>
                <span className="tabular-nums text-base">{formatMMSS(remainingSec)}</span>
              </div>

              {quiz.map((q, idx) => (
                <fieldset
                  key={q.num}
                  className="space-y-2 border-b pb-4"
                  style={{ borderColor: "var(--dr-border)" }}
                >
                  <legend
                    className="text-sm font-semibold leading-relaxed"
                    dangerouslySetInnerHTML={{ __html: `${idx + 1}. ${q.question}` }}
                  />
                  <div className="space-y-2 pt-1">
                    {Object.entries(q.options).map(([letter, optHtml]) => (
                      <label
                        key={letter}
                        className="flex cursor-pointer items-start gap-2.5 rounded-lg border px-3 py-2 text-sm"
                        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                      >
                        <input
                          type="radio"
                          name={`pre_${q.num}`}
                          value={letter}
                          checked={preAnswers[String(q.num)] === letter}
                          onChange={() =>
                            setPreAnswers((prev) => ({ ...prev, [String(q.num)]: letter }))
                          }
                          className="mt-1"
                        />
                        <span dangerouslySetInnerHTML={{ __html: `<strong>${letter}.</strong> ${optHtml}` }} />
                      </label>
                    ))}
                  </div>
                </fieldset>
              ))}

              {errorMsg && (
                <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  {errorMsg}
                </p>
              )}

              <button
                type="button"
                disabled={submitting}
                onClick={() => void submitQuiz("pretest", false)}
                className="rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                {submitting ? "Menilai di server..." : "Kunci Jawaban Pretest"}
              </button>
            </div>
          )}
        </section>
      )}

      {(stage === "material" || stage === "posttest") && (
        <>
          {preResult && (
            <div
              className="rounded-2xl border p-5"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface-soft)" }}
            >
              <p
                className="text-xs font-bold uppercase tracking-wider"
                style={{ color: "var(--dr-forest)" }}
              >
                Broty • Debrief Pretest
              </p>
              <div className="mt-2 flex items-center gap-3.5">
                <BrotyPortrait emotion={preResult.wrongNums.length === 0 ? "celebrate" : "explaining"} size={56} className="border" style={{ borderColor: "var(--dr-border)" }} />
                <h3 className="font-editorial text-xl">
                Skor Awal: {preResult.score}% ({preResult.correct}/{preResult.total} benar)
                </h3>
              </div>
              <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
                {preResult.timedOut ? "Waktu Pretest habis sehingga jawaban dikunci otomatis. " : ""}
                {preResult.wrongNums.length === 0
                  ? "Keren, semua soal Pretest tepat! Tetap baca ringkasan klinis di bawah sebelum Posttest."
                  : `Ada ${preResult.wrongNums.length} nomor yang perlu diperkuat (No. ${preResult.wrongNums.join(", ")}). Kunci jawaban sengaja dibuka setelah Posttest.`}
              </p>
              {!preResult.saved && (
                <p className="mt-2 text-xs" style={{ color: "var(--dr-terracotta)" }}>
                  Masuk dengan @handle di menu Akun agar progres tersimpan permanen di server.
                </p>
              )}
            </div>
          )}

          <article
            className="rounded-2xl border p-6 sm:p-8"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <h1 className="font-editorial text-3xl leading-tight">{lesson.title}</h1>
            <p className="mt-2 text-xs" style={{ color: "var(--dr-muted)" }}>
              Penyusun: {lesson.meta.authors} • Pembaruan: {lesson.meta.updated}
            </p>
            <div className="dr-article-content mt-6" dangerouslySetInnerHTML={{ __html: lesson.html }} />
            <footer
              className="mt-8 border-t pt-4 text-xs leading-relaxed"
              style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
            >
              <strong>Disclaimer Medis:</strong> Catatan ini disusun untuk belajar mandiri mahasiswa
              kedokteran dan tidak menggantikan buku teks resmi maupun keputusan klinis pada pasien.
            </footer>
          </article>

          {hasQuiz && stage === "material" && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => {
                  setStage("posttest");
                  setErrorMsg("");
                }}
                className="rounded-xl px-5 py-2.5 text-sm font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Lanjut ke Posttest Akhir →
              </button>
            </div>
          )}
        </>
      )}

      {hasQuiz && stage === "posttest" && (
        <section
          className="rounded-2xl border p-6"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-editorial text-2xl">Posttest Akhir: {lesson.title}</h2>
            <span
              className="rounded-full px-3 py-1 text-xs font-bold"
              style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
            >
              Server-Side Graded • {Math.round(durationSec / 60)} Menit
            </span>
          </div>

          {!postStarted && !postResult ? (
            <div
              className="mt-5 rounded-xl border border-dashed p-6 text-center"
              style={{ borderColor: "var(--dr-border)" }}
            >
              <BrotyPortrait emotion="determined" size={64} className="mx-auto mb-3 border" style={{ borderColor: "var(--dr-border)" }} />
              <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
                Siap mengunci skor akhir? Setelah dikunci, kunci jawaban benar/salah akan terbuka penuh.
              </p>
              <button
                type="button"
                onClick={() => startTimedMode("posttest")}
                className="mt-4 rounded-xl px-5 py-2.5 text-sm font-semibold"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Mulai Posttest ({Math.round(durationSec / 60)} Menit)
              </button>
            </div>
          ) : (
            <div className="mt-5 space-y-5">
              {!postResult && (
                <div
                  className="sticky top-14 z-10 flex items-center justify-between rounded-xl border px-4 py-2.5 text-sm font-bold"
                  style={{
                    borderColor: remainingSec <= 60 ? "#dc2626" : "var(--dr-border)",
                    backgroundColor: "var(--dr-paper)",
                    color: remainingSec <= 60 ? "#dc2626" : "var(--dr-forest)",
                  }}
                >
                  <span>Waktu Posttest</span>
                  <span className="tabular-nums text-base">{formatMMSS(remainingSec)}</span>
                </div>
              )}

              {postResult && (
                <div
                  className="space-y-4 rounded-xl border p-5"
                  style={{ borderColor: "var(--dr-forest)", backgroundColor: "var(--dr-surface-soft)" }}
                >
                  <div className="flex items-start gap-3.5">
                    <BrotyPortrait emotion={scoreToBrotyEmotion(postResult.score)} size={60} className="border" style={{ borderColor: "var(--dr-border)" }} />
                    <div>
                    <h3 className="font-editorial text-xl">
                      Nilai Posttest: {postResult.score}% ({postResult.correct}/{postResult.total} benar)
                    </h3>
                    {postResult.pointsEarned && postResult.pointsEarned > 0 ? (
                      <p className="mt-1 text-xs font-bold" style={{ color: "var(--dr-terracotta)" }}>
                        +{postResult.pointsEarned} Poin Belajar ditambahkan ke akunmu!
                      </p>
                    ) : null}
                    <p className="mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
                      {postResult.saved
                        ? "Skor final telah tersimpan ke akun Supabase kamu."
                        : "Skor dinilai server (masuk dengan @handle untuk menyimpan ke Raport)."}
                    </p>
                    </div>
                  </div>

                  <div
                    className="rounded-xl border p-4"
                    style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
                  >
                    {sharedDone ? (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span
                          className="inline-flex items-center gap-1.5 font-semibold"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          Pencapaian sudah dibagikan ke Feed Global!
                        </span>
                        <Link
                          href="/"
                          className="font-bold hover:underline"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          Lihat di Feed →
                        </Link>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <p className="text-xs font-bold">
                          Bagikan pencapaian belajar ini ke Feed Global? (Opsional)
                        </p>
                        <input
                          type="text"
                          value={shareNote}
                          onChange={(e) => setShareNote(e.target.value)}
                          placeholder="Tambahkan 1 kalimat refleksi / tips belajar (opsional)..."
                          className="w-full rounded-lg border px-3 py-2 text-xs outline-none"
                          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <select
                            aria-label="Mode identitas share pencapaian"
                            value={shareIdentity}
                            onChange={(e) =>
                              setShareIdentity(e.target.value as "pseudonymous" | "professional")
                            }
                            className="rounded-lg border px-2.5 py-1.5 text-xs font-semibold outline-none"
                            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                          >
                            <option value="pseudonymous">Tampil sebagai Pseudonim</option>
                            <option value="professional">Tampil sebagai Profesional</option>
                          </select>

                          <button
                            type="button"
                            disabled={sharing}
                            onClick={() => void shareAchievementToFeed()}
                            className="inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold disabled:opacity-50"
                            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                          >
                            <Share2 className="h-3.5 w-3.5" />
                            {sharing ? "Membagikan..." : "Bagikan ke Feed Global"}
                          </button>
                        </div>
                        {shareError && (
                          <p className="text-xs font-semibold text-red-700 dark:text-red-300">
                            {shareError}
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              )}

              {quiz.map((q, idx) => {
                const keyAns = postResult?.correctAnswers?.[q.num];
                const chosenAns = postAnswers[String(q.num)];
                return (
                  <fieldset
                    key={q.num}
                    className="space-y-2 border-b pb-4"
                    style={{ borderColor: "var(--dr-border)" }}
                  >
                    <legend
                      className="text-sm font-semibold leading-relaxed"
                      dangerouslySetInnerHTML={{ __html: `${idx + 1}. ${q.question}` }}
                    />
                    <div className="space-y-2 pt-1">
                      {Object.entries(q.options).map(([letter, optHtml]) => {
                        const isRight = Boolean(postResult && keyAns === letter);
                        const isWrongChosen = Boolean(
                          postResult && chosenAns === letter && keyAns !== letter
                        );
                        return (
                          <label
                            key={letter}
                            className="flex cursor-pointer items-start justify-between gap-2.5 rounded-lg border px-3 py-2 text-sm"
                            style={{
                              borderColor: isRight
                                ? "#15803d"
                                : isWrongChosen
                                  ? "#b91c1c"
                                  : "var(--dr-border)",
                              backgroundColor: isRight
                                ? "rgba(21,128,61,0.08)"
                                : isWrongChosen
                                  ? "rgba(185,28,28,0.08)"
                                  : "var(--dr-paper)",
                            }}
                          >
                            <span className="flex items-start gap-2.5">
                              <input
                                type="radio"
                                name={`post_${q.num}`}
                                value={letter}
                                disabled={Boolean(postResult)}
                                checked={chosenAns === letter}
                                onChange={() =>
                                  setPostAnswers((prev) => ({ ...prev, [String(q.num)]: letter }))
                                }
                                className="mt-1"
                              />
                              <span
                                dangerouslySetInnerHTML={{ __html: `<strong>${letter}.</strong> ${optHtml}` }}
                              />
                            </span>
                            {isRight && (
                              <span className="shrink-0 text-xs font-bold text-emerald-700">✓ Benar</span>
                            )}
                            {isWrongChosen && (
                              <span className="shrink-0 text-xs font-bold text-red-700">✗ Salah</span>
                            )}
                          </label>
                        );
                      })}
                    </div>
                  </fieldset>
                );
              })}

              {errorMsg && (
                <p className="rounded-lg bg-red-500/10 px-3 py-2 text-xs font-semibold text-red-700 dark:text-red-300">
                  {errorMsg}
                </p>
              )}

              {!postResult && (
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void submitQuiz("posttest", false)}
                  className="rounded-xl px-5 py-2.5 text-sm font-semibold disabled:opacity-50"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  {submitting ? "Menilai di server..." : "Finalisasi & Kunci Posttest"}
                </button>
              )}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
