"use client";

import { useEffect, useState } from "react";
import { Bookmark, Heart, MessageCircle, SmilePlus } from "lucide-react";
import type { ReactionSummary } from "@/types/social";

const EXTRA_REACTIONS = [
  { key: "learned", emoji: "🧠", label: "Learned" },
  { key: "helpful", emoji: "💡", label: "Helpful" },
  { key: "support", emoji: "🫂", label: "Support" },
  { key: "relatable", emoji: "😂", label: "Relatable" },
] as const;

export function ReactionBar({
  postId,
  initialSummary,
  commentsOpen,
  onToggleComments,
  commentCount = 0,
}: {
  postId: string;
  initialSummary?: ReactionSummary;
  commentsOpen: boolean;
  onToggleComments: () => void;
  commentCount?: number;
}) {
  const [counts, setCounts] = useState<Record<string, number>>(
    initialSummary?.counts ?? {
      appreciate: 0,
      learned: 0,
      helpful: 0,
      support: 0,
      relatable: 0,
    }
  );
  const [mine, setMine] = useState<string[]>(initialSummary?.mine ?? []);
  const [bookmarked, setBookmarked] = useState(initialSummary?.bookmarked ?? false);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (initialSummary) return;
    let active = true;
    fetch(`/api/posts/${postId}/reactions`)
      .then((r) => r.json())
      .then((data) => {
        if (!active || !data.ok) return;
        setCounts(data.counts ?? {});
        setMine(data.mine ?? []);
        setBookmarked(Boolean(data.bookmarked));
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [postId, initialSummary]);

  async function toggleReaction(reactionType: string) {
    setNotice("");
    const res = await fetch(`/api/posts/${postId}/reactions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reactionType }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setNotice(data.error || "Masuk dulu untuk memberi reaksi.");
      return;
    }

    const isActive = Boolean(data.active);
    setMine((prev) =>
      isActive ? [...new Set([...prev, reactionType])] : prev.filter((x) => x !== reactionType)
    );
    setCounts((prev) => ({
      ...prev,
      [reactionType]: Math.max(0, (prev[reactionType] ?? 0) + (isActive ? 1 : -1)),
    }));
  }

  async function toggleBookmark() {
    setNotice("");
    const res = await fetch("/api/bookmarks", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ postId }),
    });
    const data = await res.json();
    if (!res.ok || !data.ok) {
      setNotice(data.error || "Masuk dulu untuk menyimpan.");
      return;
    }
    setBookmarked(Boolean(data.bookmarked));
  }

  const appreciateMine = mine.includes("appreciate");
  const appreciateCount = counts.appreciate ?? 0;
  const activeExtras = EXTRA_REACTIONS.filter(
    (r) => (counts[r.key] ?? 0) > 0 || mine.includes(r.key)
  );

  return (
    <div className="mt-2.5 space-y-1.5">
      <div className="-ml-1.5 flex flex-wrap items-center gap-5 text-xs">
        {/* Balas / Diskusi */}
        <button
          type="button"
          onClick={onToggleComments}
          aria-label="Buka diskusi"
          className="inline-flex items-center gap-1.5 rounded-full px-1.5 py-1 transition-opacity hover:opacity-80"
          style={{
            color: commentsOpen ? "var(--dr-forest)" : "var(--dr-muted)",
          }}
        >
          <MessageCircle className="h-4 w-4" />
          {commentCount > 0 && <span className="dr-tabular">{commentCount}</span>}
        </button>

        {/* Apresiasi utama (1-klik gaya X) */}
        <button
          type="button"
          onClick={() => void toggleReaction("appreciate")}
          aria-label="Apresiasi"
          className="inline-flex items-center gap-1.5 rounded-full px-1.5 py-1 transition-opacity hover:opacity-80"
          style={{
            color: appreciateMine ? "var(--dr-terracotta)" : "var(--dr-muted)",
          }}
        >
          <Heart className="h-4 w-4" fill={appreciateMine ? "currentColor" : "none"} />
          {appreciateCount > 0 && <span className="dr-tabular">{appreciateCount}</span>}
        </button>

        {/* Reaksi tambahan yang sudah ada angkanya */}
        {activeExtras.map((r) => {
          const isMine = mine.includes(r.key);
          const cnt = counts[r.key] ?? 0;
          return (
            <button
              key={r.key}
              type="button"
              title={r.label}
              onClick={() => void toggleReaction(r.key)}
              className="inline-flex items-center gap-1 rounded-full px-1.5 py-1 transition-opacity hover:opacity-80"
              style={{
                color: isMine ? "var(--dr-forest)" : "var(--dr-muted)",
                fontWeight: isMine ? 600 : 400,
              }}
            >
              <span className="text-[13px] leading-none">{r.emoji}</span>
              {cnt > 0 && <span className="dr-tabular">{cnt}</span>}
            </button>
          );
        })}

        {/* Picker reaksi medis lain */}
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          aria-label="Reaksi lainnya"
          title="Reaksi lainnya"
          className="inline-flex items-center rounded-full px-1.5 py-1 transition-opacity hover:opacity-80"
          style={{ color: pickerOpen ? "var(--dr-forest)" : "var(--dr-muted)" }}
        >
          <SmilePlus className="h-4 w-4" />
        </button>

        {/* Simpan */}
        <button
          type="button"
          onClick={() => void toggleBookmark()}
          aria-label={bookmarked ? "Hapus dari tersimpan" : "Simpan"}
          title={bookmarked ? "Tersimpan" : "Simpan"}
          className="ml-auto inline-flex items-center rounded-full px-1.5 py-1 transition-opacity hover:opacity-80"
          style={{
            color: bookmarked ? "var(--dr-forest)" : "var(--dr-muted)",
          }}
        >
          <Bookmark className="h-4 w-4" fill={bookmarked ? "currentColor" : "none"} />
        </button>
      </div>

      {pickerOpen && (
        <div
          className="inline-flex items-center gap-1 rounded-full border px-2 py-1"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          {EXTRA_REACTIONS.map((r) => {
            const isMine = mine.includes(r.key);
            return (
              <button
                key={r.key}
                type="button"
                title={r.label}
                onClick={() => {
                  void toggleReaction(r.key);
                  setPickerOpen(false);
                }}
                className="rounded-full px-2 py-0.5 text-sm transition-transform hover:scale-110"
                style={{
                  backgroundColor: isMine ? "var(--dr-surface-soft)" : "transparent",
                }}
              >
                {r.emoji}
              </button>
            );
          })}
        </div>
      )}

      {notice && (
        <p className="text-xs" style={{ color: "var(--dr-terracotta)" }}>
          {notice}
        </p>
      )}
    </div>
  );
}
