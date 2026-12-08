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
          className="mt-6 inline-block rounded-full px-6 py-2.5 text-sm font-medium transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk atau buat akun
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <header className="pt-4 sm:pt-8">
        <h1 className="font-editorial text-4xl leading-[1.1] tracking-tight sm:text-5xl">
          Pesan
        </h1>
      </header>
      <MessagesClient currentUserId={user.id} />
    </div>
  );
}
