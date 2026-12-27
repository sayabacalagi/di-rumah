"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Award, BookMarked, ImagePlay, Loader2, X } from "lucide-react";
import type { GifAttachment } from "@/lib/feed/gif";
import { GifPicker } from "./GifPicker";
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
  reference_meta: { source?: string; gif?: GifAttachment } | null;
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
  const identityMode: IdentityMode = "pseudonymous";
  const [referenceSource, setReferenceSource] = useState("");
  const [selectedGif, setSelectedGif] = useState<GifAttachment | null>(null);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const pendingHelpfulRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const controller = new AbortController();
    fetch(`/api/posts/${postId}/comments`, { signal: controller.signal })
      .then((res) => res.json())
      .then((data) => {
        if (!controller.signal.aborted && data.ok) {
          setComments(data.items ?? []);
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => {
      controller.abort();
    };
  }, [postId]);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 2 && !selectedGif) return;
    setSubmitting(true);
    setError("");

    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, identityMode, referenceSource, gif: selectedGif }),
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
      setSelectedGif(null);
    } catch {
      setError("Koneksi bermasalah.");
    } finally {
      setSubmitting(false);
    }
  }

  async function toggleHelpful(commentId: string) {
    if (pendingHelpfulRef.current.has(commentId)) return;
    pendingHelpfulRef.current.add(commentId);

    const prev = comments;
    setComments((list) =>
      list.map((c) => (c.id === commentId ? { ...c, is_helpful: !c.is_helpful } : c))
    );

    try {
      const res = await fetch(`/api/comments/${commentId}/helpful`, { method: "PATCH" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setComments(prev);
        return;
      }
      setComments((list) =>
        list.map((c) => (c.id === commentId ? { ...c, is_helpful: Boolean(data.isHelpful) } : c))
      );
    } catch {
      setComments(prev);
    } finally {
      pendingHelpfulRef.current.delete(commentId);
    }
  }

  return (
    <div
      className="mt-3 space-y-4 border-t pt-4"
      style={{ borderColor: "var(--dr-border)" }}
    >
      {loading ? (
        <div className="space-y-2.5 py-1" aria-label="Memuat diskusi">
          {[0, 1].map((i) => (
            <div
              key={i}
              className="animate-pulse space-y-1.5 rounded-xl border p-3 motion-reduce:animate-none"
              style={{ borderColor: "var(--dr-border)" }}
            >
              <div className="h-3 w-28 rounded bg-black/10 dark:bg-white/10" />
              <div className="h-3 w-5/6 rounded bg-black/10 dark:bg-white/10" />
            </div>
          ))}
        </div>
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
                className="rounded-xl border p-3.5 text-sm transition-colors"
                style={{
                  borderColor: c.is_helpful ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: c.is_helpful ? "var(--dr-surface-soft)" : "var(--dr-paper)",
                }}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {slug && !c.is_anonymous ? (
                      <Link
                        href={`/u/${slug}`}
                        className="font-bold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                      >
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
                        className="inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold"
                        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                      >
                        <Award className="h-3 w-3" strokeWidth={1.75} aria-hidden="true" />
                        Jawaban Membantu
                      </span>
                    )}
                  </div>

                  {isPostOwner && (
                    <button
                      type="button"
                      onClick={() => void toggleHelpful(c.id)}
                      className="inline-flex min-h-[36px] cursor-pointer items-center rounded-full px-2 text-[11px] font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[28px]"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      {c.is_helpful ? "Batalkan" : "Tandai membantu"}
                    </button>
                  )}
                </div>

                {c.content &&
                  !(
                    c.reference_meta?.gif?.url &&
                    (c.content.trim().toLowerCase() === "gif" ||
                      (c.reference_meta.gif.alt &&
                        c.content.trim().toLowerCase() ===
                          c.reference_meta.gif.alt.trim().toLowerCase()))
                  ) && (
                    <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed [text-wrap:pretty]">
                      {c.content}
                    </p>
                  )}

                {c.reference_meta?.gif?.url && (
                  <div
                    className="relative mt-2 inline-block max-w-full overflow-hidden rounded-xl border bg-black/5"
                    style={{ borderColor: "var(--dr-border)" }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={c.reference_meta.gif.url}
                      alt={c.reference_meta.gif.alt || "GIF"}
                      loading="lazy"
                      decoding="async"
                      className="max-h-52 w-auto max-w-full object-contain"
                    />
                    <span className="pointer-events-none absolute bottom-1.5 left-1.5 rounded-md bg-black/60 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white">
                      GIF
                    </span>
                  </div>
                )}

                {c.reference_meta?.source && (
                  <p className="mt-2 inline-flex items-center gap-1.5 text-[11px]" style={{ color: "var(--dr-muted)" }}>
                    <BookMarked className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} style={{ color: "var(--dr-forest)" }} aria-hidden="true" />
                    <span>Ref: {c.reference_meta.source}</span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}

      <form onSubmit={onSubmit} className="space-y-2.5">
        <textarea
          rows={2}
          value={content}
          onChange={(e) => setContent(e.target.value)}
          placeholder="Tulis balasan yang suportif atau sertakan koreksi ilmiah dengan referensi…"
          className="w-full resize-none rounded-xl border p-3 text-[16px] leading-relaxed outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:p-2.5 sm:text-xs"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        />

        {selectedGif && (
          <div className="dr-anim-pop relative inline-block max-w-full overflow-hidden rounded-xl border" style={{ borderColor: "var(--dr-border)" }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={selectedGif.url}
              alt={selectedGif.alt}
              className="max-h-40 w-auto rounded-xl object-contain"
            />
            <button
              type="button"
              onClick={() => setSelectedGif(null)}
              aria-label="Hapus lampiran GIF"
              className="absolute right-1.5 top-1.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition-opacity hover:bg-black/80 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-7 sm:w-7"
            >
              <X className="h-3.5 w-3.5" strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => setGifPickerOpen(true)}
            title="Tambah GIF"
            aria-label="Tambah GIF"
            aria-pressed={Boolean(selectedGif)}
            className="inline-flex h-11 w-11 shrink-0 cursor-pointer items-center justify-center rounded-full border transition-all hover:opacity-80 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-9 sm:w-9"
            style={{
              borderColor: selectedGif ? "var(--dr-forest)" : "var(--dr-border)",
              color: selectedGif ? "var(--dr-forest)" : "var(--dr-muted)",
              backgroundColor: selectedGif ? "var(--dr-surface-soft)" : "transparent",
            }}
          >
            <ImagePlay className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
          </button>

          <input
            type="text"
            value={referenceSource}
            onChange={(e) => setReferenceSource(e.target.value)}
            placeholder="Referensi (opsional)"
            className="min-h-[44px] flex-1 rounded-xl border px-3 text-[16px] outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[36px] sm:flex-none sm:text-xs"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
          />

          <button
            type="submit"
            disabled={submitting || (content.trim().length < 2 && !selectedGif)}
            className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold transition-all hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:min-h-[36px] sm:px-4"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {submitting && (
              <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" strokeWidth={1.75} aria-hidden="true" />
            )}
            <span>{submitting ? "Mengirim…" : "Balas"}</span>
          </button>
        </div>

        {error && (
          <p role="alert" className="text-xs font-semibold text-red-700 dark:text-red-300">
            {error}
          </p>
        )}
      </form>

      <GifPicker
        open={gifPickerOpen}
        onClose={() => setGifPickerOpen(false)}
        onSelect={(gif) => setSelectedGif(gif)}
      />
    </div>
  );
}
