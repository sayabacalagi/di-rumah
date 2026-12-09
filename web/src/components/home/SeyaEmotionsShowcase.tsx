"use client";

import { useState } from "react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

const EMOTIONS = [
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
] as const;

export function SeyaEmotionsShowcase() {
  const [activeIndex, setActiveIndex] = useState(0);
  const current = EMOTIONS[activeIndex];

  return (
    <div className="flex flex-col items-center gap-6 text-center">
      {/* Frameless Apple-style spotlight stage */}
      <div className="relative flex items-center justify-center py-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute h-44 w-44 rounded-full blur-3xl opacity-35"
          style={{ backgroundColor: "var(--dr-sage)" }}
        />
        <div className="dr-seya-frameless relative transition-transform duration-500">
          <BrotyPortrait emotion={current.key} size={156} />
        </div>
      </div>

      {/* Emotion selector pills */}
      <div
        role="tablist"
        aria-label="Ekspresi Seya"
        className="flex flex-wrap items-center justify-center gap-1.5"
      >
        {EMOTIONS.map((item, idx) => {
          const active = idx === activeIndex;
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveIndex(idx)}
              className="rounded-full px-3.5 py-1.5 text-xs font-medium transition-all"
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
        className="max-w-[34ch] text-xs leading-relaxed sm:text-sm"
        style={{ color: "var(--dr-muted)" }}
      >
        {current.caption}
      </p>
    </div>
  );
}
