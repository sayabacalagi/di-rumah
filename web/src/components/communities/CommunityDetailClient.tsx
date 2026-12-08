"use client";

import { useState } from "react";
import { PostCard } from "@/components/feed/PostCard";
import type { FeedPost, IdentityMode } from "@/types/social";

export function CommunityDetailClient({
  slug,
  initialJoined,
  initialMemberCount,
  initialPosts,
  isLoggedIn,
}: {
  slug: string;
  initialJoined: boolean;
  initialMemberCount: number;
  initialPosts: FeedPost[];
  isLoggedIn: boolean;
}) {
  const [joined, setJoined] = useState(initialJoined);
  const [memberCount, setMemberCount] = useState(initialMemberCount);
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [content, setContent] = useState("");
  const [identityMode, setIdentityMode] = useState<IdentityMode>("pseudonymous");
  const [loadingJoin, setLoadingJoin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  async function toggleMembership() {
    setLoadingJoin(true);
    setError("");
    try {
      const res = await fetch(`/api/communities/${slug}/membership`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal memperbarui keanggotaan.");
        return;
      }
      const next = Boolean(data.joined);
      setJoined(next);
      setMemberCount((c) => Math.max(0, c + (next ? 1 : -1)));
    } finally {
      setLoadingJoin(false);
    }
  }

  async function submitPost(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 3) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/communities/${slug}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, identityMode, postType: "discussion" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim diskusi.");
        return;
      }
      if (data.post) setPosts((prev) => [data.post, ...prev]);
      setContent("");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDelete(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs font-semibold" style={{ color: "var(--dr-muted)" }}>
          {memberCount} sejawat bergabung
        </span>

        {isLoggedIn && (
          <button
            type="button"
            disabled={loadingJoin}
            onClick={() => void toggleMembership()}
            className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
            style={{
              backgroundColor: joined ? "var(--dr-surface-soft)" : "var(--dr-forest)",
              color: joined ? "var(--dr-forest)" : "var(--dr-on-primary)",
            }}
          >
            {joined ? "Anggota (Keluar)" : "Gabung Komunitas"}
          </button>
        )}
      </div>

      {joined && (
        <form
          onSubmit={submitPost}
          className="space-y-3 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <textarea
            rows={3}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Mulai diskusi di komunitas ini... (jaga privasi pasien)"
            className="w-full resize-none rounded-xl border p-3 text-sm outline-none"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          />
          <div className="flex flex-wrap items-center justify-between gap-2">
            <select
              value={identityMode}
              onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
              className="rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            >
              <option value="pseudonymous">as @handle</option>
              <option value="professional">Profesional</option>
              <option value="anonymous">Mode Anonim</option>
            </select>
            <button
              type="submit"
              disabled={submitting || content.trim().length < 3}
              className="rounded-xl px-4 py-2 text-xs font-semibold disabled:opacity-50"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {submitting ? "Mengirim..." : "Kirim Diskusi"}
            </button>
          </div>
          {error && <p className="text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>}
        </form>
      )}

      {!joined && isLoggedIn && (
        <p className="rounded-xl border border-dashed p-4 text-xs" style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}>
          Klik <strong>Gabung Komunitas</strong> di atas untuk ikut berdiskusi di ruang ini.
        </p>
      )}

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div
            className="rounded-2xl border border-dashed p-8 text-center"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <p className="font-editorial text-xl">Belum ada diskusi di komunitas ini.</p>
            <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
              Jadilah sejawat pertama yang membuka topik belajar di sini.
            </p>
          </div>
        ) : (
          posts.map((p) => <PostCard key={p.id} post={p} onDelete={handleDelete} />)
        )}
      </div>
    </div>
  );
}
