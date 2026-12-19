import type { Metadata } from "next";
import { ComingSoonSeyaCard } from "@/components/materi/ComingSoonSeyaCard";

export const metadata: Metadata = {
  title: "Toko Poin · Dalam Tahap Pembangunan",
};

export default function TokoPage() {
  return (
    <div className="dr-reveal mx-auto max-w-2xl py-8">
      <ComingSoonSeyaCard
        title="Toko Poin"
        backHref="/materi"
        backLabel="Kembali ke Materi"
      />
    </div>
  );
}
