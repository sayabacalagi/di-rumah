import type { Metadata } from "next";
import Link from "next/link";
import { MessagesClient } from "@/components/messages/MessagesClient";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";


export const metadata: Metadata = {
  title: "Pesan sejawat",
  robots: { index: false, follow: false },
};

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
          Masuk untuk membuka pesan.
        </h1>
        <p
          className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          Diskusi langsung antar sejawat tersimpan aman di akunmu.
        </p>
        <Link
          href="/auth"
          className="mt-6 inline-flex min-h-[44px] items-center justify-center rounded-full px-6 text-sm font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[40px]"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk atau buat akun
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <h1 className="sr-only">Pesan</h1>
      <MessagesClient currentUserId={user.id} />
    </div>
  );
}
