import type { Metadata } from "next";
import { requireCompleteProfile } from "@/lib/auth/require-complete-profile";
import { NeverendingClient } from "@/components/neverending/NeverendingClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "NEVERENDING — Latihan Tanpa Batas",
  description: "Terus asah pemahaman klinis satu soal setiap kali bersama Seya di-rumah.",
};

export default async function NeverendingPage() {
  await requireCompleteProfile();
  return (
    <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10">
      <NeverendingClient />
    </main>
  );
}
