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
    <div className="mx-auto max-w-[620px]">
      {/* Baris status keanggotaan */}
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b pb-4"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <p className="dr-meta-row dr-tabular">
          <span>{memberCount} sejawat bergabung</span>
        </p>

        {isLoggedIn && (
          <button
            type="button"
            disabled={loadingJoin}
            onClick={() => void toggleMembership()}
            className="rounded-full px-4 py-1.5 text-xs font-medium transition-opacity hover:opacity-90 disabled:opacity-50"
            style={{
              backgroundColor: joined ? "var(--dr-surface-soft)" : "var(--dr-forest)",
              color: joined ? "var(--dr-forest)" : "var(--dr-on-primary)",
            }}
          >
            {joined ? "Keluar" : "Gabung"}
          </button>
        )}
      </div>

      {/* Inline composer menyatu dengan timeline */}
      {joined && (
        <form
          onSubmit={submitPost}
          className="space-y-2.5 border-b py-4"
          style={{ borderColor: "var(--dr-divider)" }}
        >
          <label htmlFor="community-post-content" className="sr-only">
            Tulis diskusi
          </label>
          <textarea
            id="community-post-content"
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Mulai diskusi… (tanpa data identitas pasien)"
            className="w-full resize-none bg-transparent py-1 text-[15px] leading-relaxed outline-none placeholder:opacity-60"
            style={{ color: "var(--dr-ink)" }}
          />

          {error && (
            <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
          )}

          <div className="flex items-center justify-between gap-3">
            <label htmlFor="community-identity-mode" className="sr-only">
              Mode identitas
            </label>
            <select
              id="community-identity-mode"
              value={identityMode}
              onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
              className="bg-transparent text-xs font-medium outline-none"
              style={{ color: "var(--dr-muted)" }}
            >
              <option value="pseudonymous">as @handle</option>
              <option value="professional">Profesional</option>
              <option value="anonymous">Anonim</option>
            </select>

            <button
              type="submit"
              disabled={submitting || content.trim().length < 3}
              className="rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-40"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {submitting ? "Mengirim…" : "Kirim"}
            </button>
          </div>
        </form>
      )}

      {!joined && isLoggedIn && (
        <p
          className="border-b py-4 text-xs"
          style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
        >
          Gabung komunitas untuk mulai berdiskusi di ruang ini.
        </p>
      )}

      {/* Flat stream diskusi */}
      {posts.length === 0 ? (
        <div className="py-16 text-center">
          <p className="font-editorial text-xl">Belum ada diskusi.</p>
          <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
            Mulai topik pertama di komunitas ini.
          </p>
        </div>
      ) : (
        <div>
          {posts.map((p) => (
            <PostCard key={p.id} post={p} onDelete={handleDelete} />
          ))}
        </div>
      )}
    </div>
  );
}
