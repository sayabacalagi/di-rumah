"use client";

import Link from "next/link";
import { useState } from "react";

interface NotificationItem {
  id: string;
  type: string;
  entity_id: string | null;
  payload: Record<string, string> | null;
  is_read: boolean;
  created_at: string;
}

function renderText(n: NotificationItem): { text: string; href: string } {
  const actor = n.payload?.senderHandle || n.payload?.actorHandle || "Sejawat";
  if (n.type === "message") {
    return {
      text: `${actor} mengirim pesan: "${n.payload?.preview ?? "Pesan baru"}"`,
      href: "/messages",
    };
  }
  if (n.type === "follow") {
    return { text: `${actor} mulai mengikutimu.`, href: `/u/${actor.replace(/^@/, "")}` };
  }
  if (n.type === "reply") {
    return { text: `${actor} membalas diskusimu.`, href: "/" };
  }
  if (n.type === "helpful_answer") {
    return { text: "Jawabanmu ditandai sebagai Helpful Answer.", href: "/" };
  }
  return { text: "Ada pembaruan baru di-rumah.", href: "/" };
}

export function NotificationsClient({ initialItems }: { initialItems: NotificationItem[] }) {
  const [items, setItems] = useState<NotificationItem[]>(initialItems);
  const unreadCount = items.filter((i) => !i.is_read).length;

  async function markAllRead() {
    const res = await fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ markAll: true }),
    });
    if (res.ok) {
      setItems((prev) => prev.map((i) => ({ ...i, is_read: true })));
    }
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold" style={{ color: "var(--dr-muted)" }}>
            {unreadCount} belum dibaca
          </span>
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="text-xs font-semibold hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Tandai semua dibaca
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Belum ada notifikasi.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Tenang, dunia kedokteran tidak akan selesai hari ini.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {items.map((n) => {
            const { text, href } = renderText(n);
            return (
              <Link
                key={n.id}
                href={href}
                className="block rounded-xl border p-4 transition-colors"
                style={{
                  borderColor: n.is_read ? "var(--dr-border)" : "var(--dr-forest)",
                  backgroundColor: n.is_read ? "var(--dr-surface)" : "var(--dr-surface-soft)",
                }}
              >
                <p className="text-sm">{text}</p>
                <p className="mt-1 text-[11px]" style={{ color: "var(--dr-muted)" }}>
                  {new Date(n.created_at).toLocaleString("id-ID", {
                    day: "numeric",
                    month: "short",
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </Link>
            );
          })}
        </div>
      )}
    </div>
  );
}
