"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CornerUpLeft } from "lucide-react";
import type { FeedPost, IdentityMode } from "@/types/social";

export interface BoardReplyItem {
  id: string;
  post_id: string;
  parent_comment_id: string | null;
  author_display_name: string | null;
  author_handle: string | null;
  is_anonymous: boolean;
  is_owner: boolean;
  content: string;
  created_at: string;
}

export interface BoardNavLink {
  slug: string;
  name: string;
}

interface ReplyTarget {
  id: string | null;
  seqLabel: string;
  label: string;
  preview: string;
}

function shortNo(id: string): string {
  return id.replace(/-/g, "").slice(0, 7);
}

function formatBoardDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function extractQuoteTargets(text: string): string[] {
  const matches = text.match(/>>([a-f0-9]{6,8})/gi) ?? [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const m of matches) {
    const code = m.slice(2).toLowerCase();
    if (!seen.has(code)) {
      seen.add(code);
      out.push(code);
    }
  }
  return out;
}

function stripQuoteTokens(text: string): string {
  return text
    .replace(/>>[a-f0-9]{6,8}/gi, "")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderModernText(text: string) {
  const cleaned = stripQuoteTokens(text);
  if (!cleaned) return null;
  return cleaned.split("\n").map((line, lineIdx) => {
    const trimmed = line.trim();
    const isGreen = trimmed.startsWith(">") && !trimmed.startsWith(">>");
    const displayLine = isGreen ? trimmed.replace(/^>\s?/, "") : line;

    return (
      <p
        key={lineIdx}
        className="whitespace-pre-wrap break-words leading-[1.62] tracking-[-0.006em]"
        style={
          isGreen
            ? {
                color: "var(--dr-forest)",
                borderLeft: "2px solid var(--dr-forest)",
                paddingLeft: "0.65rem",
                marginTop: "0.2rem",
                marginBottom: "0.2rem",
              }
            : undefined
        }
      >
        {displayLine || "\u00A0"}
      </p>
    );
  });
}

export function CommunityDetailClient({
  slug,
  boardName,
  boardDescription,
  boardCategory,
  navBoards,
  initialJoined,
  initialMemberCount,
  initialPosts,
  initialRepliesByPost,
  isLoggedIn,
}: {
  slug: string;
  boardName: string;
  boardDescription: string | null;
  boardCategory: string;
  navBoards: BoardNavLink[];
  initialJoined: boolean;
  initialMemberCount: number;
  initialPosts: FeedPost[];
  initialRepliesByPost: Record<string, BoardReplyItem[]>;
  isLoggedIn: boolean;
}) {
  const isDominion = boardCategory === "dominion";
  const [joined, setJoined] = useState(initialJoined);
  const [memberCount, setMemberCount] = useState(initialMemberCount);
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [repliesByPost, setRepliesByPost] =
    useState<Record<string, BoardReplyItem[]>>(initialRepliesByPost);

  const [composerOpen, setComposerOpen] = useState(false);
  const [content, setContent] = useState("");
  const [identityMode, setIdentityMode] = useState<IdentityMode>("anonymous");
  const [loadingJoin, setLoadingJoin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [replyBoxPostId, setReplyBoxPostId] = useState<string | null>(null);
  const [replyTargets, setReplyTargets] = useState<Record<string, ReplyTarget | null>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyIdentity, setReplyIdentity] = useState<IdentityMode>("anonymous");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState("");
  const [highlightedId, setHighlightedId] = useState<string | null>(null);

  // Indeks pesan lengkap dengan nomor urut balasan (#1, #2, #3...) agar mudah dibedakan
  const messageIndex = useMemo(() => {
    const byShort = new Map<
      string,
      { id: string; domId: string; seqLabel: string; author: string; preview: string; timeLabel: string }
    >();
    const byId = new Map<
      string,
      { id: string; domId: string; seqLabel: string; author: string; preview: string; timeLabel: string }
    >();

    for (const p of posts) {
      const code = shortNo(p.id);
      const author = p.is_anonymous
        ? "Anonim"
        : p.author_display_name || p.author_handle || "Sejawat";
      const clean = stripQuoteTokens(p.content).replace(/\s+/g, " ").trim();
      const entry = {
        id: p.id,
        domId: `t-${code}`,
        seqLabel: "Thread",
        author,
        preview: clean.slice(0, 64) || "Pesan utama",
        timeLabel: formatBoardDate(p.created_at),
      };
      byShort.set(code, entry);
      byId.set(p.id, entry);
    }

    for (const arr of Object.values(repliesByPost)) {
      arr.forEach((r, index) => {
        const code = shortNo(r.id);
        const author = r.is_anonymous
          ? "Anonim"
          : r.author_display_name || r.author_handle || "Sejawat";
        const clean = stripQuoteTokens(r.content).replace(/\s+/g, " ").trim();
        const entry = {
          id: r.id,
          domId: `p-${code}`,
          seqLabel: `Balasan #${index + 1}`,
          author,
          preview: clean.slice(0, 64) || "Balasan sebelumnya",
          timeLabel: formatBoardDate(r.created_at),
        };
        byShort.set(code, entry);
        byId.set(r.id, entry);
      });
    }

    return { byShort, byId };
  }, [posts, repliesByPost]);

  function jumpToTarget(targetId?: string, domId?: string) {
    if (targetId) {
      setHighlightedId(targetId);
      window.setTimeout(() => {
        setHighlightedId((cur) => (cur === targetId ? null : cur));
      }, 1800);
    }
    const el = domId ? document.getElementById(domId) : null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }

  async function toggleMembership() {
    if (isDominion) return;
    setLoadingJoin(true);
    setError("");
    try {
      const res = await fetch(`/api/communities/${slug}/membership`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal memperbarui keanggotaan.");
        return;
      }
      const next = Boolean(data.joined);
      setJoined(next);
      setMemberCount((c) => Math.max(0, c + (next ? 1 : -1)));
    } finally {
      setLoadingJoin(false);
    }
  }

  async function submitThread(e: React.FormEvent) {
    e.preventDefault();
    if (content.trim().length < 3) return;
    setSubmitting(true);
    setError("");
    try {
      const res = await fetch(`/api/communities/${slug}/posts`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content, identityMode, postType: "discussion" }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setError(data.error || "Gagal mengirim thread.");
        return;
      }
      if (data.post) {
        setPosts((prev) => [data.post, ...prev]);
        setRepliesByPost((prev) => ({ ...prev, [data.post.id]: [] }));
      }
      setContent("");
      setComposerOpen(false);
    } finally {
      setSubmitting(false);
    }
  }

  function startReply(
    postId: string,
    target: { id: string | null; seqLabel: string; label: string; preview: string }
  ) {
    setReplyBoxPostId(postId);
    setExpandedThreads((prev) => ({ ...prev, [postId]: true }));
    setReplyError("");
    setReplyTargets((prev) => ({
      ...prev,
      [postId]: {
        id: target.id,
        seqLabel: target.seqLabel,
        label: target.label,
        preview: stripQuoteTokens(target.preview).replace(/\s+/g, " ").trim().slice(0, 64),
      },
    }));
  }

  async function submitReply(e: React.FormEvent, postId: string) {
    e.preventDefault();
    const text = (replyDrafts[postId] ?? "").trim();
    if (text.length < 2) return;
    setReplySubmitting(true);
    setReplyError("");
    try {
      const target = replyTargets[postId] ?? null;
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          content: text,
          identityMode: replyIdentity,
          parentCommentId: target?.id ?? null,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setReplyError(data.error || "Gagal mengirim balasan.");
        return;
      }
      const created: BoardReplyItem | undefined = data.comment ?? data.item;
      if (created) {
        const normalized: BoardReplyItem = {
          ...created,
          parent_comment_id: created.parent_comment_id ?? target?.id ?? null,
        };
        setRepliesByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] ?? []), normalized],
        }));
      } else {
        const reload = await fetch(`/api/posts/${postId}/comments`);
        const rdata = await reload.json();
        if (reload.ok && Array.isArray(rdata.items)) {
          setRepliesByPost((prev) => ({ ...prev, [postId]: rdata.items }));
        }
      }
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
      setReplyTargets((prev) => ({ ...prev, [postId]: null }));
    } finally {
      setReplySubmitting(false);
    }
  }

  async function handleDeletePost(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  function renderReplyContextPill(reply: BoardReplyItem) {
    const pills: Array<{
      key: string;
      targetId?: string;
      domId?: string;
      heading: string;
      preview: string;
    }> = [];

    if (reply.parent_comment_id) {
      const parentInfo = messageIndex.byId.get(reply.parent_comment_id);
      pills.push({
        key: `parent-${reply.parent_comment_id}`,
        targetId: parentInfo?.id,
        domId: parentInfo?.domId,
        heading: parentInfo
          ? `Membalas ${parentInfo.seqLabel} · ${parentInfo.author}`
          : "Membalas balasan sebelumnya",
        preview: parentInfo?.preview ?? "",
      });
    }

    for (const code of extractQuoteTargets(reply.content)) {
      const info = messageIndex.byShort.get(code);
      if (info && info.id === reply.parent_comment_id) continue;
      pills.push({
        key: `quote-${code}`,
        targetId: info?.id,
        domId: info?.domId,
        heading: info
          ? `Membalas ${info.seqLabel} · ${info.author}`
          : "Membalas pesan sebelumnya",
        preview: info?.preview ?? "",
      });
    }

    if (pills.length === 0) return null;

    return (
      <div className="mb-2 flex flex-wrap gap-1.5">
        {pills.map((pill) => (
          <button
            key={pill.key}
            type="button"
            onClick={() => jumpToTarget(pill.targetId, pill.domId)}
            className="inline-flex max-w-full items-center gap-1.5 rounded-t-md rounded-br-md border px-2.5 py-1 text-[11.5px] transition hover:border-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface-soft)",
              color: "var(--dr-ink)",
            }}
          >
            <CornerUpLeft
              className="h-3 w-3 shrink-0"
              style={{ color: "var(--dr-forest)" }}
              aria-hidden="true"
            />
            <span className="shrink-0 font-semibold" style={{ color: "var(--dr-forest)" }}>
              {pill.heading}
            </span>
            {pill.preview && (
              <span className="truncate" style={{ color: "var(--dr-muted)" }}>
                · &ldquo;{pill.preview}&rdquo;
              </span>
            )}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="space-y-7">
      {/* 1. Navigasi Board */}
      <nav
        aria-label="Navigasi cepat antar board"
        className="flex flex-wrap items-center justify-between gap-2 border-b pb-3 text-xs"
        style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
      >
        <div className="flex flex-wrap items-center gap-1.5">
          {navBoards.map((b) => {
            const active = b.slug === slug;
            return (
              <Link
                key={b.slug}
                href={`/communities/${b.slug}`}
                className="rounded-full px-2.5 py-1 text-xs font-medium transition"
                style={
                  active
                    ? {
                        backgroundColor: "var(--dr-forest)",
                        color: "var(--dr-on-primary)",
                      }
                    : {
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-ink)",
                      }
                }
              >
                {b.name}
              </Link>
            );
          })}
        </div>

        <Link
          href="/communities"
          className="text-xs font-semibold hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          ← Semua Board
        </Link>
      </nav>

      {/* 2. Header Board Modern */}
      <header
        className="space-y-2.5 border-b pb-6 text-center"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <h1 className="font-editorial text-3xl font-normal tracking-tight sm:text-4xl">
          {boardName}
        </h1>
        {boardDescription && (
          <p
            className="mx-auto max-w-xl text-sm leading-relaxed"
            style={{ color: "var(--dr-muted)" }}
          >
            {boardDescription}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1 text-xs">
          <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
            {memberCount} anggota · {posts.length} thread
          </span>

          {isDominion ? (
            <span
              className="rounded-full px-3 py-1 text-[11px] font-semibold"
              style={{
                backgroundColor: "rgba(31, 92, 77, 0.12)",
                color: "var(--dr-forest)",
              }}
            >
              Dominion Wilayahmu
            </span>
          ) : isLoggedIn ? (
            <button
              type="button"
              disabled={loadingJoin}
              onClick={() => void toggleMembership()}
              className="rounded-full border px-3 py-1 text-[11px] font-semibold transition disabled:opacity-50"
              style={{
                borderColor: "var(--dr-border)",
                color: "var(--dr-forest)",
              }}
            >
              {joined ? "Keluar Board" : "Gabung Board"}
            </button>
          ) : (
            <Link
              href="/auth"
              className="rounded-full border px-3 py-1 text-[11px] font-semibold"
              style={{
                borderColor: "var(--dr-border)",
                color: "var(--dr-forest)",
              }}
            >
              Masuk untuk ikut diskusi
            </Link>
          )}
        </div>

        <div className="pt-2">
          {joined ? (
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="inline-flex items-center rounded-full px-4 py-2 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--dr-forest)",
                color: "var(--dr-on-primary)",
              }}
            >
              {composerOpen ? "Tutup Form Thread" : "+ Mulai Thread Baru"}
            </button>
          ) : isLoggedIn && !isDominion ? (
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Klik <strong>Gabung Board</strong> di atas untuk membuat thread baru.
            </p>
          ) : null}
        </div>

        {composerOpen && joined && (
          <form
            onSubmit={submitThread}
            className="mx-auto mt-4 max-w-lg space-y-3 rounded-xl border p-4 text-left"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <label
                htmlFor="chan-identity"
                className="font-medium"
                style={{ color: "var(--dr-muted)" }}
              >
                Tampil sebagai
              </label>
              <select
                id="chan-identity"
                value={identityMode}
                onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
                className="rounded-lg border px-2.5 py-1 text-xs outline-none"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-paper)",
                }}
              >
                <option value="anonymous">Anonim</option>
                <option value="pseudonymous">as @handle</option>
                <option value="professional">Profesional</option>
              </select>
            </div>

            <textarea
              rows={4}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder={"Tulis topik thread...\n>gunakan > untuk kutipan sorotan\n(jaga privasi pasien)"}
              className="w-full resize-y rounded-lg border p-3 text-sm leading-relaxed outline-none"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-ink)",
              }}
            />

            {error && (
              <p className="text-xs font-medium text-red-700 dark:text-red-300">
                {error}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || content.trim().length < 3}
                className="rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-40"
                style={{
                  backgroundColor: "var(--dr-forest)",
                  color: "var(--dr-on-primary)",
                }}
              >
                {submitting ? "Mengirim..." : "Kirim Thread"}
              </button>
            </div>
          </form>
        )}
      </header>

      {/* 3. Daftar Thread & Balasan */}
      {posts.length === 0 ? (
        <div className="py-12 text-center text-sm" style={{ color: "var(--dr-muted)" }}>
          Belum ada thread di <strong>{boardName}</strong>. Jadilah yang pertama membuka topik!
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
          {posts.map((post) => {
            const opNo = shortNo(post.id);
            const allReplies = repliesByPost[post.id] ?? [];
            const isExpanded = Boolean(expandedThreads[post.id]);
            const omittedCount =
              !isExpanded && allReplies.length > 4 ? allReplies.length - 4 : 0;
            const visibleReplies =
              omittedCount > 0 ? allReplies.slice(-4) : allReplies;
            const opName = post.is_anonymous
              ? "Anonim"
              : post.author_display_name || post.author_handle || "Sejawat";
            const activeTarget = replyTargets[post.id] ?? null;

            return (
              <article
                key={post.id}
                id={`t-${opNo}`}
                className="space-y-3 py-6 first:pt-1"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                {/* Header OP */}
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className="font-semibold tracking-[-0.01em]"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      {opName}
                    </span>
                    {!post.is_anonymous && post.author_handle && (
                      <span style={{ color: "var(--dr-muted)" }}>
                        @{post.author_handle.replace(/^@/, "")}
                      </span>
                    )}
                    <span style={{ color: "var(--dr-muted)" }}>·</span>
                    <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
                      {formatBoardDate(post.created_at)}
                    </span>
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <button
                      type="button"
                      id={`p-${opNo}`}
                      onClick={() =>
                        startReply(post.id, {
                          id: null,
                          seqLabel: "Thread",
                          label: opName,
                          preview: post.content,
                        })
                      }
                      className="rounded-full border px-3 py-1 text-[11px] font-medium transition hover:border-[var(--dr-forest)]"
                      style={{
                        borderColor: "var(--dr-border)",
                        color: "var(--dr-forest)",
                      }}
                    >
                      Balas
                    </button>
                    {post.is_owner && (
                      <button
                        type="button"
                        onClick={() => void handleDeletePost(post.id)}
                        className="rounded-full px-2.5 py-1 text-[11px] font-medium hover:underline"
                        style={{ color: "var(--dr-terracotta)" }}
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>

                {/* Isi OP */}
                <div
                  className="text-[15px] tracking-[-0.008em]"
                  style={{ color: "var(--dr-ink)" }}
                >
                  {renderModernText(post.content)}
                </div>

                {/* Baris Balasan Tersembunyi */}
                {omittedCount > 0 && (
                  <div className="pt-0.5">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedThreads((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="rounded-full px-3 py-1 text-xs font-medium transition hover:opacity-80"
                      style={{
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-muted)",
                      }}
                    >
                      + {omittedCount} balasan sebelumnya
                    </button>
                  </div>
                )}

                {/* Daftar Balasan dengan Nomor Urut (#1, #2, #3...) & Tab Target Jelas */}
                {visibleReplies.length > 0 && (
                  <div className="space-y-2.5 pl-3 pt-1 sm:pl-6">
                    {visibleReplies.map((r) => {
                      const fullIdx = allReplies.findIndex((item) => item.id === r.id);
                      const seqNum = fullIdx >= 0 ? fullIdx + 1 : 1;
                      const seqLabel = `Balasan #${seqNum}`;
                      const rNo = shortNo(r.id);
                      const rName = r.is_anonymous
                        ? "Anonim"
                        : r.author_display_name || r.author_handle || "Sejawat";
                      const isHighlighted = highlightedId === r.id;

                      return (
                        <div
                          key={r.id}
                          id={`p-${rNo}`}
                          className="max-w-2xl rounded-xl border px-4 py-3 transition"
                          style={{
                            borderColor: isHighlighted
                              ? "var(--dr-forest)"
                              : "var(--dr-border)",
                            backgroundColor: isHighlighted
                              ? "var(--dr-surface-soft)"
                              : "var(--dr-surface)",
                          }}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="dr-tabular rounded px-1.5 py-0.5 text-[10.5px] font-semibold"
                                style={{
                                  backgroundColor: "var(--dr-surface-soft)",
                                  color: "var(--dr-muted)",
                                }}
                              >
                                #{seqNum}
                              </span>
                              <span
                                className="font-semibold"
                                style={{ color: "var(--dr-forest)" }}
                              >
                                {rName}
                              </span>
                              <span style={{ color: "var(--dr-muted)" }}>·</span>
                              <span
                                className="dr-tabular text-[11px]"
                                style={{ color: "var(--dr-muted)" }}
                              >
                                {formatBoardDate(r.created_at)}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                startReply(post.id, {
                                  id: r.id,
                                  seqLabel,
                                  label: rName,
                                  preview: r.content,
                                })
                              }
                              className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition hover:border-[var(--dr-forest)]"
                              style={{
                                borderColor: "var(--dr-border)",
                                color: "var(--dr-forest)",
                                backgroundColor: "var(--dr-paper)",
                              }}
                            >
                              Balas
                            </button>
                          </div>

                          <div
                            className="text-[13.5px]"
                            style={{ color: "var(--dr-ink)" }}
                          >
                            {renderReplyContextPill(r)}
                            {renderModernText(r.content)}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Kotak Balas Cepat */}
                {replyBoxPostId === post.id && (
                  <div className="pl-3 pt-2 sm:pl-6">
                    {!isLoggedIn ? (
                      <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                        <Link
                          href="/auth"
                          className="font-semibold underline"
                          style={{ color: "var(--dr-forest)" }}
                        >
                          Masuk dulu
                        </Link>{" "}
                        untuk membalas thread ini.
                      </p>
                    ) : (
                      <form
                        onSubmit={(e) => void submitReply(e, post.id)}
                        className="max-w-lg space-y-2.5 rounded-xl border p-3.5"
                        style={{
                          borderColor: "var(--dr-border)",
                          backgroundColor: "var(--dr-surface)",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <span
                              className="font-semibold"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              {activeTarget?.id
                                ? `Balas ke ${activeTarget.seqLabel} · ${activeTarget.label}`
                                : `Balas ke Thread · ${opName}`}
                            </span>
                            {activeTarget?.id && activeTarget.preview && (
                              <span
                                className="truncate text-[11px]"
                                style={{ color: "var(--dr-muted)" }}
                              >
                                · &ldquo;{activeTarget.preview}&rdquo;
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2">
                            {activeTarget?.id && (
                              <button
                                type="button"
                                onClick={() =>
                                  setReplyTargets((prev) => ({
                                    ...prev,
                                    [post.id]: {
                                      id: null,
                                      seqLabel: "Thread",
                                      label: opName,
                                      preview: post.content,
                                    },
                                  }))
                                }
                                className="text-[11px] hover:underline"
                                style={{ color: "var(--dr-forest)" }}
                              >
                                Balas ke thread
                              </button>
                            )}
                            <select
                              value={replyIdentity}
                              onChange={(e) =>
                                setReplyIdentity(e.target.value as IdentityMode)
                              }
                              className="rounded-lg border px-2 py-0.5 text-xs outline-none"
                              style={{
                                borderColor: "var(--dr-border)",
                                backgroundColor: "var(--dr-paper)",
                              }}
                            >
                              <option value="anonymous">Anonim</option>
                              <option value="pseudonymous">as @handle</option>
                              <option value="professional">Profesional</option>
                            </select>
                            <button
                              type="button"
                              onClick={() => setReplyBoxPostId(null)}
                              className="text-xs hover:underline"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              Tutup
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={3}
                          value={replyDrafts[post.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          placeholder="Tulis balasan... (pakai > untuk kutipan sorotan)"
                          className="w-full resize-y rounded-lg border p-2.5 text-xs leading-relaxed outline-none"
                          style={{
                            borderColor: "var(--dr-border)",
                            backgroundColor: "var(--dr-paper)",
                            color: "var(--dr-ink)",
                          }}
                        />

                        {replyError && (
                          <p className="text-xs font-medium text-red-700 dark:text-red-300">
                            {replyError}
                          </p>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={
                              replySubmitting ||
                              (replyDrafts[post.id] ?? "").trim().length < 2
                            }
                            className="rounded-full px-4 py-1.5 text-xs font-semibold disabled:opacity-40"
                            style={{
                              backgroundColor: "var(--dr-forest)",
                              color: "var(--dr-on-primary)",
                            }}
                          >
                            {replySubmitting ? "Mengirim..." : "Kirim Balasan"}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
