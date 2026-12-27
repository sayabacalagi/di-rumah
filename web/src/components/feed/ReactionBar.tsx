"use client";

import { useEffect, useRef, useState } from "react";
import {
  Bookmark,
  Brain,
  HandHeart,
  Heart,
  Lightbulb,
  MessageCircle,
  Smile,
  SmilePlus,
} from "lucide-react";
import type { ReactionSummary } from "@/types/social";

const EXTRA_REACTIONS = [
  { key: "learned", icon: Brain, label: "Paham" },
  { key: "helpful", icon: Lightbulb, label: "Membantu" },
  { key: "support", icon: HandHeart, label: "Semangat" },
  { key: "relatable", icon: Smile, label: "Relate" },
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
    const ac = new AbortController();
    fetch(`/api/posts/${postId}/reactions`, { signal: ac.signal })
      .then((r) => r.json())
      .then((data) => {
        if (ac.signal.aborted || !data.ok) return;
        setCounts(data.counts ?? {});
        setMine(data.mine ?? []);
        setBookmarked(Boolean(data.bookmarked));
      })
      .catch(() => {});
    return () => {
      ac.abort();
    };
  }, [postId, initialSummary]);

  useEffect(() => {
    if (!pickerOpen) return;
    const onOutside = (e: MouseEvent) => {
      if (pickerWrapRef.current && !pickerWrapRef.current.contains(e.target as Node)) {
        setPickerOpen(false);
      }
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPickerOpen(false);
    };
    document.addEventListener("mousedown", onOutside);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onOutside);
      document.removeEventListener("keydown", onKey);
    };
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

  const btnBase =
    "inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center gap-1.5 rounded-full px-2.5 text-xs transition-all hover:opacity-80 active:scale-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none motion-reduce:transform-none sm:min-h-[34px] sm:min-w-[34px] sm:px-2";

  return (
    <div ref={pickerWrapRef} className="mt-1.5 space-y-1.5">
      <div className="-ml-2.5 flex flex-wrap items-center gap-0.5 sm:gap-2">
        {/* Balas / Diskusi */}
        <button
          type="button"
          onClick={onToggleComments}
          aria-label="Buka diskusi"
          aria-expanded={commentsOpen}
          className={btnBase}
          style={{
            color: commentsOpen ? "var(--dr-forest)" : "var(--dr-muted)",
          }}
        >
          <MessageCircle className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
          {commentCount > 0 && <span className="dr-tabular">{commentCount}</span>}
        </button>

        {/* Apresiasi utama (1-klik optimistik) */}
        <button
          type="button"
          onClick={() => void toggleReaction("appreciate")}
          aria-label="Apresiasi"
          aria-pressed={appreciateMine}
          className={`${btnBase} ${appreciateMine ? "dr-anim-pop" : ""}`}
          style={{
            color: appreciateMine ? "var(--dr-terracotta)" : "var(--dr-muted)",
          }}
        >
          <Heart
            className="h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none"
            strokeWidth={1.75}
            fill={appreciateMine ? "currentColor" : "none"}
            aria-hidden="true"
          />
          {appreciateCount > 0 && <span className="dr-tabular">{appreciateCount}</span>}
        </button>

        {/* Reaksi editorial tambahan yang aktif */}
        {activeExtras.map((r) => {
          const isMine = mine.includes(r.key);
          const cnt = counts[r.key] ?? 0;
          const Icon = r.icon;
          return (
            <button
              key={r.key}
              type="button"
              title={r.label}
              aria-label={r.label}
              aria-pressed={isMine}
              onClick={() => void toggleReaction(r.key)}
              className={`${btnBase} ${isMine ? "dr-anim-pop" : ""}`}
              style={{
                color: isMine ? "var(--dr-forest)" : "var(--dr-muted)",
                fontWeight: isMine ? 600 : 400,
              }}
            >
              <Icon className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
              {cnt > 0 && <span className="dr-tabular">{cnt}</span>}
            </button>
          );
        })}

        {/* Picker reaksi tambahan */}
        <button
          type="button"
          onClick={() => setPickerOpen((v) => !v)}
          aria-label="Reaksi lainnya"
          aria-expanded={pickerOpen}
          title="Reaksi lainnya"
          className={btnBase}
          style={{ color: pickerOpen ? "var(--dr-forest)" : "var(--dr-muted)" }}
        >
          <SmilePlus className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        </button>

        {/* Simpan (optimistik) */}
        <button
          type="button"
          onClick={() => void toggleBookmark()}
          aria-label={bookmarked ? "Hapus dari tersimpan" : "Simpan"}
          aria-pressed={bookmarked}
          title={bookmarked ? "Tersimpan" : "Simpan"}
          className={`${btnBase} -mr-2.5 ml-auto`}
          style={{
            color: bookmarked ? "var(--dr-forest)" : "var(--dr-muted)",
          }}
        >
          <Bookmark
            className="h-4 w-4 shrink-0 transition-transform motion-reduce:transition-none"
            strokeWidth={1.75}
            fill={bookmarked ? "currentColor" : "none"}
            aria-hidden="true"
          />
        </button>
      </div>

      {pickerOpen && (
        <div
          role="menu"
          aria-label="Pilih reaksi"
          className="dr-anim-pop inline-flex items-center gap-1 rounded-full border p-1 shadow-sm"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          {EXTRA_REACTIONS.map((r) => {
            const isMine = mine.includes(r.key);
            const Icon = r.icon;
            return (
              <button
                key={r.key}
                type="button"
                role="menuitem"
                title={r.label}
                aria-label={r.label}
                onClick={() => {
                  void toggleReaction(r.key);
                  setPickerOpen(false);
                }}
                className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-full transition-transform hover:scale-105 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none motion-reduce:transform-none sm:h-9 sm:w-9"
                style={{
                  backgroundColor: isMine ? "var(--dr-surface-soft)" : "transparent",
                  color: isMine ? "var(--dr-forest)" : "var(--dr-ink)",
                }}
              >
                <Icon className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
              </button>
            );
          })}
        </div>
      )}

      {notice && (
        <p role="status" aria-live="polite" className="text-xs" style={{ color: "var(--dr-terracotta)" }}>
          {notice}
        </p>
      )}
    </div>
  );
}
