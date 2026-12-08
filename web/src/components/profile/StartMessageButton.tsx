"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { MessageSquare } from "lucide-react";

export function StartMessageButton({
  targetHandle,
  isLoggedIn,
}: {
  targetHandle: string;
  isLoggedIn: boolean;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  if (!isLoggedIn) {
    return (
      <Link
        href="/auth"
        className="inline-flex items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-80"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
          color: "var(--dr-ink)",
        }}
      >
        <MessageSquare className="h-3.5 w-3.5" />
        Kirim pesan
      </Link>
    );
  }

  async function handleStart() {
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/messages/conversations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ targetHandle }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Tidak dapat membuka pesan.");
        return;
      }
      router.push(`/messages?c=${encodeURIComponent(data.conversationId)}`);
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        type="button"
        disabled={loading}
        onClick={() => void handleStart()}
        className="inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
        style={{
          backgroundColor: "var(--dr-forest)",
          color: "var(--dr-on-primary)",
        }}
      >
        <MessageSquare className="h-3.5 w-3.5" />
        {loading ? "Membuka…" : "Kirim pesan"}
      </button>
      {error && <p className="text-[11px] text-red-700 dark:text-red-300">{error}</p>}
    </div>
  );
}
