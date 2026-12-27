"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useState } from "react";
import { BookMarked, ImagePlay, Loader2, X } from "lucide-react";
import type { GifAttachment } from "@/lib/feed/gif";
import type { CurrentUserProfile, FeedPost, IdentityMode, PostType } from "@/types/social";
import { GifPicker } from "./GifPicker";

export function PostComposer({
  user,
  onCreated,
}: {
  user: CurrentUserProfile | null;
  onCreated: (post: FeedPost) => void;
}) {
  const [content, setContent] = useState("");
  const identityMode: IdentityMode = "pseudonymous";
  const [postType, setPostType] = useState<PostType>("discussion");
  const [referenceSource, setReferenceSource] = useState("");
  const [showRef, setShowRef] = useState(false);
  const [selectedGif, setSelectedGif] = useState<GifAttachment | null>(null);
  const [gifPickerOpen, setGifPickerOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  if (!user) {
    return (
      <div
        className="flex flex-wrap items-center justify-between gap-3 border-b py-4"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <p className="text-sm" style={{ color: "var(--dr-muted)" }}>
          Masuk untuk mulai berdiskusi atau mencatat bersama sejawat.
        </p>
        <Link
          href="/auth"
          className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-xs font-semibold transition-opacity hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:min-h-[36px]"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk
        </Link>
      </div>
    );
  }

  const initial = (user.display_name || user.handle || "S").slice(0, 1).toUpperCase();
  const canSubmit = content.trim().length >= 3 || Boolean(selectedGif);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!canSubmit) {
      setError("Tulisan minimal 3 karakter atau lampirkan GIF.");
      return;
    }

    setSubmitting(true);
    setError("");

    try {
      const res = await fetch("/api/posts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content,
          identityMode,
          postType,
          medicalLabel: postType === "note" ? "student_notes" : "community_discussion",
          referenceSource,
          gif: selectedGif,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim.");
        return;
      }

      if (data.post) {
        onCreated(data.post);
      }
      setContent("");
      setReferenceSource("");
      setSelectedGif(null);
      setShowRef(false);
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <form
        onSubmit={handleSubmit}
        className="grid grid-cols-[40px_1fr] gap-3 border-b py-4"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        {user.avatar_url ? (
          <img
            src={user.avatar_url}
            alt={user.display_name}
            className="mt-0.5 h-10 w-10 shrink-0 rounded-full object-cover"
          />
        ) : (
          <div
            className="font-editorial mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base"
            style={{
              backgroundColor: "var(--dr-forest)",
              color: "var(--dr-on-primary)",
            }}
          >
            {initial}
          </div>
        )}

        <div className="min-w-0 space-y-2.5">
          <label htmlFor="feed-composer-input" className="sr-only">
            Tulis postingan baru
          </label>
          <textarea
            id="feed-composer-input"
            rows={2}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Bagikan catatan, pertanyaan, atau kasus hari ini…"
            className="w-full resize-none rounded-lg bg-transparent py-1 text-[16px] leading-relaxed outline-none placeholder:opacity-60 focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:text-[15px]"
            style={{ color: "var(--dr-ink)" }}
          />

          {selectedGif && (
            <div className="dr-anim-pop relative inline-block max-w-full overflow-hidden rounded-xl border" style={{ borderColor: "var(--dr-border)" }}>
              <img
                src={selectedGif.url}
                alt={selectedGif.alt}
                className="max-h-56 w-auto rounded-xl object-contain"
              />
              <span className="pointer-events-none absolute bottom-2 left-2 rounded-md bg-black/65 px-1.5 py-0.5 text-[10px] font-semibold tracking-wider text-white">
                GIF
              </span>
              <button
                type="button"
                onClick={() => setSelectedGif(null)}
                aria-label="Hapus lampiran GIF"
                className="absolute right-1.5 top-1.5 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/65 text-white transition-opacity hover:bg-black/80 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white sm:h-7 sm:w-7"
              >
                <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}

          {showRef && (
            <input
              type="text"
              value={referenceSource}
              onChange={(e) => setReferenceSource(e.target.value)}
              placeholder="Referensi (cth: Harrison 21st ed, PPK IDI, DOI)"
              className="dr-anim-pop min-h-[44px] w-full border-b bg-transparent pb-1.5 text-[16px] outline-none focus-visible:border-[var(--dr-forest)] sm:min-h-[34px] sm:text-xs"
              style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
            />
          )}

          {error && (
            <p role="alert" className="text-xs font-medium text-red-700 dark:text-red-300">
              {error}
            </p>
          )}

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
            <div
              className="-ml-2 flex flex-wrap items-center gap-0.5 text-xs sm:gap-1.5"
              style={{ color: "var(--dr-muted)" }}
            >
              <select
                aria-label="Jenis kiriman"
                value={postType}
                onChange={(e) => setPostType(e.target.value as PostType)}
                className="min-h-[44px] cursor-pointer rounded-lg bg-transparent px-2 text-xs font-medium outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[34px]"
                style={{ color: "var(--dr-forest)" }}
              >
                <option value="discussion">Diskusi</option>
                <option value="note">Catatan</option>
                <option value="experience">Cerita</option>
                <option value="checkin">Check-in</option>
              </select>

              <button
                type="button"
                onClick={() => setGifPickerOpen(true)}
                title="Tambah GIF"
                aria-label="Tambah GIF"
                aria-pressed={Boolean(selectedGif)}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-all hover:opacity-80 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-9 sm:w-9"
                style={{
                  color: selectedGif ? "var(--dr-forest)" : "var(--dr-muted)",
                  backgroundColor: selectedGif ? "var(--dr-surface-soft)" : "transparent",
                }}
              >
                <ImagePlay className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>

              <button
                type="button"
                onClick={() => setShowRef((v) => !v)}
                title="Tambah referensi"
                aria-label="Tambah referensi"
                aria-pressed={showRef}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-all hover:opacity-80 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-9 sm:w-9"
                style={{
                  color: showRef ? "var(--dr-forest)" : "var(--dr-muted)",
                  backgroundColor: showRef ? "var(--dr-surface-soft)" : "transparent",
                }}
              >
                <BookMarked className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>

            <button
              type="submit"
              disabled={submitting || !canSubmit}
              className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-5 text-xs font-semibold transition-all hover:opacity-90 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:min-h-[36px] sm:px-4"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              {submitting && (
                <Loader2 className="h-3.5 w-3.5 animate-spin motion-reduce:animate-none" strokeWidth={1.75} aria-hidden="true" />
              )}
              <span>{submitting ? "Mengirim…" : "Kirim"}</span>
            </button>
          </div>
        </div>
      </form>

      <GifPicker
        open={gifPickerOpen}
        onClose={() => setGifPickerOpen(false)}
        onSelect={(gif) => setSelectedGif(gif)}
      />
    </>
  );
}
