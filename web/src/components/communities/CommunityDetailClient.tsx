"use client";

import Link from "next/link";
import { useState } from "react";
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

function shortNo(id: string): string {
  return id.replace(/-/g, "").slice(0, 7);
}

function formatBoardDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleString("id-ID", {
    day: "2-digit",
    month: "2-digit",
    year: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function renderChanText(text: string, onQuoteClick?: (no: string) => void) {
  return text.split("\n").map((line, lineIdx) => {
    const trimmed = line.trim();
    const isGreen = trimmed.startsWith(">") && !trimmed.startsWith(">>");

    const parts = line.split(/(>>[a-f0-9]{6,8})/gi);
    return (
      <div
        key={lineIdx}
        className="min-h-[1.25em] whitespace-pre-wrap break-words"
        style={isGreen ? { color: "var(--dr-forest)" } : undefined}
      >
        {parts.map((part, idx) => {
          if (/^>>[a-f0-9]{6,8}$/i.test(part)) {
            const target = part.slice(2).toLowerCase();
            return (
              <a
                key={idx}
                href={`#p-${target}`}
                onClick={(e) => {
                  const el = document.getElementById(`p-${target}`) || document.getElementById(`t-${target}`);
                  if (el) {
                    e.preventDefault();
                    el.scrollIntoView({ behavior: "smooth", block: "center" });
                  }
                  onQuoteClick?.(target);
                }}
                className="font-medium underline"
                style={{ color: "var(--dr-terracotta)" }}
              >
                {part}
              </a>
            );
          }
          return <span key={idx}>{part}</span>;
        })}
      </div>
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

  // Composer thread baru (toggle seperti [Start a New Thread] 4chan)
  const [composerOpen, setComposerOpen] = useState(false);
  const [content, setContent] = useState("");
  const [identityMode, setIdentityMode] = useState<IdentityMode>("anonymous");
  const [loadingJoin, setLoadingJoin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  // State balasan per thread
  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [replyBoxPostId, setReplyBoxPostId] = useState<string | null>(null);
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyIdentity, setReplyIdentity] = useState<IdentityMode>("anonymous");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState("");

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

  function openReplyWithQuote(postId: string, quoteNo?: string) {
    setReplyBoxPostId(postId);
    setExpandedThreads((prev) => ({ ...prev, [postId]: true }));
    setReplyError("");
    if (quoteNo) {
      setReplyDrafts((prev) => {
        const cur = prev[postId] ?? "";
        const tag = `>>${quoteNo}
`;
        if (cur.includes(`>>${quoteNo}`)) return prev;
        return { ...prev, [postId]: cur ? `${cur}
${tag}` : tag };
      });
    }
  }

  async function submitReply(e: React.FormEvent, postId: string) {
    e.preventDefault();
    const text = (replyDrafts[postId] ?? "").trim();
    if (text.length < 2) return;
    setReplySubmitting(true);
    setReplyError("");
    try {
      const res = await fetch(`/api/posts/${postId}/comments`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ content: text, identityMode: replyIdentity }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setReplyError(data.error || "Gagal mengirim balasan.");
        return;
      }
      const created: BoardReplyItem | undefined = data.comment ?? data.item;
      if (created) {
        setRepliesByPost((prev) => ({
          ...prev,
          [postId]: [...(prev[postId] ?? []), created],
        }));
      } else {
        const reload = await fetch(`/api/posts/${postId}/comments`);
        const rdata = await reload.json();
        if (reload.ok && Array.isArray(rdata.items)) {
          setRepliesByPost((prev) => ({ ...prev, [postId]: rdata.items }));
        }
      }
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
    } finally {
      setReplySubmitting(false);
    }
  }

  async function handleDeletePost(id: string) {
    const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
    if (res.ok) setPosts((prev) => prev.filter((p) => p.id !== id));
  }

  return (
    <div className="space-y-6">
      {/* 1. Top Board Bar gaya 4chan: [ /board1/ /board2/ ... ] [Beranda Boards] */}
      <nav
        aria-label="Navigasi cepat antar board"
        className="flex flex-wrap items-center justify-between gap-2 border-b pb-2.5 text-xs"
        style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
      >
        <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1">
          <span>[</span>
          {navBoards.map((b, idx) => (
            <span key={b.slug} className="inline-flex items-center gap-1.5">
              <Link
                href={`/communities/${b.slug}`}
                className={`hover:underline ${b.slug === slug ? "font-bold" : ""}`}
                style={{
                  color: b.slug === slug ? "var(--dr-terracotta)" : "var(--dr-forest)",
                }}
              >
                /{b.slug}/
              </Link>
              {idx < navBoards.length - 1 && <span aria-hidden="true">/</span>}
            </span>
          ))}
          <span>]</span>
        </div>

        <Link
          href="/communities"
          className="font-medium hover:underline"
          style={{ color: "var(--dr-forest)" }}
        >
          [Beranda Boards]
        </Link>
      </nav>

      {/* 2. Header Board di Tengah (gaya boards.4chan.org) */}
      <header
        className="space-y-2 border-b pb-5 text-center"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <h1
          className="font-editorial text-2xl font-bold tracking-tight sm:text-3xl"
          style={{ color: "var(--dr-terracotta)" }}
        >
          /{slug}/ — {boardName}
        </h1>
        {boardDescription && (
          <p className="mx-auto max-w-xl text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            {boardDescription}
          </p>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 pt-1 text-xs">
          <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
            {memberCount} anggota · {posts.length} thread
          </span>

          {isDominion ? (
            <span
              className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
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
              className="font-semibold hover:underline disabled:opacity-50"
              style={{ color: "var(--dr-forest)" }}
            >
              [{joined ? "Keluar Board" : "Gabung Board"}]
            </button>
          ) : (
            <Link href="/auth" className="font-semibold hover:underline" style={{ color: "var(--dr-forest)" }}>
              [Masuk untuk ikut diskusi]
            </Link>
          )}
        </div>

        {/* Toggle [Mulai Thread Baru] */}
        <div className="pt-2">
          {joined ? (
            <button
              type="button"
              onClick={() => setComposerOpen((v) => !v)}
              className="text-sm font-bold hover:underline"
              style={{ color: "var(--dr-forest)" }}
            >
              {composerOpen ? "[Tutup Form Thread]" : "[Mulai Thread Baru]"}
            </button>
          ) : isLoggedIn && !isDominion ? (
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              Klik <strong>[Gabung Board]</strong> di atas untuk membuat thread baru.
            </p>
          ) : null}
        </div>

        {composerOpen && joined && (
          <form
            onSubmit={submitThread}
            className="mx-auto mt-3 max-w-lg space-y-2.5 rounded-lg border p-3.5 text-left"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div className="flex items-center justify-between gap-2 text-xs">
              <label htmlFor="chan-identity" className="font-semibold" style={{ color: "var(--dr-muted)" }}>
                Identitas
              </label>
              <select
                id="chan-identity"
                value={identityMode}
                onChange={(e) => setIdentityMode(e.target.value as IdentityMode)}
                className="rounded border px-2 py-1 text-xs outline-none"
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
              placeholder={"Tulis topik thread...\n>gunakan tanda > untuk greentext\n(jaga privasi pasien)"}
              className="w-full resize-y rounded border p-2.5 text-sm leading-relaxed outline-none"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-paper)",
                color: "var(--dr-ink)",
              }}
            />

            {error && (
              <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
            )}

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={submitting || content.trim().length < 3}
                className="rounded px-4 py-1.5 text-xs font-semibold disabled:opacity-40"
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

      {/* 3. Daftar Thread Gaya Imageboard 4chan */}
      {posts.length === 0 ? (
        <div className="py-12 text-center text-sm" style={{ color: "var(--dr-muted)" }}>
          Belum ada thread di <strong>/{slug}/</strong>. Jadilah yang pertama membuka topik!
        </div>
      ) : (
        <div className="divide-y" style={{ borderColor: "var(--dr-divider)" }}>
          {posts.map((post) => {
            const opNo = shortNo(post.id);
            const allReplies = repliesByPost[post.id] ?? [];
            const isExpanded = Boolean(expandedThreads[post.id]);
            const omittedCount =
              !isExpanded && allReplies.length > 3 ? allReplies.length - 3 : 0;
            const visibleReplies =
              omittedCount > 0 ? allReplies.slice(-3) : allReplies;
            const opName = post.is_anonymous
              ? "Anonim"
              : post.author_display_name || post.author_handle || "Sejawat";

            // Kumpulkan backlink balasan yang mengutip OP
            const opBacklinks = allReplies
              .filter((r) => r.content.toLowerCase().includes(`>>${opNo}`))
              .map((r) => shortNo(r.id));

            return (
              <article
                key={post.id}
                id={`t-${opNo}`}
                className="space-y-2.5 py-5 first:pt-1"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                {/* Header OP */}
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                  <span className="font-bold" style={{ color: "var(--dr-forest)" }}>
                    {opName}
                  </span>
                  {!post.is_anonymous && post.author_handle && (
                    <span style={{ color: "var(--dr-muted)" }}>
                      @{post.author_handle.replace(/^@/, "")}
                    </span>
                  )}
                  <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
                    {formatBoardDate(post.created_at)}
                  </span>
                  <button
                    type="button"
                    id={`p-${opNo}`}
                    onClick={() => openReplyWithQuote(post.id, opNo)}
                    className="dr-tabular hover:underline"
                    style={{ color: "var(--dr-muted)" }}
                    title="Klik untuk mengutip post ini"
                  >
                    No.{opNo}
                  </button>
                  <button
                    type="button"
                    onClick={() => openReplyWithQuote(post.id, opNo)}
                    className="font-semibold hover:underline"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    [Balas]
                  </button>
                  {post.is_owner && (
                    <button
                      type="button"
                      onClick={() => void handleDeletePost(post.id)}
                      className="text-[11px] hover:underline"
                      style={{ color: "var(--dr-terracotta)" }}
                    >
                      [Hapus]
                    </button>
                  )}
                  {opBacklinks.length > 0 && (
                    <span className="flex flex-wrap gap-1 text-[11px]">
                      {opBacklinks.map((bno) => (
                        <a
                          key={bno}
                          href={`#p-${bno}`}
                          className="underline"
                          style={{ color: "var(--dr-terracotta)" }}
                        >
                          &gt;&gt;{bno}
                        </a>
                      ))}
                    </span>
                  )}
                </div>

                {/* Isi OP */}
                <div className="pl-1 text-sm leading-relaxed" style={{ color: "var(--dr-ink)" }}>
                  {renderChanText(post.content)}
                </div>

                {/* Baris "N balasan disembunyikan" */}
                {omittedCount > 0 && (
                  <div className="pl-2 pt-1">
                    <button
                      type="button"
                      onClick={() =>
                        setExpandedThreads((prev) => ({ ...prev, [post.id]: true }))
                      }
                      className="text-xs font-medium hover:underline"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      [+] {omittedCount} balasan disembunyikan. Klik untuk melihat semua.
                    </button>
                  </div>
                )}

                {/* Daftar Balasan Menjorok (>>) */}
                {visibleReplies.length > 0 && (
                  <div className="space-y-2 pl-2 pt-1 sm:pl-5">
                    {visibleReplies.map((r) => {
                      const rNo = shortNo(r.id);
                      const rName = r.is_anonymous
                        ? "Anonim"
                        : r.author_display_name || r.author_handle || "Sejawat";
                      return (
                        <div key={r.id} id={`p-${rNo}`} className="flex items-start gap-2">
                          <span
                            aria-hidden="true"
                            className="mt-1 select-none text-xs opacity-40"
                          >
                            &gt;&gt;
                          </span>
                          <div
                            className="w-fit max-w-full rounded border px-3 py-2 text-xs sm:max-w-2xl"
                            style={{
                              borderColor: "var(--dr-border)",
                              backgroundColor: "var(--dr-surface)",
                            }}
                          >
                            <div className="mb-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px]">
                              <span className="font-bold" style={{ color: "var(--dr-forest)" }}>
                                {rName}
                              </span>
                              <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
                                {formatBoardDate(r.created_at)}
                              </span>
                              <button
                                type="button"
                                onClick={() => openReplyWithQuote(post.id, rNo)}
                                className="dr-tabular hover:underline"
                                style={{ color: "var(--dr-muted)" }}
                                title="Klik untuk mengutip balasan ini"
                              >
                                No.{rNo}
                              </button>
                            </div>
                            <div className="text-[13px] leading-relaxed" style={{ color: "var(--dr-ink)" }}>
                              {renderChanText(r.content)}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* Kotak Balas Cepat Inline */}
                {replyBoxPostId === post.id && (
                  <div className="pl-2 pt-2 sm:pl-5">
                    {!isLoggedIn ? (
                      <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                        <Link href="/auth" className="font-semibold underline" style={{ color: "var(--dr-forest)" }}>
                          Masuk dulu
                        </Link>{" "}
                        untuk membalas thread ini.
                      </p>
                    ) : (
                      <form
                        onSubmit={(e) => void submitReply(e, post.id)}
                        className="max-w-lg space-y-2 rounded border p-3"
                        style={{
                          borderColor: "var(--dr-border)",
                          backgroundColor: "var(--dr-surface)",
                        }}
                      >
                        <div className="flex items-center justify-between text-[11px]">
                          <span className="font-semibold" style={{ color: "var(--dr-muted)" }}>
                            Balas Thread No.{opNo}
                          </span>
                          <div className="flex items-center gap-2">
                            <select
                              value={replyIdentity}
                              onChange={(e) => setReplyIdentity(e.target.value as IdentityMode)}
                              className="rounded border px-1.5 py-0.5 text-[11px] outline-none"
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
                              className="hover:underline"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              [Tutup]
                            </button>
                          </div>
                        </div>

                        <textarea
                          rows={3}
                          value={replyDrafts[post.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({ ...prev, [post.id]: e.target.value }))
                          }
                          placeholder="Tulis balasan... (pakai > untuk greentext)"
                          className="w-full resize-y rounded border p-2 text-xs leading-relaxed outline-none"
                          style={{
                            borderColor: "var(--dr-border)",
                            backgroundColor: "var(--dr-paper)",
                            color: "var(--dr-ink)",
                          }}
                        />

                        {replyError && (
                          <p className="text-[11px] font-medium text-red-700 dark:text-red-300">
                            {replyError}
                          </p>
                        )}

                        <div className="flex justify-end">
                          <button
                            type="submit"
                            disabled={replySubmitting || (replyDrafts[post.id] ?? "").trim().length < 2}
                            className="rounded px-3.5 py-1 text-xs font-semibold disabled:opacity-40"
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
