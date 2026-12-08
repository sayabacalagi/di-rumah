"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Award, BookMarked } from "lucide-react";
import type { IdentityMode } from "@/types/social";

interface FeedComment {
  id: string;
  post_id: string;
  parent_comment_id: string | null;
  public_author_id: string | null;
  author_display_name: string;
  author_handle: string | null;
  identity_mode: IdentityMode;
  is_anonymous: boolean;
  is_owner: boolean;
  content: string;
  reference_meta: { source?: string } | null;
  is_helpful: boolean;
  created_at: string;
}

export function CommentThread({
  postId,
  isPostOwner,
  onCommentAdded,
}: {
  postId: string;
  isPostOwner: boolean;
  onCommentAdded?: (label: string) => void;
}) {
  const [comments, setComments] = useState<FeedComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [content, setContent] = useState("");
  const [identityMode, setIdentityMode] = useState<IdentityMode>("pseudonymous");
  const [referenceSource, setReferenceSource] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetch(`/api/posts/${postId}/comments`)
      .then((res) => res.json())
      .then((data) => {
        if (active && data.ok) {
          setComments(data.items ?? []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [postId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 2) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, identityMode, referenceSource }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim balasan.");
        return;
      }
      if (data.comment) {
        setComments((prev) => [...prev, data.comment]);
        const c = data.comment;
        const label = c.is_anonymous
          ? "Anonim"
          : c.author_handle
            ? "@" + String(c.author_handle).replace(/^@+/, "")
            : c.author_display_name || "Sejawat";
        onCommentAdded?.(label);
      }
      setContent("");
      setReferenceSource("");
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleHelpful(commentId: string) {
    const res = await fetch(`/api/comments/${commentId}/helpful`, { method: "PATCH" });
    const data = await res.json();
    if (res.ok && data.ok) {
      setComments((prev) =>
        prev.map((c) => (c.id === commentId ? { ...c, is_helpful: Boolean(data.isHelpful) } : c))
      );
    }
  }

  return (
    <div
      className="mt-4 space-y-4 border-t pt-4"
      style={{ borderColor: "var(--dr-border)" }}
    >
      {loading ? (
        <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
          Memuat diskusi...
        </p>
      ) : comments.length === 0 ? (
        <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
          Belum ada balasan. Jadilah sejawat pertama yang merespons.
        </p>
      ) : (
        <div className="space-y-3">
          {comments.map((c) => {
            const slug = c.author_handle ? c.author_handle.replace(/^@/, "") : null;
            return (
              <div
                key={c.id}
                className="rounded-xl border p-3.5 text-sm"
                style={{
                  borderColor: c.is_helpful ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: c.is_helpful ? "var(--dr-surface-soft)" : "var(--dr-paper)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-xs">
                    {slug && !c.is_anonymous ? (
                      <Link href={`/u/${slug}`} className="font-bold hover:underline">
                        {c.author_display_name}
                      </Link>
                    ) : (
                      <span className="font-bold">{c.author_display_name}</span>
                    )}
                    {c.author_handle && !c.is_anonymous && (
                      <span style={{ color: "var(--dr-muted)" }}>{c.author_handle}</span>
                    )}
                    {c.is_helpful && (
                      <span
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-bold"
                        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                      >
                        <Award className="h-3 w-3" />
                        Helpful Answer
                      </span>
                    )}
                  </div>

                  {isPostOwner && (
                    <button
                      type="button"
                      onClick={() => void toggleHelpful(c.id)}
                      className="text-[11px] font-semibold hover:underline"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      {c.is_helpful ? "Batalkan Helpful" : "Tandai Helpful"}
                    </button>
                  )}
                </div>

                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed">{c.content}</p>

                {c.reference_meta?.source && (
                  <p className="mt-2 inline-flex items-center gap-1 text-[11px]" style={{ color: "var(--dr-muted)" }}>
                    <BookMarked className="h-3 w-3" style={{ color: "var(--dr-forest)" }} />
                    <span>Ref: {c.reference_meta.source}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-2">
        <textarea
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Tulis balasan yang suportif atau sertakan koreksi ilmiah dengan referensi..."
          className="w-full resize-none rounded-xl border p-2.5 text-xs leading-relaxed outline-none"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        />

        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <select
              aria-label="Mode identitas komentar"
              value={identityMode}
              onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
              className="rounded-lg border px-2 py-1 text-[11px] font-semibold outline-none"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            >
              <option value="pseudonymous">as @handle</option>
              <option value="professional">Profesional</option>
              <option value="anonymous">Anonim</option>
            </select>

            <input
              type="text"
              value={referenceSource}
              onChange={(e) => setReferenceSource(e.target.value)}
              placeholder="Referensi (opsional)"
              className="rounded-lg border px-2.5 py-1 text-[11px] outline-none"
              style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
            />
          </div>

          <button
            type="submit"
            disabled={submitting || content.trim().length < 2}
            className="rounded-lg px-3.5 py-1.5 text-xs font-semibold disabled:opacity-50"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {submitting ? "Mengirim..." : "Balas"}
          </button>
        </div>

        {error && (
          <p className="text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>
        )}
      </form>
    </div>
  );
}
