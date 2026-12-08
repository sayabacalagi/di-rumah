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
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="dr-meta-row dr-tabular">
          <span>{memberCount} sejawat bergabung</span>
        </p>

        {isLoggedIn && (
          <button
            type="button"
            disabled={loadingJoin}
            onClick={() => void toggleMembership()}
            className="rounded-xl px-4 py-2 text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-50 sm:text-sm"
            style={{
              backgroundColor: joined ? "var(--dr-surface-soft)" : "var(--dr-forest)",
              color: joined ? "var(--dr-forest)" : "var(--dr-on-primary)",
            }}
          >
            {joined ? "Keluar komunitas" : "Gabung komunitas"}
          </button>
        )}
      </div>

      {/* Satu composer utama dengan label aksesibel */}
      {joined && (
        <form onSubmit={submitPost} className="dr-card space-y-4 p-5 sm:p-6">
          <div className="space-y-1.5">
            <label
              htmlFor="community-post-content"
              className="block text-xs font-medium"
              style={{ color: "var(--dr-muted)" }}
            >
              Tulis diskusi
            </label>
            <textarea
              id="community-post-content"
              rows={3}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Mulai diskusi… (jaga privasi pasien)"
              className="w-full resize-none rounded-xl border p-3.5 text-sm leading-relaxed outline-none sm:text-[15px]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-ink)",
              }}
            />
          </div>

          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="space-y-1">
              <label
                htmlFor="community-identity-mode"
                className="block text-xs font-medium"
                style={{ color: "var(--dr-muted)" }}
              >
                Identitas
              </label>
              <select
                id="community-identity-mode"
                value={identityMode}
                onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
                className="rounded-xl border px-3 py-1.5 text-xs font-medium outline-none"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-paper)",
                  color: "var(--dr-ink)",
                }}
              >
                <option value="pseudonymous">as @handle</option>
                <option value="professional">Profesional</option>
                <option value="anonymous">Anonim</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={submitting || content.trim().length < 3}
              className="rounded-xl px-4 py-2 text-sm font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {submitting ? "Mengirim…" : "Kirim"}
            </button>
          </div>

          {error && (
            <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
          )}
        </form>
      )}

      {!joined && isLoggedIn && (
        <p
          className="dr-card p-5 text-sm"
          style={{ borderStyle: "dashed", color: "var(--dr-muted)" }}
        >
          Klik <strong style={{ color: "var(--dr-ink)" }}>Gabung komunitas</strong> di atas untuk
          ikut berdiskusi di ruang ini.
        </p>
      )}

      <div className="space-y-4">
        {posts.length === 0 ? (
          <div className="dr-card p-8 text-center" style={{ borderStyle: "dashed" }}>
            <p className="font-editorial text-xl">Belum ada diskusi di komunitas ini.</p>
            <p className="mt-1.5 text-sm" style={{ color: "var(--dr-muted)" }}>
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
