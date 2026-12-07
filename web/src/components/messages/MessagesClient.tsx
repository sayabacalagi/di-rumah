"use client";

import { useCallback, useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

interface ConversationSummary {
  id: string;
  is_group: boolean;
  title: string;
  peerHandle: string | null;
  updated_at: string;
}

interface ChatMessage {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
}

export function MessagesClient({ currentUserId }: { currentUserId: string }) {
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [targetHandle, setTargetHandle] = useState("");
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);

  const loadConversations = useCallback(async () => {
    const res = await fetch("/api/messages/conversations");
    const data = await res.json();
    if (res.ok && data.ok) {
      const list = (data.items ?? []) as ConversationSummary[];
      setConversations(list);
      setActiveId((prev) => prev ?? list[0]?.id ?? null);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    fetch("/api/messages/conversations")
      .then((res) => res.json())
      .then((data) => {
        if (!mounted || !data.ok) return;
        const list = (data.items ?? []) as ConversationSummary[];
        setConversations(list);
        setActiveId((prev) => prev ?? list[0]?.id ?? null);
      })
      .catch(() => {});

    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let mounted = true;

    fetch(`/api/messages/${activeId}`)
      .then((r) => r.json())
      .then((data) => {
        if (mounted && data.ok) {
          setMessages(data.items ?? []);
        }
      })
      .catch(() => {});

    const supabase = createClient();
    const channel = supabase
      .channel(`dm-${activeId}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `conversation_id=eq.${activeId}`,
        },
        (payload) => {
          const incoming = payload.new as ChatMessage;
          setMessages((prev) =>
            prev.some((m) => m.id === incoming.id) ? prev : [...prev, incoming]
          );
        }
      )
      .subscribe();

    return () => {
      mounted = false;
      void supabase.removeChannel(channel);
    };
  }, [activeId]);

  async function startDm(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!targetHandle.trim()) return;
    const res = await fetch("/api/messages/conversations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ targetHandle }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setError(data.error || "Gagal memulai percakapan.");
      return;
    }
    setTargetHandle("");
    await loadConversations();
    setActiveId(data.conversationId);
  }

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault();
    if (!activeId || !draft.trim()) return;
    setSending(true);
    setError("");
    try {
      const res = await fetch(`/api/messages/${activeId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: draft }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim pesan.");
        return;
      }
      if (data.message) {
        setMessages((prev) =>
          prev.some((m) => m.id === data.message.id) ? prev : [...prev, data.message]
        );
      }
      setDraft("");
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="space-y-4">
      <form onSubmit={startDm} className="flex gap-2">
        <input
          type="text"
          value={targetHandle}
          onChange={(e) => setTargetHandle(e.target.value)}
          placeholder="Mulai chat baru dengan @handle sejawat..."
          className="flex-1 rounded-xl border px-3.5 py-2 text-sm outline-none"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        />
        <button
          type="submit"
          className="rounded-xl px-4 py-2 text-xs font-semibold"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Mulai DM
        </button>
      </form>

      {error && <p className="text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>}

      <div
        className="grid min-h-[420px] grid-cols-1 overflow-hidden rounded-2xl border md:grid-cols-3"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <aside className="border-b p-3 md:border-r md:border-b-0" style={{ borderColor: "var(--dr-border)" }}>
          <p className="mb-2 px-2 text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dr-muted)" }}>
            Percakapan
          </p>
          {conversations.length === 0 ? (
            <p className="px-2 text-xs" style={{ color: "var(--dr-muted)" }}>
              Belum ada percakapan. Masukkan @handle di atas untuk mulai bertukar pesan.
            </p>
          ) : (
            <div className="space-y-1">
              {conversations.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setActiveId(c.id)}
                  className="w-full rounded-xl px-3 py-2.5 text-left transition-colors"
                  style={{
                    backgroundColor: activeId === c.id ? "var(--dr-surface-soft)" : "transparent",
                  }}
                >
                  <p className="truncate text-sm font-bold">{c.title}</p>
                  {c.peerHandle && (
                    <p className="truncate text-xs" style={{ color: "var(--dr-muted)" }}>
                      {c.peerHandle}
                    </p>
                  )}
                </button>
              ))}
            </div>
          )}
        </aside>

        <div className="flex flex-col md:col-span-2">
          <div className="flex-1 space-y-2.5 overflow-y-auto p-4">
            {!activeId ? (
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Pilih percakapan di sebelah kiri untuk membaca pesan.
              </p>
            ) : messages.length === 0 ? (
              <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                Belum ada pesan. Sapa sejawatmu di bawah.
              </p>
            ) : (
              messages.map((m) => {
                const isMine = m.sender_id === currentUserId;
                return (
                  <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                    <div
                      className="max-w-[80%] rounded-2xl px-3.5 py-2 text-sm leading-relaxed"
                      style={{
                        backgroundColor: isMine ? "var(--dr-forest)" : "var(--dr-surface-soft)",
                        color: isMine ? "var(--dr-on-primary)" : "var(--dr-ink)",
                      }}
                    >
                      <p className="whitespace-pre-wrap">{m.content}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>

          {activeId && (
            <form
              onSubmit={sendMessage}
              className="flex gap-2 border-t p-3"
              style={{ borderColor: "var(--dr-border)" }}
            >
              <input
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis pesan..."
                className="flex-1 rounded-xl border px-3 py-2 text-sm outline-none"
                style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                Kirim
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
