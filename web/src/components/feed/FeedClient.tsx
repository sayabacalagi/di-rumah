"use client";

import { useCallback, useState } from "react";
import type { CurrentUserProfile, FeedPost } from "@/types/social";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";

const TABS = [
  { id: "all", label: "Terbaru" },
  { id: "discussion", label: "Diskusi" },
  { id: "note", label: "Catatan" },
  { id: "achievement", label: "Pencapaian" },
  { id: "experience", label: "Cerita" },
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

  const fetchFeed = useCallback(
    async (tab: string, scope: string, before: string | null, append: boolean) => {
      setLoading(true);
      setInfoMsg("");
      try {
        const qs = new URLSearchParams({ type: tab, scope, limit: "15" });
        if (before) qs.set("before", before);
        const res = await fetch(`/api/posts?${qs.toString()}`);
        const data = await res.json();
        if (res.ok && data.ok) {
          setPosts((prev) => (append ? [...prev, ...(data.items ?? [])] : (data.items ?? [])));
          setCursor(data.nextCursor ?? null);
          if (data.info) setInfoMsg(data.info);
        }
      } finally {
        setLoading(false);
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
      {/* Tab garis bawah gaya X + Scope dropdown ringkas */}
      <div
        className="flex items-center justify-between gap-3 border-b"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div
          role="tablist"
          aria-label="Filter jenis feed"
          className="flex items-center gap-5 overflow-x-auto"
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
                className="relative shrink-0 pb-3 pt-1 text-sm transition-colors"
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

        <div className="shrink-0 pb-2">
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
            className="bg-transparent text-xs font-medium outline-none"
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
          className="border-b py-3 text-xs"
          style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
        >
          {infoMsg}
        </div>
      )}

      {/* Flat stream tanpa kartu ber-border */}
      {posts.length === 0 && !loading ? (
        <div className="py-16 text-center">
          <p className="font-editorial text-xl">Belum ada kiriman.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mulai percakapan pertama hari ini.
          </p>
        </div>
      ) : (
        <div>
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
            className="rounded-full border px-5 py-2 text-xs font-medium transition-opacity hover:opacity-80 disabled:opacity-50"
            style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
          >
            {loading ? "Memuat…" : "Muat sebelumnya"}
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
