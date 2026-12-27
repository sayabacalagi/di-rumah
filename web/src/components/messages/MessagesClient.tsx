"use client";

import { useCallback, useEffect, useRef, useState } from "react";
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
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadConversations = useCallback(async (signal?: AbortSignal) => {
    const res = await fetch("/api/messages/conversations", { signal });
    const data = await res.json();
    if (res.ok && data.ok) {
      const list = (data.items ?? []) as ConversationSummary[];
      setConversations(list);
      const fromUrl = typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("c") : null;
        setActiveId((prev) => prev ?? (fromUrl && list.some((x) => x.id === fromUrl) ? fromUrl : list[0]?.id ?? null));
    }
  }, []);

  useEffect(() => {
    const ac = new AbortController();
    fetch("/api/messages/conversations", { signal: ac.signal })
      .then((res) => res.json())
      .then((data) => {
        if (ac.signal.aborted || !data.ok) return;
        const list = (data.items ?? []) as ConversationSummary[];
        setConversations(list);
        const fromUrl =
          typeof window !== "undefined"
            ? new URLSearchParams(window.location.search).get("c")
            : null;
        setActiveId(
          (prev) =>
            prev ??
            (fromUrl && list.some((x) => x.id === fromUrl)
              ? fromUrl
              : list[0]?.id ?? null)
        );
      })
      .catch((err) => {
        if ((err as { name?: string })?.name !== "AbortError") {
          setError("Gagal memuat daftar percakapan.");
        }
      });
    return () => ac.abort();
  }, []);

  useEffect(() => {
    if (!activeId) return;
    let mounted = true;

    const ac = new AbortController();
    fetch(`/api/messages/${activeId}`, { signal: ac.signal })
      .then((r) => r.json())
      .then((data) => {
        if (mounted && !ac.signal.aborted && data.ok) {
          setMessages(data.items ?? []);
        }
      })
      .catch((err) => {
        if ((err as { name?: string })?.name !== "AbortError") {
          setError("Gagal memuat riwayat pesan.");
        }
      });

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
      ac.abort();
      void supabase.removeChannel(channel);
    };
  }, [activeId]);

  useEffect(() => {
    const reduceMotion =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    bottomRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "nearest",
    });
  }, [messages.length]);

  async function startDm(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!targetHandle.trim()) return;
    try {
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
    } catch {
      setError("Koneksi bermasalah saat memulai percakapan.");
    }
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

  const activeConv = conversations.find((c) => c.id === activeId) ?? null;

  return (
    <div className="space-y-6">
      {/* Mulai percakapan baru */}
      <form onSubmit={startDm} className="flex max-w-md items-center gap-2">
        <label htmlFor="dm-target-handle" className="sr-only">
          Masukkan @handle sejawat untuk memulai pesan
        </label>
        <input
          id="dm-target-handle"
          type="text"
          value={targetHandle}
          onChange={(e) => setTargetHandle(e.target.value)}
          placeholder="Mulai pesan dengan @handle…"
          className="flex-1 rounded-full border px-4 py-2 text-sm outline-none transition-colors focus:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
            color: "var(--dr-ink)",
          }}
        />
        <button
          type="submit"
          className="rounded-full px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Mulai
        </button>
      </form>

      {error && (
        <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
      )}

      {/* Dua kolom datar beralas garis tipis */}
      <div
        className="grid min-h-[460px] grid-cols-1 border-t md:grid-cols-3"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <aside
          className="border-b py-4 md:border-r md:border-b-0 md:pr-5"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          <p className="mb-3 text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
            Percakapan
          </p>

          {conversations.length === 0 ? (
            <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
              Belum ada percakapan. Masukkan @handle di atas untuk mulai berkirim pesan.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((c) => {
                const active = activeId === c.id;
                return (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => setActiveId(c.id)}
                      className="w-full rounded-xl px-3 py-2.5 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                      style={{
                        backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                      }}
                    >
                      <p
                        className="truncate text-sm"
                        style={{
                          color: "var(--dr-ink)",
                          fontWeight: active ? 600 : 500,
                        }}
                      >
                        {c.title}
                      </p>
                      {c.peerHandle && (
                        <p className="truncate text-xs" style={{ color: "var(--dr-muted)" }}>
                          @{c.peerHandle.replace(/^@+/, "")}
                        </p>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </aside>

        <div className="flex flex-col md:col-span-2 md:pl-6">
          {activeConv && (
            <div
              className="flex items-baseline justify-between gap-2 border-b py-3.5"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <p className="text-sm font-semibold">{activeConv.title}</p>
              {activeConv.peerHandle && (
                <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                  @{activeConv.peerHandle.replace(/^@+/, "")}
                </span>
              )}
            </div>
          )}

          <div className="flex-1 space-y-2.5 overflow-y-auto py-5">
            {!activeId ? (
              <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
                Pilih percakapan untuk membaca pesan.
              </p>
            ) : messages.length === 0 ? (
              <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
                Belum ada pesan. Sapa sejawatmu di bawah.
              </p>
            ) : (
              messages.map((m) => {
                const isMine = m.sender_id === currentUserId;
                return (
                  <div key={m.id} className={`flex ${isMine ? "justify-end" : "justify-start"}`}>
                    <div
                      className="max-w-[80%] rounded-2xl px-4 py-2 text-sm leading-relaxed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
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
            <div ref={bottomRef} />
          </div>

          {activeId && (
            <form
              onSubmit={sendMessage}
              className="flex items-center gap-2 border-t pt-3.5"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <label htmlFor="dm-message-input" className="sr-only">
                Tulis pesan
              </label>
              <input
                id="dm-message-input"
                type="text"
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                placeholder="Tulis pesan…"
                className="flex-1 rounded-full border px-4 py-2 text-sm outline-none transition-colors focus:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
              />
              <button
                type="submit"
                disabled={sending || !draft.trim()}
                className="rounded-full px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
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
