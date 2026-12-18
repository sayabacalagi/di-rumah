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
    caption: "Menyambut setiap kali kamu mampir belajar santai tanpa harus selalu merasa sempurna.",
  },
  {
    key: "thinking",
    label: "Berpikir",
    caption: "Menemani saat kamu menimbang jawaban Pretest atau membedah kasus klinis.",
  },
  {
    key: "explaining",
    label: "Menjelaskan",
    caption: "Membantu merangkai mekanisme fisiologi dan patofisiologi agar lebih runtut.",
  },
  {
    key: "determined",
    label: "Fokus Blok",
    caption: "Mode serius menghadapi ujian blok, Posttest, dan poin wajib kompetensi SKDI.",
  },
  {
    key: "encouraging",
    label: "Menyemangati",
    caption: "Hadir ketika materi terasa berat atau hasil latihan belum sesuai harapan.",
  },
  {
    key: "happy",
    label: "Senang",
    caption: "Ikut lega setiap kali satu konsep yang tadinya rumit akhirnya mulai jelas.",
  },
  {
    key: "celebrate",
    label: "Merayakan",
    caption: "Merayakan konsistensimu menyelesaikan Posttest dan naik level di Rapor.",
  },
  {
    key: "proud",
    label: "Percaya Diri",
    caption: "Bangga saat kamu berani maju ke stase klinik dan konsisten di papan peringkat.",
  },
  {
    key: "worried",
    label: "Gugup OSCE",
    caption: "Keringat dingin menanti bunyi bel stasiun berikutnya—alasan utama Seya rajin latihan bareng.",
  },
  {
    key: "shocked",
    label: "Terkejut",
    caption: "Kaget tiap ketemu red flags klinis, jebakan soal klasik, atau halaman yang hilang.",
  },
  {
    key: "dizzy",
    label: "Pusing",
    caption: "Mata berkunang-kunang waktu menghafal dosis farmakologi atau jaras saraf yang panjang.",
  },
  {
    key: "sleepy",
    label: "Jaga Malam",
    caption: "Masih belajar lewat jam 10 malam? Pelan-pelan saja, Seya temani—jangan lupa istirahat juga ya.",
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
