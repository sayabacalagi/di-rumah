"use client";

import Link from "next/link";
import { AchievementCard, parseAchievementContent } from "./AchievementCard";
import { useState } from "react";
import { BookMarked, Flag, ShieldAlert, Trash2 } from "lucide-react";
import { ReportDialog } from "@/components/moderation/ReportDialog";
import type { FeedPost } from "@/types/social";
import { CommentThread } from "./CommentThread";
import { ReactionBar } from "./ReactionBar";

const TYPE_LABEL: Record<string, string> = {
  discussion: "Diskusi",
  note: "Catatan Mini",
  experience: "Cerita Sejawat",
  achievement: "Pencapaian",
  checkin: "Study Check-in",
};

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

function formatRelative(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return "baru saja";
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m lalu`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}j lalu`;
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
  const profileSlug = post.author_handle ? post.author_handle.replace(/^@/, "") : null;

  const parsedAchievement = post.post_type === "achievement" ? parseAchievementContent(post.content) : null;

  return (
    <article
      className="rounded-2xl border p-5 transition-colors"
      style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div
            className="font-editorial flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-base"
            style={{
              backgroundColor: post.is_anonymous ? "var(--dr-surface-soft)" : "var(--dr-forest)",
              color: post.is_anonymous ? "var(--dr-muted)" : "var(--dr-on-primary)",
            }}
          >
            {initial}
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
              {profileSlug && !post.is_anonymous ? (
                <Link href={`/u/${profileSlug}`} className="text-sm font-bold hover:underline">
                  {post.author_display_name}
                </Link>
              ) : (
                <span className="text-sm font-bold">{post.author_display_name}</span>
              )}

              {post.author_handle && !post.is_anonymous && (
                <Link
                  href={`/u/${profileSlug}`}
                  className="text-xs hover:underline"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {post.author_handle}
                </Link>
              )}

              <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                · {formatRelative(post.created_at)}
              </span>
            </div>

            <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px]" style={{ color: "var(--dr-muted)" }}>
              {!post.is_anonymous && post.author_stage && (
                <span>{STAGE_LABEL[post.author_stage] ?? post.author_stage}</span>
              )}
              {!post.is_anonymous && post.author_affiliation && (
                <span>· {post.author_affiliation}</span>
              )}
              {post.is_anonymous && <span>Mode Anonim • Identitas disembunyikan</span>}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <span
            className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
            style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
          >
            {TYPE_LABEL[post.post_type] ?? post.post_type}
          </span>

          {!post.is_owner && (
            <button
              type="button"
              onClick={() => setReportOpen(true)}
              aria-label="Laporkan postingan"
              title="Laporkan"
              className="rounded-lg p-1.5 opacity-60 transition-opacity hover:opacity-100"
              style={{ color: "var(--dr-muted)" }}
            >
              <Flag className="h-3.5 w-3.5" />
            </button>
          )}

          {post.is_owner && onDelete && (
            <button
              type="button"
              onClick={() => onDelete(post.id)}
              aria-label="Hapus postingan"
              className="rounded-lg p-1.5 opacity-70 transition-opacity hover:opacity-100"
              style={{ color: "var(--dr-muted)" }}
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {parsedAchievement ? (
        <AchievementCard data={parsedAchievement} />
      ) : (
        <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed">{post.content}</p>
      )}

      <div className="mt-3 flex flex-wrap items-center gap-2 text-[11px]" style={{ color: "var(--dr-muted)" }}>
        <span className="inline-flex items-center gap-1">
          <ShieldAlert className="h-3.5 w-3.5" />
          <span>
            {post.medical_label === "student_notes" ? "Student Notes" : "Educational Discussion"}
          </span>
        </span>
        {post.reference_meta?.source && (
          <span className="inline-flex items-center gap-1 rounded-md border px-2 py-0.5" style={{ borderColor: "var(--dr-border)" }}>
            <BookMarked className="h-3 w-3" style={{ color: "var(--dr-forest)" }} />
            <span>Ref: {post.reference_meta.source}</span>
          </span>
        )}
      </div>

      <ReactionBar postId={post.id} initialSummary={post.reaction_summary}
        commentsOpen={commentsOpen}
        commentCount={commentCount}
        onToggleComments={() => setCommentsOpen((v) => !v)}
      />

      {!commentsOpen && commentCount > 0 && (
        <button
          type="button"
          onClick={() => setCommentsOpen(true)}
          className="mt-2.5 flex w-full flex-wrap items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-xs transition-colors hover:opacity-90"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-paper)",
            color: "var(--dr-muted)",
          }}
        >
          <span>
            <strong style={{ color: "var(--dr-forest)" }}>{commentCount} diskusi</strong>
            {commentParticipants.length > 0 && (
              <>
                {" oleh "}
                <strong style={{ color: "var(--dr-ink)" }}>
                  {commentParticipants.join(", ")}
                </strong>
                {commentCount > commentParticipants.length ? " dkk." : ""}
              </>
            )}
          </span>
          <span className="font-semibold" style={{ color: "var(--dr-forest)" }}>
            Lihat diskusi →
          </span>
        </button>
      )}

      {commentsOpen && (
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
      )}

      {reportOpen && (
        <ReportDialog targetType="post" targetId={post.id} onClose={() => setReportOpen(false)} />
      )}
    </article>
  );
}
