import Link from "next/link";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

export default function NotFound() {
  return (
    <div
      className="mx-auto my-12 flex max-w-md flex-col items-center rounded-2xl border p-8 text-center"
      style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
    >
      <BrotyPortrait emotion="shocked" size={112} className="mb-4" />
      <p
        className="text-xs font-bold uppercase tracking-widest"
        style={{ color: "var(--dr-terracotta)" }}
      >
        404 · Tidak Ditemukan
      </p>
      <h1 className="font-editorial mt-2 text-2xl sm:text-3xl">Halaman ini tidak ada.</h1>
      <p className="mt-2 text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
        Halamannya nggak ketemu. Hilang bareng catatan kuliahku dari semester lalu kayaknya.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link
          href="/"
          className="rounded-xl px-4 py-2 text-xs font-semibold"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Kembali ke Beranda
        </Link>
        <Link
          href="/materi"
          className="rounded-xl border px-4 py-2 text-xs font-semibold"
          style={{ borderColor: "var(--dr-border)" }}
        >
          Jelajahi Materi
        </Link>
      </div>
    </div>
  );
}
