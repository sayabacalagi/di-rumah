"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useState } from "react";
import { BookMarked } from "lucide-react";
import type { CurrentUserProfile, FeedPost, IdentityMode, PostType } from "@/types/social";

export function PostComposer({
  user,
  onCreated,
}: {
  user: CurrentUserProfile | null;
  onCreated: (post: FeedPost) => void;
}) {
  const [content, setContent] = useState("");
  const [identityMode, setIdentityMode] = useState<IdentityMode>(
    user?.default_identity_mode ?? "pseudonymous"
  );
  const [postType, setPostType] = useState<PostType>("discussion");
  const [referenceSource, setReferenceSource] = useState("");
  const [showRef, setShowRef] = useState(false);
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
          className="rounded-full px-4 py-1.5 text-xs font-medium transition-opacity hover:opacity-90"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          Masuk
        </Link>
      </div>
    );
  }

  const initial =
    identityMode === "anonymous"
      ? "?"
      : (user.display_name || user.handle || "S").slice(0, 1).toUpperCase();

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 3) {
      setError("Tulisan minimal 3 karakter.");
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
      setShowRef(false);
    } catch {
      setError("Koneksi bermasalah. Coba lagi.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="grid grid-cols-[40px_1fr] gap-3 border-b py-4"
      style={{ borderColor: "var(--dr-divider)" }}
    >
      {identityMode !== "anonymous" && user.avatar_url ? (
        <img
          src={user.avatar_url}
          alt={user.display_name}
          className="mt-0.5 h-10 w-10 shrink-0 rounded-full object-cover"
        />
      ) : (
        <div
          className="font-editorial mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base"
          style={{
            backgroundColor:
              identityMode === "anonymous" ? "var(--dr-surface-soft)" : "var(--dr-forest)",
            color:
              identityMode === "anonymous" ? "var(--dr-muted)" : "var(--dr-on-primary)",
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
          placeholder={
            identityMode === "anonymous"
              ? "Tanya secara anonim… (tanpa data identitas pasien)"
              : "Bagikan catatan, pertanyaan, atau kasus hari ini…"
          }
          className="w-full resize-none bg-transparent py-1 text-[15px] leading-relaxed outline-none placeholder:opacity-60"
          style={{ color: "var(--dr-ink)" }}
        />

        {showRef && (
          <input
            type="text"
            value={referenceSource}
            onChange={(e) => setReferenceSource(e.target.value)}
            placeholder="Referensi (cth: Harrison 21st ed, PPK IDI, DOI)"
            className="w-full border-b bg-transparent pb-1.5 text-xs outline-none"
            style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
          />
        )}

        {error && (
          <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
        )}

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div
            className="flex flex-wrap items-center gap-3 text-xs"
            style={{ color: "var(--dr-muted)" }}
          >
            <select
              aria-label="Jenis kiriman"
              value={postType}
              onChange={(e) => setPostType(e.target.value as PostType)}
              className="bg-transparent font-medium outline-none"
              style={{ color: "var(--dr-forest)" }}
            >
              <option value="discussion">Diskusi</option>
              <option value="note">Catatan</option>
              <option value="experience">Cerita</option>
              <option value="checkin">Check-in</option>
            </select>

            <span aria-hidden="true">·</span>

            <select
              aria-label="Mode identitas"
              value={identityMode}
              onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
              className="bg-transparent font-medium outline-none"
              style={{ color: "var(--dr-muted)" }}
            >
              <option value="pseudonymous">@{user.handle.replace(/^@+/, "")}</option>
              <option value="professional">{user.display_name}</option>
              <option value="anonymous">Anonim</option>
            </select>

            <button
              type="button"
              onClick={() => setShowRef((v) => !v)}
              title="Tambah referensi"
              aria-label="Tambah referensi"
              className="inline-flex items-center gap-1 transition-opacity hover:opacity-80"
              style={{ color: showRef ? "var(--dr-forest)" : "var(--dr-muted)" }}
            >
              <BookMarked className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="submit"
            disabled={submitting || content.trim().length < 3}
            className="rounded-full px-4 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-40"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            {submitting ? "Mengirim…" : "Kirim"}
          </button>
        </div>
      </div>
    </form>
  );
}
