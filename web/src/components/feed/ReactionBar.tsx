"use client";

import type { ReactionSummary } from "@/types/social";

import { useEffect, useState } from "react";
import { Bookmark, MessageCircle } from "lucide-react";

const REACTIONS = [
  { key: "appreciate", emoji: "❤️", label: "Appreciate" },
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
  const [counts, setCounts] = useState<Record<string, number>>(initialSummary?.counts ?? { appreciate: 0, learned: 0, helpful: 0, support: 0, relatable: 0 });
  const [mine, setMine] = useState<string[]>(initialSummary?.mine ?? []);
  const [bookmarked, setBookmarked] = useState(initialSummary?.bookmarked ?? false);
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

  return (
    <div className="mt-4 space-y-2 border-t pt-3" style={{ borderColor: "var(--dr-border)" }}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          {REACTIONS.map((r) => {
            const isMine = mine.includes(r.key);
            const cnt = counts[r.key] ?? 0;
            return (
              <button
                key={r.key}
                type="button"
                title={r.label}
                onClick={() => void toggleReaction(r.key)}
                className="inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold transition-colors"
                style={{
                  borderColor: isMine ? "var(--dr-forest)" : "var(--dr-border)",
                  backgroundColor: isMine ? "var(--dr-surface-soft)" : "transparent",
                  color: isMine ? "var(--dr-forest)" : "var(--dr-muted)",
                }}
              >
                <span>{r.emoji}</span>
                {cnt > 0 && <span>{cnt}</span>}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleComments}
            className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: commentsOpen ? "var(--dr-surface-soft)" : "transparent",
              color: commentsOpen ? "var(--dr-forest)" : "var(--dr-muted)",
            }}
          >
            <MessageCircle className="h-3.5 w-3.5" />
            <span>Diskusi</span>
            {commentCount > 0 && (
              <span
                className="rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none tabular-nums"
                style={{
                  backgroundColor: "var(--dr-forest)",
                  color: "var(--dr-on-primary)",
                }}
              >
                {commentCount}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => void toggleBookmark()}
            aria-label="Simpan ke koleksi"
            className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: bookmarked ? "var(--dr-surface-soft)" : "transparent",
              color: bookmarked ? "var(--dr-forest)" : "var(--dr-muted)",
            }}
          >
            <Bookmark className="h-3.5 w-3.5" fill={bookmarked ? "currentColor" : "none"} />
            <span>{bookmarked ? "Tersimpan" : "Simpan"}</span>
          </button>
        </div>
      </div>

      {notice && <p className="text-[11px] font-semibold" style={{ color: "var(--dr-terracotta)" }}>{notice}</p>}
    </div>
  );
}
