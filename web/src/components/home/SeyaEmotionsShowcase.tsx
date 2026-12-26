"use client";

import { useState, useSyncExternalStore } from "react";
import { BrotyPortrait, type BrotyEmotion } from "@/components/broty/BrotyPortrait";

const EMOTIONS: ReadonlyArray<{
  key: BrotyEmotion;
  label: string;
  caption: string;
}> = [
  {
    key: "calm",
    label: "Ramah",
    caption: "Mampir baca satu submateri dulu juga sudah cukup. Aku biasanya mulai dari situ.",
  },
  {
    key: "thinking",
    label: "Berpikir",
    caption: "Lagi mikir keras antara opsi B atau D. Diagnosis bandingnya tipis banget.",
  },
  {
    key: "explaining",
    label: "Menjelaskan",
    caption: "Merunut ulang mekanisme fisiologi biar nyangkut, soalnya hafalanku gampang bocor.",
  },
  {
    key: "determined",
    label: "Fokus Blok",
    caption: "Mode serius nyicil blok, Posttest, dan poin wajib SKDI sebelum mepet ujian.",
  },
  {
    key: "encouraging",
    label: "Menyemangati",
    caption: "Kemarin aku salah di soal yang sama dua kali. Rasanya pengen tutup laptop. Tapi ya sudahlah, tarik napas dulu, ulang lagi nanti.",
  },
  {
    key: "happy",
    label: "Senang",
    caption: "Lega akhirnya satu konsep patofisiologi yang dari kemarin muter-muter mulai masuk akal, seya~",
  },
  {
    key: "celebrate",
    label: "Merayakan",
    caption: "Satu Posttest kelar. Progres di Rapor ikut naik, lumayan buat bukti hari ini jalan.",
  },
  {
    key: "proud",
    label: "Percaya Diri",
    caption: "Persiapanmu kelihatan rapi. Aku ikut tenang lihatnya.",
  },
  {
    key: "worried",
    label: "Gugup OSCE",
    caption: "Tiap dengar bunyi timer OSCE, hafalan anamnesisku minta izin pulang, seya~",
  },
  {
    key: "shocked",
    label: "Terkejut",
    caption: "Baru sadar di soal tadi ada red flag-nya. Untung ini baru latihan, bukan pasien beneran.",
  },
  {
    key: "dizzy",
    label: "Pusing",
    caption: "Baru hafal satu golongan antibiotik, nama obat di blok kemarin malah ikut ke-overwrite.",
  },
  {
    key: "sleepy",
    label: "Jaga Malam",
    caption: "Udah lewat jam 10 malam. Aku tadi niat baca 10 menit, malah ketiduran di paragraf patofisiologi. Jangan lupa istirahat, seya~",
  },
];

const SLEEPY_INDEX = 11;
const noopSubscribe = () => () => {};
const getIsLateNightClient = () => {
  const h = new Date().getHours();
  return h >= 22 || h < 5;
};
const getIsLateNightServer = () => false;

export function SeyaEmotionsShowcase() {
  const isLateNight = useSyncExternalStore(
    noopSubscribe,
    getIsLateNightClient,
    getIsLateNightServer
  );
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const activeIndex = selectedIndex ?? (isLateNight ? SLEEPY_INDEX : 1);
  const current = EMOTIONS[activeIndex];

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      {isLateNight && activeIndex === SLEEPY_INDEX && (
        <p
          className="rounded-full border px-3.5 py-1 text-xs font-medium"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface-soft)",
            color: "var(--dr-muted)",
          }}
        >
          Mode Jaga Malam aktif · Semangat belajarnya, jangan lupa tidur
        </p>
      )}

      {/* Frameless Apple-style spotlight stage */}
      <div className="relative flex items-center justify-center py-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-44 w-44 rounded-full opacity-35 blur-3xl"
          style={{ backgroundColor: "var(--dr-sage)" }}
        />
        <div className="dr-seya-frameless relative transition-transform duration-500">
          <BrotyPortrait emotion={current.key} size={156} />
        </div>
      </div>

      {/* Emotion selector pills (semua 12 ekspresi) */}
      <div
        role="tablist"
        aria-label="12 Ekspresi Seya"
        className="flex max-w-xl flex-wrap items-center justify-center gap-1.5"
      >
        {EMOTIONS.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setSelectedIndex(idx)}
              className="rounded-full px-3 py-1.5 text-xs font-medium transition-all"
              style={{
                backgroundColor: active ? "var(--dr-forest)" : "var(--dr-surface-soft)",
                color: active ? "var(--dr-on-primary)" : "var(--dr-muted)",
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>

      <p
        className="max-w-[38ch] text-xs leading-relaxed sm:text-sm"
        style={{ color: "var(--dr-muted)" }}
      >
        {current.caption}
      </p>
    </div>
  );
}
