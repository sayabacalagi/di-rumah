"use client";

import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

export default function GlobalError({ reset }: { reset: () => void }) {
  return (
    <div
      className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border p-8 text-center"
      style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
    >
      <BrotyPortrait emotion="dizzy" size={112} className="mb-4" />
      <p
        className="text-xs font-bold uppercase tracking-widest"
        style={{ color: "var(--dr-terracotta)" }}
      >
        Terjadi Kendala
      </p>
      <h1 className="font-editorial mt-2 text-2xl">Ada gangguan saat memuat halaman.</h1>
      <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
        Maaf, halamannya lagi nge-blank. Persis kayak aku pas ditanya dosen tiba-tiba. Progres belajarmu aman kok, coba muat ulang ya.
      </p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-xl px-5 py-2.5 text-xs font-semibold"
        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
      >
        Coba Lagi
      </button>
    </div>
  );
}
