import type { Metadata } from "next";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";
import { NeverendingClient } from "@/components/neverending/NeverendingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Neverending · Latihan Soal Acak",
  description: "Latihan soal klinis acak lintas materi bareng Seya dengan jadwal ulang otomatis.",
};

export default async function NeverendingPage() {
  await requireCompleteProfile();
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <NeverendingClient />
    </main>
  );
}
