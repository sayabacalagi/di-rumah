"use client";

import { useCallback, useState } from "react";
import type { CurrentUserProfile, FeedPost } from "@/types/social";
import { PostCard } from "./PostCard";
import { PostComposer } from "./PostComposer";

const TABS = [
  { id: "all", label: "Terbaru" },
  { id: "achievement", label: "Pencapaian" },
  { id: "discussion", label: "Diskusi" },
  { id: "note", label: "Catatan Mini" },
  { id: "experience", label: "Cerita" },
];

const SCOPES = [
  { id: "all", label: "Semua Sejawat" },
  { id: "preklinik", label: "Preklinik" },
  { id: "koas", label: "Klinik / Koas" },
  { id: "campus", label: "Satu Kampus" },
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
    <div className="space-y-5">
      <PostComposer
        user={currentUser}
        onCreated={(newPost) => {
          setPosts((prev) => [newPost, ...prev]);
        }}
      />

      <div className="space-y-2.5 border-b pb-3" style={{ borderColor: "var(--dr-border)" }}>
        <div className="flex gap-1.5 overflow-x-auto">
          {TABS.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setActiveTab(t.id);
                void fetchFeed(t.id, activeScope, null, false);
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

        <div className="flex flex-wrap items-center gap-1.5">
          <span className="mr-1 text-[11px] font-semibold" style={{ color: "var(--dr-muted)" }}>
            Ruang lingkup:
          </span>
          {SCOPES.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                setActiveScope(sc.id);
                void fetchFeed(activeTab, sc.id, null, false);
              }}
              className="rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors"
              style={{
                borderColor: activeScope === sc.id ? "var(--dr-terracotta)" : "var(--dr-border)",
                backgroundColor:
                  activeScope === sc.id ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                color: activeScope === sc.id ? "var(--dr-ink)" : "var(--dr-muted)",
              }}
            >
              {sc.label}
            </button>
          ))}
        </div>
      </div>

      {infoMsg && (
        <div
          className="rounded-xl border px-4 py-3 text-xs"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface-soft)",
            color: "var(--dr-ink)",
          }}
        >
          {infoMsg}
        </div>
      )}

      {posts.length === 0 && !loading ? (
        <div
          className="rounded-2xl border border-dashed p-8 text-center"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <p className="font-editorial text-xl">Sepertinya masih sepi di sini.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mau mulai percakapan pertama atau bagikan pencapaian Posttest-mu hari ini?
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
            onClick={() => void fetchFeed(activeTab, activeScope, cursor, true)}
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
