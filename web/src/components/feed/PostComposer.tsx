"use client";

import Link from "next/link";
import { useState } from "react";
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
        className="rounded-2xl border p-5"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <p className="font-editorial text-xl">Ada yang ingin ditanyakan atau dibagikan, sejawat?</p>
        <p className="mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
          Masuk dengan @handle untuk ikut berdiskusi, bertanya secara anonim, atau menyimpan catatan belajar.
        </p>
        <div className="mt-4 flex gap-3">
          <Link
            href="/auth"
            className="rounded-xl px-4 py-2 text-xs font-semibold"
            style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
          >
            Masuk / Buat @handle
          </Link>
        </div>
      </div>
    );
  }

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
        setError(data.error || "Gagal mengirim postingan.");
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
      className="rounded-2xl border p-5"
      style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
    >
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["discussion", "Diskusi"],
              ["note", "Catatan Mini"],
              ["experience", "Cerita"],
              ["checkin", "Study Check-in"],
            ] as [PostType, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setPostType(val)}
              className="rounded-full px-3 py-1 text-xs font-semibold transition-colors"
              style={{
                backgroundColor: postType === val ? "var(--dr-forest)" : "var(--dr-surface-soft)",
                color: postType === val ? "var(--dr-on-primary)" : "var(--dr-ink)",
              }}
            >
              {label}
            </button>
          ))}
        </div>

        <select
          aria-label="Mode identitas posting"
          value={identityMode}
          onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
          className="rounded-lg border px-2.5 py-1 text-xs font-semibold outline-none"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        >
          <option value="pseudonymous">Pseudonim ({user.handle})</option>
          <option value="professional">Profesional ({user.display_name})</option>
          <option value="anonymous">Mode Anonim (Sembunyikan Profil)</option>
        </select>
      </div>

      <textarea
        rows={3}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder={
          identityMode === "anonymous"
            ? "Tanyakan apa saja tanpa takut terlihat bodoh — identitas publikmu disembunyikan..."
            : "Lagi belajar sistem apa hari ini, sejawat? Bagikan pertanyaan, mnemonik, atau catatan singkat..."
        }
        className="w-full resize-none rounded-xl border p-3 text-sm leading-relaxed outline-none"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
      />

      {showRef && (
        <input
          type="text"
          value={referenceSource}
          onChange={(e) => setReferenceSource(e.target.value)}
          placeholder="Referensi opsional (cth: Harrison's 21st ed, PPK IDI, DOI/PMID)"
          className="mt-2 w-full rounded-xl border px-3 py-2 text-xs outline-none"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
        />
      )}

      {error && (
        <p className="mt-2 text-xs font-semibold text-red-700 dark:text-red-300">{error}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowRef((v) => !v)}
            className="text-xs font-semibold hover:underline"
            style={{ color: "var(--dr-forest)" }}
          >
            {showRef ? "Sembunyikan Referensi" : "+ Tambah Referensi"}
          </button>
          <span className="text-[11px]" style={{ color: "var(--dr-muted)" }}>
            Jaga privasi pasien: tanpa nama/foto/no. RM.
          </span>
        </div>

        <button
          type="submit"
          disabled={submitting || content.trim().length < 3}
          className="rounded-xl px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90 disabled:opacity-50"
          style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
        >
          {submitting ? "Mengirim..." : "Kirim ke Feed"}
        </button>
      </div>
    </form>
  );
}
