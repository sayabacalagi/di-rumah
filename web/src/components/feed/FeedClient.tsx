"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Loader2 } from "lucide-react";
import type { CurrentUserProfile, FeedPost } from "@/types/social";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";

const TABS = [
  { id: "all", label: "Semua" },
  { id: "community", label: "Komunitas" },
];

const SCOPES = [
  { id: "all", label: "Semua" },
  { id: "preklinik", label: "Preklinik" },
  { id: "koas", label: "Koas" },
  { id: "campus", label: "Satu kampus" },
];

export function FeedClient({
  initialPosts,
  initialCursor,
  currentUser,
}: {
  initialPosts: FeedPost[];
  initialCursor: string | null;
  currentUser: CurrentUserProfile | null;
}) {
  const [activeTab, setActiveTab] = useState("all");
  const [activeScope, setActiveScope] = useState("all");
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [infoMsg, setInfoMsg] = useState("");
  const [loading, setLoading] = useState(false);
  const [switching, setSwitching] = useState(false);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
    };
  }, []);

  const fetchFeed = useCallback(
    async (tab: string, scope: string, before: string | null, append: boolean) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      if (!append) setSwitching(true);
      setInfoMsg("");

      try {
        const qs = new URLSearchParams({ type: tab, scope, limit: "15" });
        if (before) qs.set("before", before);
        const res = await fetch(`/api/posts?${qs.toString()}`, {
          signal: controller.signal,
        });
        const data = await res.json();
        if (controller.signal.aborted) return;
        if (res.ok && data.ok) {
          setPosts((prev) => (append ? [...prev, ...(data.items ?? [])] : (data.items ?? [])));
          setCursor(data.nextCursor ?? null);
          if (data.info) setInfoMsg(data.info);
        }
      } catch (err) {
        if ((err as { name?: string })?.name === "AbortError") return;
        setInfoMsg("Koneksi terganggu. Coba muat ulang sebentar lagi.");
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
          setSwitching(false);
        }
      }
    },
    []
  );

  async function handleDelete(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div>
      {/* Tab garis bawah + Scope dropdown aktif di mobile & desktop */}
      <div
        className="flex items-center justify-between gap-2 border-b"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div
          role="tablist"
          aria-label="Filter jenis feed"
          className="flex items-center gap-4 overflow-x-auto sm:gap-6"
        >
          {TABS.map((t) => {
            const active = activeTab === t.id;
            return (
              <button
                key={t.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setActiveTab(t.id);
                  void fetchFeed(t.id, activeScope, null, false);
                }}
                className="relative inline-flex min-h-[44px] shrink-0 items-center px-1 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                style={{
                  color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                  fontWeight: active ? 600 : 500,
                }}
              >
                {t.label}
                {active && (
                  <span
                    className="absolute inset-x-0 bottom-0 h-[2px] rounded-full"
                    style={{ backgroundColor: "var(--dr-forest)" }}
                  />
                )}
              </button>
            );
          })}
        </div>

        <div className="shrink-0">
          <label htmlFor="feed-scope-select" className="sr-only">
            Ruang lingkup feed
          </label>
          <select
            id="feed-scope-select"
            value={activeScope}
            onChange={(e) => {
              const next = e.target.value;
              setActiveScope(next);
              void fetchFeed(activeTab, next, null, false);
            }}
            className="min-h-[44px] cursor-pointer rounded-lg bg-transparent px-2 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[36px]"
            style={{ color: "var(--dr-muted)" }}
          >
            {SCOPES.map((sc) => (
              <option key={sc.id} value={sc.id}>
                {sc.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Inline Composer menyatu dengan timeline */}
      <PostComposer
        user={currentUser}
        onCreated={(newPost) => {
          setPosts((prev) => [newPost, ...prev]);
        }}
      />

      {infoMsg && (
        <div
          role="status"
          aria-live="polite"
          className="border-b py-3 text-xs"
          style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
        >
          {infoMsg}
        </div>
      )}

      {/* Flat stream dengan dimming lembut saat ganti tab/scope */}
      {posts.length === 0 && !loading ? (
        <div className="py-16 text-center">
          <p className="font-editorial text-xl">Belum ada kiriman.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mulai percakapan pertama hari ini.
          </p>
        </div>
      ) : (
        <div
          aria-busy={switching}
          className={`dr-stagger transition-opacity duration-200 motion-reduce:transition-none ${
            switching ? "pointer-events-none opacity-55" : "opacity-100"
          }`}
        >
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <div className="py-8 text-center">
        {cursor ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchFeed(activeTab, activeScope, cursor, true)}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full border px-5 text-xs font-medium transition-all hover:opacity-80 active:scale-[0.98] disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
            style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
          >
            {loading && (
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{loading ? "Memuat…" : "Muat sebelumnya"}</span>
          </button>
        ) : (
          posts.length > 0 && (
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Semua kiriman sudah ditampilkan.
            </p>
          )
        )}
      </div>
    </div>
  );
}
