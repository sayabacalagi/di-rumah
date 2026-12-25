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

function renderNotification(n: NotificationItem): {
  text: string;
  preview?: string;
  href: string;
} {
  const actor = n.payload?.senderHandle || n.payload?.actorHandle || "Sejawat";
  const preview = n.payload?.preview?.trim();

  if (n.type === "pending_posttest") {
    const title = n.payload?.title || "Modul belajar";
    const href = n.payload?.href || "/materi";
    return {
      text: `Posttest modul "${title}" belum dikerjakan.`,
      preview: preview || "Lanjutkan baca materi dan cek perkembanganmu lewat Posttest.",
      href,
    };
  }
  if (n.type === "message") {
    return {
      text: `${actor} mengirim pesan langsung.`,
      preview: preview || undefined,
      href: "/messages",
    };
  }
  if (n.type === "community_post" || n.type === "community") {
    const communityName = n.payload?.communityName || "komunitas";
    const slug = n.payload?.communitySlug;
    return {
      text: `${actor} memulai diskusi di ${communityName}.`,
      preview: preview || undefined,
      href: slug ? `/communities/${slug}` : "/communities",
    };
  }
  if (n.type === "reply") {
    return {
      text: `${actor} membalas komentarmu.`,
      preview: preview || undefined,
      href: "/feed",
    };
  }
  if (n.type === "comment") {
    return {
      text: `${actor} mengomentari kirimanmu.`,
      preview: preview || undefined,
      href: "/feed",
    };
  }
  if (n.type === "follow") {
    return {
      text: `${actor} mulai mengikutimu.`,
      href: `/u/${actor.replace(/^@+/, "")}`,
    };
  }
  if (n.type === "helpful_answer") {
    return {
      text: "Jawabanmu ditandai sebagai jawaban membantu.",
      href: "/feed",
    };
  }
  return { text: "Ada pembaruan baru di-rumah.", href: "/feed" };
}

function formatTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "baru saja";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m lalu`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j lalu`;
  return new Date(iso).toLocaleDateString("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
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

  function markOneRead(id: string) {
    if (id.startsWith("pending-posttest:")) return;
    setItems((prev) => prev.map((i) => (i.id === id ? { ...i, is_read: true } : i)));
    void fetch("/api/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id }),
    }).catch(() => {});
  }

  return (
    <div className="space-y-4">
      {unreadCount > 0 && (
        <div className="flex items-center justify-between text-xs">
          <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
            {unreadCount} belum dibaca
          </span>
          <button
            type="button"
            onClick={() => void markAllRead()}
            className="font-medium hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            Tandai semua dibaca
          </button>
        </div>
      )}

      {items.length === 0 ? (
        <div className="border-t py-14 text-center" style={{ borderColor: "var(--dr-divider)" }}>
          <p className="font-editorial text-xl">Belum ada notifikasi.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Pembaruan dari komunitas dan pesan langsung akan muncul di sini.
          </p>
        </div>
      ) : (
        <ul
          className="divide-y border-t"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          {items.map((n) => {
            const { text, preview, href } = renderNotification(n);
            return (
              <li key={n.id} style={{ borderColor: "var(--dr-divider)" }}>
                <Link
                  href={href}
                  onClick={() => {
                    if (!n.is_read) markOneRead(n.id);
                  }}
                  className="flex items-start gap-3 py-4 transition-opacity hover:opacity-80"
                >
                  <span
                    aria-hidden="true"
                    className="mt-2 h-2 w-2 shrink-0 rounded-full"
                    style={{
                      backgroundColor: n.is_read ? "transparent" : "var(--dr-terracotta)",
                    }}
                  />

                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className="text-sm leading-snug"
                      style={{
                        color: "var(--dr-ink)",
                        fontWeight: n.is_read ? 400 : 600,
                      }}
                    >
                      {text}
                    </p>
                    {preview && (
                      <p
                        className="line-clamp-2 text-xs leading-relaxed"
                        style={{ color: "var(--dr-muted)" }}
                      >
                        “{preview}”
                      </p>
                    )}
                    <p className="dr-tabular text-[11px]" style={{ color: "var(--dr-muted)" }}>
                      {formatTime(n.created_at)}
                    </p>
                  </div>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
