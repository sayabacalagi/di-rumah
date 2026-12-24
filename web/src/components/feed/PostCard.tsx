"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { RankHandlePill } from "@/components/ranking/RankHandlePill";
import { useState } from "react";
import { BookMarked, Flag, Trash2 } from "lucide-react";
import { ReportDialog } from "@/components/moderation/ReportDialog";
import type { FeedPost } from "@/types/social";
import { AchievementCard, parseAchievementContent } from "./AchievementCard";
import { CommentThread } from "./CommentThread";
import { ReactionBar } from "./ReactionBar";

const TYPE_LABEL: Record<string, string> = {
  note: "Catatan",
  experience: "Cerita",
  achievement: "Pencapaian",
  checkin: "Check-in",
};

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "baru";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j`;
  return new Date(iso).toLocaleDateString("id-ID", { day: "numeric", month: "short" });
}

export function PostCard({
  post,
  onDelete,
}: {
  post: FeedPost;
  onDelete?: (id: string) => void;
}) {
  const [commentsOpen, setCommentsOpen] = useState(false);
  const [commentCount, setCommentCount] = useState(post.comment_summary?.count ?? 0);
  const [commentParticipants, setCommentParticipants] = useState<string[]>(
    post.comment_summary?.participants ?? []
  );
  const [reportOpen, setReportOpen] = useState(false);

  const initial = post.is_anonymous
    ? "?"
    : (post.author_display_name || "S").slice(0, 1).toUpperCase();
  const profileSlug = post.author_handle ? post.author_handle.replace(/^@+/, "") : null;
  const parsedAchievement =
    post.post_type === "achievement" ? parseAchievementContent(post.content) : null;
  const typeTag = TYPE_LABEL[post.post_type];

  return (
    <article
      className="grid grid-cols-[40px_1fr] gap-3 border-b py-4"
      style={{ borderColor: "var(--dr-divider)" }}
    >
      {/* Kolom kiri: Avatar */}
      {(() => {
        const avatarEl =
          !post.is_anonymous && post.author_avatar_url ? (
            <img
              src={post.author_avatar_url}
              alt={post.author_display_name}
              width={40}
              height={40}
              loading="lazy"
              decoding="async"
              className="mt-0.5 h-10 w-10 shrink-0 rounded-full object-cover"
            />
          ) : (
            <div
              className="font-editorial mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base"
              style={{
                backgroundColor: post.is_anonymous ? "var(--dr-surface-soft)" : "var(--dr-forest)",
                color: post.is_anonymous ? "var(--dr-muted)" : "var(--dr-on-primary)",
              }}
            >
              {initial}
            </div>
          );
        return profileSlug && !post.is_anonymous ? (
          <Link href={`/u/${profileSlug}`} aria-label={`Buka profil ${post.author_display_name}`}>
            {avatarEl}
          </Link>
        ) : (
          avatarEl
        );
      })()}

      {/* Kolom kanan: Konten sejajar satu garis vertikal */}
      <div className="min-w-0">
        {/* Header 1 baris gaya X */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1.5 truncate">
            {profileSlug && !post.is_anonymous ? (
              <Link
                href={`/u/${profileSlug}`}
                className="truncate text-[15px] font-semibold hover:underline"
                style={{ color: "var(--dr-ink)" }}
              >
                {post.author_display_name}
              </Link>
            ) : (
              <span
                className="truncate text-[15px] font-semibold"
                style={{ color: "var(--dr-ink)" }}
              >
                {post.author_display_name}
              </span>
            )}

            {profileSlug && !post.is_anonymous && (
              <RankHandlePill
                handle={profileSlug}
                rank={post.author_rank}
                href={`/u/${profileSlug}`}
                className={
                  post.author_rank
                    ? "shrink-0"
                    : "hidden truncate text-xs sm:inline text-[var(--dr-muted)]"
                }
              />
            )}

            <span className="shrink-0 text-xs" style={{ color: "var(--dr-muted)" }}>
              · {formatRelative(post.created_at)}
            </span>

            {typeTag && (
              <span
                className="hidden shrink-0 text-xs sm:inline"
                style={{ color: "var(--dr-muted)" }}
              >
                · {typeTag}
              </span>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            {!post.is_owner && (
              <button
                type="button"
                onClick={() => setReportOpen(true)}
                aria-label="Laporkan kiriman"
                title="Laporkan"
                className="rounded-full p-1 opacity-40 transition-opacity hover:opacity-100"
                style={{ color: "var(--dr-muted)" }}
              >
                <Flag className="h-3.5 w-3.5" />
              </button>
            )}

            {post.is_owner && onDelete && post.post_type !== "achievement" && (
              <button
                type="button"
                onClick={() => onDelete(post.id)}
                aria-label="Hapus kiriman"
                title="Hapus"
                className="rounded-full p-1 opacity-40 transition-opacity hover:opacity-100"
                style={{ color: "var(--dr-muted)" }}
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            )}
          </div>
        </div>

        {post.community && (
          <div className="mt-1">
            <Link
              href={`/communities/${post.community.slug}`}
              className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-medium transition-opacity hover:opacity-80"
              style={{
                backgroundColor: "var(--dr-surface-soft)",
                color: "var(--dr-forest)",
              }}
            >
              {post.community.name}
            </Link>
          </div>
        )}

        {/* Isi utama */}
        <div className="mt-1">
          {parsedAchievement ? (
            <AchievementCard data={parsedAchievement} />
          ) : (
            <p
              className="whitespace-pre-wrap text-[15px] leading-[1.55]"
              style={{ color: "var(--dr-ink)" }}
            >
              {post.content}
            </p>
          )}
        </div>

        {/* Referensi opsional (hanya tampil jika ada) */}
        {post.reference_meta?.source && (
          <p
            className="mt-2 inline-flex items-center gap-1.5 text-xs"
            style={{ color: "var(--dr-muted)" }}
          >
            <BookMarked className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--dr-forest)" }} />
            <span>{post.reference_meta.source}</span>
          </p>
        )}

        {/* Action bar minimalis gaya X */}
        <ReactionBar
          postId={post.id}
          initialSummary={post.reaction_summary}
          commentsOpen={commentsOpen}
          commentCount={commentCount}
          onToggleComments={() => setCommentsOpen((v) => !v)}
        />

        {/* Petunjuk thread ringkas tanpa kotak */}
        {!commentsOpen && commentCount > 0 && commentParticipants.length > 0 && (
          <button
            type="button"
            onClick={() => setCommentsOpen(true)}
            className="mt-1.5 block text-left text-xs hover:underline"
            style={{ color: "var(--dr-muted)" }}
          >
            Diskusi oleh{" "}
            <span style={{ color: "var(--dr-ink)" }}>{commentParticipants.join(", ")}</span>
            {commentCount > commentParticipants.length ? " dkk." : ""}
          </button>
        )}

        {commentsOpen && (
          <div className="mt-2">
            <CommentThread
              postId={post.id}
              isPostOwner={post.is_owner}
              onCommentAdded={(label) => {
                setCommentCount((n) => n + 1);
                setCommentParticipants((prev) =>
                  prev.includes(label) || prev.length >= 3 ? prev : [label, ...prev]
                );
              }}
            />
          </div>
        )}

        {reportOpen && (
          <ReportDialog targetType="post" targetId={post.id} onClose={() => setReportOpen(false)} />
        )}
      </div>
    </article>
  );
}
