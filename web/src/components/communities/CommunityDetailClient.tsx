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

function stripQuoteLines(text: string): string {
  return text
    .split("\n")
    .filter((line) => !/^\s*>>[a-f0-9]{6,8}\s*$/i.test(line))
    .join("\n")
    .trim();
}

function renderModernText(text: string) {
  const cleaned = stripQuoteLines(text);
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
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const [replyIdentity, setReplyIdentity] = useState<IdentityMode>("anonymous");
  const [replySubmitting, setReplySubmitting] = useState(false);
  const [replyError, setReplyError] = useState("");

  // Indeks pesan berdasarkan shortNo (7 karakter) untuk merender pil chat sebelumnya
  const messageIndex = useMemo(() => {
    const map = new Map<
      string,
      { domId: string; author: string; preview: string }
    >();
    for (const p of posts) {
      const code = shortNo(p.id);
      const author = p.is_anonymous
        ? "Anonim"
        : p.author_display_name || p.author_handle || "Sejawat";
      const clean = stripQuoteLines(p.content).replace(/\s+/g, " ").trim();
      map.set(code, {
        domId: `t-${code}`,
        author,
        preview: clean.slice(0, 68) || "Pesan thread",
      });
    }
    for (const arr of Object.values(repliesByPost)) {
      for (const r of arr) {
        const code = shortNo(r.id);
        const author = r.is_anonymous
          ? "Anonim"
          : r.author_display_name || r.author_handle || "Sejawat";
        const clean = stripQuoteLines(r.content).replace(/\s+/g, " ").trim();
        map.set(code, {
          domId: `p-${code}`,
          author,
          preview: clean.slice(0, 68) || "Balasan sebelumnya",
        });
      }
    }
    return map;
  }, [posts, repliesByPost]);

  function scrollToTarget(code: string) {
    const info = messageIndex.get(code);
    const el =
      (info && document.getElementById(info.domId)) ||
      document.getElementById(`p-${code}`) ||
      document.getElementById(`t-${code}`);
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

  function openReplyWithQuote(postId: string, quoteNo?: string) {
    setReplyBoxPostId(postId);
    setExpandedThreads((prev) => ({ ...prev, [postId]: true }));
    setReplyError("");
    if (quoteNo) {
      setReplyDrafts((prev) => {
        const cur = prev[postId] ?? "";
        const tag = `>>${quoteNo}`;
        if (cur.includes(tag)) return prev;
        return { ...prev, [postId]: cur ? `${cur}\n${tag}\n` : `${tag}\n` };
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

  function renderPreviousChatPills(text: string) {
    const targets = extractQuoteTargets(text);
    if (targets.length === 0) return null;
    return (
      <div className="mb-2 flex flex-wrap gap-1.5">
        {targets.map((code) => {
          const info = messageIndex.get(code);
          return (
            <button
              key={code}
              type="button"
              onClick={() => scrollToTarget(code)}
              className="inline-flex max-w-full items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11.5px] transition hover:border-[var(--dr-forest)]"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface-soft)",
                color: "var(--dr-muted)",
              }}
            >
              <CornerUpLeft
                className="h-3 w-3 shrink-0"
                style={{ color: "var(--dr-forest)" }}
                aria-hidden="true"
              />
              <span className="truncate">
                {info
                  ? `${info.author}: "${info.preview}"`
                  : "Membalas chat sebelumnya"}
              </span>
            </button>
          );
        })}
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
              !isExpanded && allReplies.length > 3 ? allReplies.length - 3 : 0;
            const visibleReplies =
              omittedCount > 0 ? allReplies.slice(-3) : allReplies;
            const opName = post.is_anonymous
              ? "Anonim"
              : post.author_display_name || post.author_handle || "Sejawat";

            return (
              <article
                key={post.id}
                id={`t-${opNo}`}
                className="space-y-3 py-6 first:pt-1"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                {/* Header OP Modern */}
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
                      onClick={() => openReplyWithQuote(post.id, opNo)}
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
                  {renderPreviousChatPills(post.content)}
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

                {/* Daftar Balasan Menjorok */}
                {visibleReplies.length > 0 && (
                  <div className="space-y-2.5 pl-3 pt-1 sm:pl-6">
                    {visibleReplies.map((r) => {
                      const rNo = shortNo(r.id);
                      const rName = r.is_anonymous
                        ? "Anonim"
                        : r.author_display_name || r.author_handle || "Sejawat";
                      return (
                        <div
                          key={r.id}
                          id={`p-${rNo}`}
                          className="max-w-2xl rounded-xl border px-4 py-3"
                          style={{
                            borderColor: "var(--dr-border)",
                            backgroundColor: "var(--dr-surface)",
                          }}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex items-center gap-2">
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
                              onClick={() => openReplyWithQuote(post.id, rNo)}
                              className="text-[11px] font-medium hover:underline"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              Kutipan
                            </button>
                          </div>

                          <div
                            className="text-[13.5px]"
                            style={{ color: "var(--dr-ink)" }}
                          >
                            {renderPreviousChatPills(r.content)}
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
                        <div className="flex items-center justify-between text-xs">
                          <span
                            className="font-semibold"
                            style={{ color: "var(--dr-muted)" }}
                          >
                            Balas ke {opName}
                          </span>
                          <div className="flex items-center gap-2">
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
