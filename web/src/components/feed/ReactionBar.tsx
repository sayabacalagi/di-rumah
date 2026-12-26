"use client";

import { useEffect, useRef, useState } from "react";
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
  const pickerWrapRef = useRef<HTMLDivElement | null>(null);
  const pendingRef = useRef<Set<string>>(new Set());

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

  useEffect(() => {
    if (!pickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, [pickerOpen]);

  async function toggleReaction(reactionType: string) {
    const lockKey = `r:${reactionType}`;
    if (pendingRef.current.has(lockKey)) return;
    pendingRef.current.add(lockKey);
    setNotice("");

    const prevMine = mine;
    const prevCounts = counts;
    const wasMine = prevMine.includes(reactionType);
    const nextActive = !wasMine;

    // Optimistic update (0ms feedback)
    setMine(
      nextActive
        ? [...new Set([...prevMine, reactionType])]
        : prevMine.filter((x) => x !== reactionType)
    );
    setCounts({
      ...prevCounts,
      [reactionType]: Math.max(0, (prevCounts[reactionType] ?? 0) + (nextActive ? 1 : -1)),
    });

    try {
      const res = await fetch(`/api/posts/${postId}/reactions`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reactionType }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setMine(prevMine);
        setCounts(prevCounts);
        setNotice(data.error || "Masuk dulu untuk memberi reaksi.");
        return;
      }

      const serverActive = Boolean(data.active);
      if (serverActive !== nextActive) {
        setMine(
          serverActive
            ? [...new Set([...prevMine, reactionType])]
            : prevMine.filter((x) => x !== reactionType)
        );
        setCounts({
          ...prevCounts,
          [reactionType]: Math.max(0, (prevCounts[reactionType] ?? 0) + (serverActive ? 1 : -1)),
        });
      }
    } catch {
      setMine(prevMine);
      setCounts(prevCounts);
      setNotice("Koneksi terganggu. Coba lagi sebentar.");
    } finally {
      pendingRef.current.delete(lockKey);
    }
  }

  async function toggleBookmark() {
    if (pendingRef.current.has("bookmark")) return;
    pendingRef.current.add("bookmark");
    setNotice("");

    const prevBookmarked = bookmarked;
    setBookmarked(!prevBookmarked);

    try {
      const res = await fetch("/api/bookmarks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ postId }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setBookmarked(prevBookmarked);
        setNotice(data.error || "Masuk dulu untuk menyimpan.");
        return;
      }
      setBookmarked(Boolean(data.bookmarked));
    } catch {
      setBookmarked(prevBookmarked);
      setNotice("Koneksi terganggu. Coba lagi sebentar.");
    } finally {
      pendingRef.current.delete("bookmark");
    }
  }

  const appreciateMine = mine.includes("appreciate");
  const appreciateCount = counts.appreciate ?? 0;
  const activeExtras = EXTRA_REACTIONS.filter(
    (r) => (counts[r.key] ?? 0) > 0 || mine.includes(r.key)
  );

  return (
    <div ref={pickerWrapRef} className="mt-2.5 space-y-1.5">
      <div className="-ml-1.5 flex flex-wrap items-center gap-4 text-xs sm:gap-5">
        {/* Balas / Diskusi */}
        <button
          type="button"
          onClick={onToggleComments}
          aria-label="Buka diskusi"
          className="inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1.5 py-1 transition-all hover:opacity-80 active:scale-90"
          style={{
            color: commentsOpen ? "var(--dr-forest)" : "var(--dr-muted)",
          }}
        >
          <MessageCircle className="h-4 w-4" />
          {commentCount > 0 && <span className="dr-tabular">{commentCount}</span>}
        </button>

        {/* Apresiasi utama (1-klik optimistik) */}
        <button
          type="button"
          onClick={() => void toggleReaction("appreciate")}
          aria-label="Apresiasi"
          aria-pressed={appreciateMine}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full px-1.5 py-1 transition-all hover:opacity-80 active:scale-90 ${appreciateMine ? "dr-anim-pop" : ""}`}
          style={{
            color: appreciateMine ? "var(--dr-terracotta)" : "var(--dr-muted)",
          }}
        >
          <Heart className="h-4 w-4 transition-transform" fill={appreciateMine ? "currentColor" : "none"} />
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
              aria-pressed={isMine}
              onClick={() => void toggleReaction(r.key)}
              className={`inline-flex cursor-pointer items-center gap-1 rounded-full px-1.5 py-1 transition-all hover:opacity-80 active:scale-90 ${isMine ? "dr-anim-pop" : ""}`}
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
          aria-expanded={pickerOpen}
          title="Reaksi lainnya"
          className="inline-flex cursor-pointer items-center rounded-full px-1.5 py-1 transition-all hover:opacity-80 active:scale-90"
          style={{ color: pickerOpen ? "var(--dr-forest)" : "var(--dr-muted)" }}
        >
          <SmilePlus className="h-4 w-4" />
        </button>

        {/* Simpan (optimistik) */}
        <button
          type="button"
          onClick={() => void toggleBookmark()}
          aria-label={bookmarked ? "Hapus dari tersimpan" : "Simpan"}
          aria-pressed={bookmarked}
          title={bookmarked ? "Tersimpan" : "Simpan"}
          className="ml-auto inline-flex cursor-pointer items-center rounded-full px-1.5 py-1 transition-all hover:opacity-80 active:scale-90"
          style={{
            color: bookmarked ? "var(--dr-forest)" : "var(--dr-muted)",
          }}
        >
          <Bookmark className="h-4 w-4 transition-transform" fill={bookmarked ? "currentColor" : "none"} />
        </button>
      </div>

      {pickerOpen && (
        <div
          className="inline-flex items-center gap-1 rounded-full border px-2 py-1 shadow-sm"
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
                className="cursor-pointer rounded-full px-2 py-0.5 text-sm transition-transform hover:scale-110 active:scale-95"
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
