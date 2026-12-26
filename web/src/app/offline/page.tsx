import type { Metadata } from "next";
import Link from "next/link";
import { ReloadButton } from "./ReloadButton";

export const metadata: Metadata = {
  title: "Lagi offline sebentar",
  robots: { index: false, follow: false },
};

export default function OfflinePage() {
  return (
    <div className="mx-auto max-w-lg py-16 text-center space-y-6">
      <p className="dr-eyebrow">Koneksi Terputus</p>
      <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
        Sinyal sedang hilang sebentar.
      </h1>
      <p className="text-sm leading-relaxed sm:text-base" style={{ color: "var(--dr-muted)" }}>
        Halaman ini belum tersimpan di perangkatmu. Materi yang baru saja kamu buka sebelumnya
        tetap bisa diakses saat offline, atau coba muat ulang begitu sinyal kembali.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
        <ReloadButton />
        <Link
          href="/materi"
          className="dr-btn-secondary rounded-full px-5 py-2.5 text-sm font-medium"
        >
          Ke Katalog Materi
        </Link>
      </div>
    </div>
  );
}
