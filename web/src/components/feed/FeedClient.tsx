"use client";

import { useCallback, useState } from "react";
import type { CurrentUserProfile, FeedPost } from "@/types/social";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";

const TABS = [
  { id: "all", label: "Terbaru" },
  { id: "discussion", label: "Diskusi" },
  { id: "note", label: "Catatan Mini" },
  { id: "experience", label: "Cerita" },
  { id: "achievement", label: "Pencapaian" },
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
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [cursor, setCursor] = useState<string | null>(initialCursor);
  const [loading, setLoading] = useState(false);

  const fetchFeed = useCallback(async (tab: string, before: string | null, append: boolean) => {
    setLoading(true);
    try {
      const qs = new URLSearchParams({ type: tab, limit: "15" });
      if (before) qs.set("before", before);
      const res = await fetch(`/api/posts?${qs.toString()}`);
      const data = await res.json();
      if (res.ok && data.ok) {
        setPosts((prev) => (append ? [...prev, ...(data.items ?? [])] : (data.items ?? [])));
        setCursor(data.nextCursor ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  async function handleDelete(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) {
      setPosts((prev) => prev.filter((p) => p.id !== id));
    }
  }

  return (
    <div className="space-y-5">
      <PostComposer
        user={currentUser}
        onCreated={(newPost) => {
          setPosts((prev) => [newPost, ...prev]);
        }}
      />

      <div
        className="flex gap-1.5 overflow-x-auto border-b pb-3"
        style={{ borderColor: "var(--dr-border)" }}
      >
        {TABS.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => {
              setActiveTab(t.id);
              void fetchFeed(t.id, null, false);
            }}
            className="shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: activeTab === t.id ? "var(--dr-forest)" : "var(--dr-surface)",
              color: activeTab === t.id ? "var(--dr-on-primary)" : "var(--dr-muted)",
            }}
          >
            {t.label}
          </button>
        ))}
      </div>

      {posts.length === 0 && !loading ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Sepertinya masih sepi di sini.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mau mulai percakapan pertama atau bagikan catatan belajarmu hari ini?
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {posts.map((post) => (
            <PostCard key={post.id} post={post} onDelete={handleDelete} />
          ))}
        </div>
      )}

      <div className="py-4 text-center">
        {cursor ? (
          <button
            type="button"
            disabled={loading}
            onClick={() => void fetchFeed(activeTab, cursor, true)}
            className="rounded-xl border px-4 py-2 text-xs font-semibold disabled:opacity-50"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            {loading ? "Memuat..." : "Muat postingan sebelumnya"}
          </button>
        ) : (
          posts.length > 0 && (
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Kamu sudah membaca semuanya. Tenang, dunia kedokteran tidak akan selesai hari ini.
            </p>
          )
        )}
      </div>
    </div>
  );
}
