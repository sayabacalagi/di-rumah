"use client";

import { useMemo, useState } from "react";
import type { ParsedQuizQuestion, PrePostestEntry } from "@/lib/prepostest/catalog";

interface Props {
  entry: PrePostestEntry;
  questions: ParsedQuizQuestion[];
  rawMarkdown: string;
}

function inferSystemSlug(entry: PrePostestEntry): string {
  if (entry.tab === "FARMAKOLOGI") return "farmakologi";
  if (entry.tab === "PENELITIAN") return "penelitian";
  if (entry.tab === "OSCE") return `osce-${entry.branchSlug}`;
  return entry.branchSlug || "konsep";
}

export function PrePostestRunner({ entry, questions, rawMarkdown }: Props) {
  const [mode, setMode] = useState<"pretest" | "posttest">("pretest");
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);
  const [syncStatus, setSyncStatus] = useState<string | null>(null);
  const [startedAt] = useState<number>(() => Date.now());

  const score = useMemo(() => {
    if (!questions.length) return { correct: 0, total: 0, pct: 0 };
    let correct = 0;
    for (const q of questions) {
      const picked = answers[String(q.index)];
      if (q.answer && picked === q.answer) correct += 1;
    }
    const total = questions.length;
    const pct = Math.round((correct / total) * 100);
    return { correct, total, pct };
  }, [answers, questions]);

  async function handleSubmit() {
    setSubmitted(true);
    const systemSlug = inferSystemSlug(entry);
    const lessonSlug = entry.slug;
    const durationSec = Math.max(0, Math.min(7200, Math.round((Date.now() - startedAt) / 1000)));

    const payload = {
      systemSlug,
      lessonSlug,
      lessonTitle: entry.title,
      systemName: entry.branch,
      mode,
      answers,
      timedOut: false,
      durationSec,
      materialCompleted: true,
      isRetake: false,
    };

    try {
      const prev = JSON.parse(localStorage.getItem("dr_prepostest_history") || "[]");
      localStorage.setItem(
        "dr_prepostest_history",
        JSON.stringify([{ ...payload, path: entry.path, score: score.pct }, ...prev].slice(0, 100))
      );
    } catch {
      // abaikan error storage
    }

    try {
      const res = await fetch("/api/quiz/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok) {
        setSyncStatus("Tersimpan ke server & papan peringkat.");
      } else {
        setSyncStatus(data?.error || "Tersimpan lokal (bank soal belum terdaftar di server).");
      }
    } catch {
      setSyncStatus("Tersimpan lokal (offline).");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border p-4 text-xs opacity-85">
        <div className="space-y-0.5">
          <div><strong>Sumber:</strong> {entry.path}</div>
          <div><strong>Pilar / Submateri:</strong> {entry.tab} / {entry.submateri}</div>
        </div>
        <div className="flex gap-2">
          {(["pretest", "posttest"] as const).map((m) => (
            <button
              key={m}
              type="button"
              onClick={() => setMode(m)}
              className={`rounded-full border px-3 py-1 font-medium capitalize ${
                mode === m ? "border-black bg-black text-white" : "border-black/20"
              }`}
            >
              {m}
            </button>
          ))}
        </div>
      </div>

      {questions.length === 0 ? (
        <article className="prose max-w-none rounded-xl border p-6 whitespace-pre-wrap text-sm">
          {rawMarkdown || "Konten Pre-postest kosong."}
        </article>
      ) : (
        <div className="space-y-4">
          {questions.map((q) => {
            const key = String(q.index);
            return (
              <div key={q.index} className="rounded-xl border p-5 space-y-3">
                <div className="font-medium">
                  {q.index}. {q.question}
                </div>
                <div className="space-y-2">
                  {q.options.map((opt) => {
                    const letter = opt.slice(0, 1).toUpperCase();
                    const active = answers[key] === letter;
                    return (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => setAnswers((prev) => ({ ...prev, [key]: letter }))}
                        className={`block w-full rounded-lg border px-4 py-2.5 text-left text-sm transition ${
                          active ? "border-black bg-black text-white" : "border-black/15 hover:border-black/40"
                        }`}
                      >
                        {opt}
                      </button>
                    );
                  })}
                </div>
                {submitted && (q.answer || q.explanation) && (
                  <div className="rounded-lg bg-black/5 p-3 text-xs">
                    {q.answer && <div><strong>Kunci:</strong> {q.answer}</div>}
                    {q.explanation && <div className="mt-1">{q.explanation}</div>}
                  </div>
                )}
              </div>
            );
          })}

          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={handleSubmit}
              className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white"
            >
              Kumpulkan {mode === "pretest" ? "Pre-test" : "Post-test"}
            </button>
            {submitted && (
              <div className="text-sm font-medium">
                Skor preview: {score.correct}/{score.total} ({score.pct}%)
                {syncStatus ? ` · ${syncStatus}` : ""}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
