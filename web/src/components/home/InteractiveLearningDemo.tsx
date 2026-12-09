"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, RotateCcw, Sparkles } from "lucide-react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

type DemoStage = "pretest" | "learn" | "posttest";

const SAMPLE_OPTIONS = [
  { id: "A", text: "Menurunkan afterload melalui vasodilatasi arteriol" },
  { id: "B", text: "Meningkatkan kontraktilitas miokardium secara langsung" },
  { id: "C", text: "Menghambat konversi angiotensin I menjadi angiotensin II" },
];

export function InteractiveLearningDemo() {
  const [stage, setStage] = useState<DemoStage>("pretest");
  const [selected, setSelected] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const isCorrect = selected === "C";
  const progressPct = stage === "pretest" ? (submitted ? 35 : 15) : stage === "learn" ? 70 : 100;

  function resetDemo() {
    setStage("pretest");
    setSelected(null);
    setSubmitted(false);
  }

  return (
    <div
      className="dr-card dr-card-elevated overflow-hidden rounded-[26px]"
      style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
    >
      {/* Top interactive bar */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b px-5 py-4 sm:px-7"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div role="tablist" aria-label="Simulasi alur belajar" className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: "pretest", label: "1. Pretest" },
              { id: "learn", label: "2. Active Learning" },
              { id: "posttest", label: "3. Posttest & Progres" },
            ] as const
          ).map((tab) => {
            const active = stage === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setStage(tab.id)}
                className="rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  backgroundColor: active ? "var(--dr-forest)" : "var(--dr-paper)",
                  color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
                }}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2">
            <span className="dr-tabular text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
              Alur {progressPct}%
            </span>
            <div className="h-1.5 w-20 overflow-hidden rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }}>
              <div
                className="h-full rounded-full transition-all duration-300"
                style={{ width: `${progressPct}%`, backgroundColor: "var(--dr-forest)" }}
              />
            </div>
          </div>
          <button
            type="button"
            onClick={resetDemo}
            aria-label="Ulangi simulasi"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border transition-colors hover:opacity-80"
            style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Stage body */}
      <div className="grid grid-cols-1 gap-8 p-6 sm:p-8 lg:grid-cols-12 lg:items-center">
        <div className="space-y-5 lg:col-span-8">
          {stage === "pretest" && (
            <div className="space-y-4">
              <p className="dr-eyebrow">Simulasi Pretest • Uji Pemahaman Awal</p>
              <h3 className="font-editorial text-xl leading-snug sm:text-2xl">
                Apa mekanisme utama golongan ACE Inhibitor dalam menurunkan tekanan darah?
              </h3>

              <div className="space-y-2.5">
                {SAMPLE_OPTIONS.map((opt) => {
                  const chosen = selected === opt.id;
                  const showCorrect = submitted && opt.id === "C";
                  const showWrong = submitted && chosen && opt.id !== "C";

                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => {
                        setSelected(opt.id);
                        setSubmitted(false);
                      }}
                      className="flex w-full items-start gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition-all"
                      style={{
                        borderColor: showCorrect
                          ? "var(--dr-forest)"
                          : showWrong
                            ? "var(--dr-terracotta)"
                            : chosen
                              ? "var(--dr-forest)"
                              : "var(--dr-border)",
                        backgroundColor: showCorrect
                          ? "var(--dr-surface-soft)"
                          : chosen
                            ? "var(--dr-paper)"
                            : "transparent",
                      }}
                    >
                      <span
                        className="dr-tabular mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full text-[11px] font-bold"
                        style={{
                          backgroundColor: chosen || showCorrect ? "var(--dr-forest)" : "var(--dr-surface-soft)",
                          color: chosen || showCorrect ? "var(--dr-on-primary)" : "var(--dr-muted)",
                        }}
                      >
                        {opt.id}
                      </span>
                      <span className="leading-relaxed">{opt.text}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={!selected}
                  onClick={() => setSubmitted(true)}
                  className="dr-btn-primary rounded-full px-5 py-2.5 text-xs font-semibold disabled:opacity-40"
                >
                  Periksa Jawaban
                </button>
                {submitted && (
                  <button
                    type="button"
                    onClick={() => setStage("learn")}
                    className="dr-btn-secondary rounded-full px-5 py-2.5 text-xs font-semibold"
                  >
                    Lanjut ke Materi <span className="dr-arrow-glide">→</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {stage === "learn" && (
            <div className="space-y-4">
              <p className="dr-eyebrow">Active Learning • Pahami Mekanisme</p>
              <h3 className="font-editorial text-xl leading-snug sm:text-2xl">
                Sistem Renin–Angiotensin–Aldosteron (RAAS)
              </h3>
              <p className="text-sm leading-[1.75]" style={{ color: "var(--dr-muted)" }}>
                ACE (<em>Angiotensin-Converting Enzyme</em>) mengubah Angiotensin I menjadi
                Angiotensin II yang bersifat vasokonstriktor kuat. Hambatan pada enzim ini menurunkan
                resistensi vaskular sistemik sekaligus menekan sekresi aldosteron.
              </p>
              <div
                className="rounded-2xl border p-4 text-xs leading-relaxed"
                style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
              >
                <p className="font-semibold" style={{ color: "var(--dr-forest)" }}>
                  Jembatan Klinis
                </p>
                <p className="mt-1" style={{ color: "var(--dr-muted)" }}>
                  Selain menurunkan Angiotensin II, inhibisi ACE memperlambat degradasi bradikinin—inilah
                  alasan efek samping khas berupa batuk kering persisten.
                </p>
              </div>
              <div className="pt-1">
                <button
                  type="button"
                  onClick={() => setStage("posttest")}
                  className="dr-btn-primary rounded-full px-5 py-2.5 text-xs font-semibold"
                >
                  Lihat Evaluasi Posttest <span className="dr-arrow-glide">→</span>
                </button>
              </div>
            </div>
          )}

          {stage === "posttest" && (
            <div className="space-y-4">
              <p className="dr-eyebrow">Posttest &amp; Rapor Belajar</p>
              <h3 className="font-editorial text-xl leading-snug sm:text-2xl">
                Ukur lonjakan pemahamanmu setelah selesai membaca.
              </h3>
              <p className="text-sm leading-[1.75]" style={{ color: "var(--dr-muted)" }}>
                Setiap submateri menyimpan perbandingan skor Pretest dan Posttest secara otomatis di
                halaman Rapor, sehingga kamu tahu persis blok mana yang sudah matang dan mana yang
                perlu diulang.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/materi"
                  className="dr-btn-primary inline-flex items-center gap-1.5 rounded-full px-5 py-2.5 text-xs font-semibold"
                >
                  <span>Coba di Materi Asli</span>
                  <span className="dr-arrow-glide">→</span>
                </Link>
                <Link
                  href="/raport"
                  className="dr-btn-secondary rounded-full px-5 py-2.5 text-xs font-semibold"
                >
                  Buka Rapor Belajar
                </Link>
              </div>
            </div>
          )}
        </div>

        {/* Live Seya feedback panel */}
        <div
          className="flex flex-col justify-between gap-4 rounded-2xl border p-5 lg:col-span-4"
          style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-paper)" }}
        >
          <div className="flex items-center gap-3.5">
            <BrotyPortrait
              emotion={
                stage === "posttest"
                  ? "celebrate"
                  : stage === "learn"
                    ? "explaining"
                    : submitted
                      ? isCorrect
                        ? "happy"
                        : "encouraging"
                      : "thinking"
              }
              size={60}
              className="border"
              style={{ borderColor: "var(--dr-border)" }}
            />
            <div>
              <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dr-forest)" }}>
                Umpan Balik Seya
              </p>
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                {stage === "pretest" && !submitted && "Pilih satu opsi untuk mencoba."}
                {stage === "pretest" && submitted && isCorrect && "Tepat! Konsep dasarmu sudah kuat."}
                {stage === "pretest" && submitted && !isCorrect && "Belum tepat—justru di sini serunya pretest."}
                {stage === "learn" && "Pahami alurnya, bukan hafal mati."}
                {stage === "posttest" && "Progres tercatat rapi di Rapor."}
              </p>
            </div>
          </div>

          <div
            className="flex items-center gap-2 border-t pt-3 text-xs font-medium"
            style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
          >
            {stage === "posttest" ? (
              <>
                <CheckCircle2 className="h-4 w-4 shrink-0" style={{ color: "var(--dr-forest)" }} />
                <span>Siap lanjut ke submateri berikutnya</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4 shrink-0" style={{ color: "var(--dr-terracotta)" }} />
                <span>Interaksi langsung • tanpa meninggalkan beranda</span>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
