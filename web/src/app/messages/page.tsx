import Link from "next/link";
import { MessagesClient } from "@/components/messages/MessagesClient";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function MessagesPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return (
      <div
        className="rounded-2xl border p-8 text-center"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <h1 className="font-editorial text-2xl">Messages</h1>
        <p className="mt-2 text-sm" style={{ color: "var(--dr-muted)" }}>
          Masuk dengan @handle untuk berdiskusi langsung dengan sejawat.
        </p>
        <Link
          href="/auth"
          className="mt-4 inline-block rounded-xl px-5 py-2.5 text-sm font-semibold"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk ke di-rumah
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <header>
        <p className="text-xs font-bold tracking-widest uppercase" style={{ color: "var(--dr-terracotta)" }}>
          MESSAGES
        </p>
        <h1 className="font-editorial mt-1 text-3xl">Pesan Langsung</h1>
      </header>
      <MessagesClient currentUserId={user.id} />
    </div>
  );
}
