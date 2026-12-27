import type { Metadata } from "next";
import Link from "next/link";
import { NotificationsClient } from "@/components/notifications/NotificationsClient";
import { createClient } from "@/lib/supabase/server";
import { getPendingPosttestNotifications } from "@/lib/notifications/pending-posttest";

export const dynamic = "force-dynamic";


export const metadata: Metadata = {
  title: "Pengingat dari Seya",
  robots: { index: false, follow: false },
};

export default async function NotificationsPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div className="py-12 text-center">
        <h1 className="font-editorial text-3xl leading-tight sm:text-4xl">
          Masuk untuk melihat notifikasi.
        </h1>
        <p
          className="mx-auto mt-3 max-w-[46ch] text-sm leading-relaxed"
          style={{ color: "var(--dr-muted)" }}
        >
          Pembaruan dari komunitas, balasan diskusi, dan pesan langsung muncul di sini.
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

  const { data } = await supabase
    .from("notifications")
    .select("id, type, entity_id, payload, is_read, created_at")
    .eq("recipient_id", user.id)
    .order("created_at", { ascending: false })
    .limit(40);

  const pendingPosttests = await getPendingPosttestNotifications(supabase, user.id);

  return (
    <div className="mx-auto max-w-[620px] space-y-8">
      <h1 className="sr-only">Notifikasi</h1>
      <NotificationsClient initialItems={[...pendingPosttests, ...(data ?? [])]} />
    </div>
  );
}
