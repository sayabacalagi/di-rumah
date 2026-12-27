"use client";
/* eslint-disable @next/next/no-img-element */

import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronDown,
  CornerUpLeft,
  FileText,
  MessageSquare,
  Plus,
  Search,
  Share2,
  ShieldAlert,
  Trash2,
  Loader2,
  Users,
  X,
} from "lucide-react";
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

type ThreadSort = "latest" | "active" | "unanswered";

const STAGE_LABEL: Record<string, string> = {
  preklinik: "Preklinik",
  koas: "Klinik & Koas",
  internship: "Internship",
  dokter: "Dokter",
  umum: "Umum",
};

const CAT_LABEL: Record<string, string> = {
  faculty: "Fakultas",
  study_group: "Kelompok Belajar",
  exam_prep: "OSCE & UKMPPD",
  case_discussion: "Kasus Klinis",
  specialty: "Spesialis",
  research: "Riset & Ilmiah",
  general: "Umum",
  dominion: "Dominion Wilayah",
};

const THREAD_TEMPLATES = [
  {
    id: "case",
    label: "Kasus Klinis",
    text: "Keluhan utama: \nAnamnesis & PF singkat: \nPenunjang utama: \nPertanyaan diskusi: ",
  },
  {
    id: "ukmppd",
    label: "Tanya Soal / UKMPPD",
    text: "Topik / Sistem: \nInti soal atau keraguan: \nOpsi / alasan yang membuat bingung: ",
  },
  {
    id: "osce",
    label: "Tips / Checklist OSCE",
    text: "Stasiun OSCE: \nLangkah krusial / jebakan umum: \nCatatan pengalaman: ",
  },
] as const;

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
        className="whitespace-pre-wrap break-words leading-[1.65] tracking-[-0.006em]"
        style={
          isGreen
            ? {
                color: "var(--dr-forest)",
                borderLeft: "2px solid var(--dr-forest)",
                paddingLeft: "0.7rem",
                marginTop: "0.25rem",
                marginBottom: "0.25rem",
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
  const [, setMemberCount] = useState(initialMemberCount);
  const [posts, setPosts] = useState<FeedPost[]>(initialPosts);
  const [repliesByPost, setRepliesByPost] =
    useState<Record<string, BoardReplyItem[]>>(initialRepliesByPost);

  const [boardMenuOpen, setBoardMenuOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<ThreadSort>("latest");

  const [composerOpen, setComposerOpen] = useState(false);
  const [content, setContent] = useState("");
  const identityMode: IdentityMode = "pseudonymous";
  const [loadingJoin, setLoadingJoin] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [expandedThreads, setExpandedThreads] = useState<Record<string, boolean>>({});
  const [replyBoxPostId, setReplyBoxPostId] = useState<string | null>(null);
  const [replyTargets, setReplyTargets] = useState<Record<string, ReplyTarget | null>>({});
  const [replyDrafts, setReplyDrafts] = useState<Record<string, string>>({});
  const replyIdentity: IdentityMode = "pseudonymous";
  const [replySubmitting, setReplySubmitting] = useState(false);
  const replyReloadAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      replyReloadAbortRef.current?.abort();
    };
  }, []);
  const [replyError, setReplyError] = useState("");
  const [highlightedId, setHighlightedId] = useState<string | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingPostId, setDeletingPostId] = useState<string | null>(null);
  const [statusNotice, setStatusNotice] = useState<{
    tone: "info" | "error";
    text: string;
  } | null>(null);

  const switcherRef = useRef<HTMLDivElement | null>(null);
  const switcherBtnRef = useRef<HTMLButtonElement | null>(null);
  const switcherMenuRef = useRef<HTMLDivElement | null>(null);
  const replyTextareaRef = useRef<HTMLTextAreaElement | null>(null);

  function showNotice(text: string, tone: "info" | "error" = "info") {
    setStatusNotice({ text, tone });
  }

  useEffect(() => {
    if (!statusNotice) return;
    const t = window.setTimeout(() => setStatusNotice(null), 4500);
    return () => window.clearTimeout(t);
  }, [statusNotice]);

  // Dropdown board switcher: fokus awal, navigasi panah, & kembalikan fokus ke pemicu saat Esc/Tab
  useEffect(() => {
    if (!boardMenuOpen) return;
    const menuItems = () =>
      Array.from(
        switcherMenuRef.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? []
      );
    const t = window.setTimeout(() => {
      const items = menuItems();
      const activeEl =
        items.find((el) => el.getAttribute("aria-current") === "page") ?? items[0];
      activeEl?.focus();
    }, 20);

    function onClick(e: MouseEvent) {
      if (switcherRef.current && !switcherRef.current.contains(e.target as Node)) {
        setBoardMenuOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      const items = menuItems();
      if (e.key === "Escape") {
        e.preventDefault();
        setBoardMenuOpen(false);
        window.requestAnimationFrame(() => switcherBtnRef.current?.focus());
        return;
      }
      if (e.key === "Tab") {
        setBoardMenuOpen(false);
        return;
      }
      if (items.length === 0) return;
      const idx = items.indexOf(document.activeElement as HTMLElement);
      if (e.key === "ArrowDown") {
        e.preventDefault();
        items[(idx + 1 + items.length) % items.length]?.focus();
      } else if (e.key === "ArrowUp") {
        e.preventDefault();
        items[(idx - 1 + items.length) % items.length]?.focus();
      } else if (e.key === "Home") {
        e.preventDefault();
        items[0]?.focus();
      } else if (e.key === "End") {
        e.preventDefault();
        items[items.length - 1]?.focus();
      }
    }
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      window.clearTimeout(t);
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [boardMenuOpen]);

  // Auto-fokus kotak balas saat dibuka + pastikan terlihat di layar 375px
  useEffect(() => {
    if (replyBoxPostId && replyTextareaRef.current) {
      replyTextareaRef.current.focus({ preventScroll: true });
      replyTextareaRef.current.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [replyBoxPostId]);

  // Auto-highlight saat mendarat lewat deep-link #t-xxxxxxx
  useEffect(() => {
    let highlightTimer: number | null = null;
    let clearTimer: number | null = null;

    const syncFromHash = () => {
      const hash = window.location.hash.replace(/^#/, "");
      if (!hash.startsWith("t-")) return;
      const targetCode = hash.slice(2).toLowerCase();
      const match = posts.find((p) => shortNo(p.id) === targetCode);
      if (!match) return;

      highlightTimer = window.setTimeout(() => {
        setExpandedThreads((prev) => ({ ...prev, [match.id]: true }));
        setHighlightedId(match.id);
        const el = document.getElementById(hash);
        if (el) {
          el.scrollIntoView({ behavior: "smooth", block: "start" });
          el.focus({ preventScroll: true });
        }
      }, 60);

      clearTimer = window.setTimeout(() => {
        setHighlightedId((cur) => (cur === match.id ? null : cur));
      }, 2200);
    };

    syncFromHash();
    window.addEventListener("hashchange", syncFromHash);
    return () => {
      window.removeEventListener("hashchange", syncFromHash);
      if (highlightTimer !== null) window.clearTimeout(highlightTimer);
      if (clearTimer !== null) window.clearTimeout(clearTimer);
    };
  }, [posts]);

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

  const visiblePosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const filtered = posts.filter((p) => {
      const replies = repliesByPost[p.id] ?? [];
      if (sortBy === "unanswered" && replies.length > 0) return false;
      if (!q) return true;
      const inOp =
        p.content.toLowerCase().includes(q) ||
        (p.author_display_name ?? "").toLowerCase().includes(q) ||
        (p.author_handle ?? "").toLowerCase().includes(q);
      if (inOp) return true;
      return replies.some((r) => r.content.toLowerCase().includes(q));
    });

    if (sortBy === "active") {
      return [...filtered].sort((a, b) => {
        const diff = (repliesByPost[b.id]?.length ?? 0) - (repliesByPost[a.id]?.length ?? 0);
        if (diff !== 0) return diff;
        return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      });
    }
    return filtered;
  }, [posts, repliesByPost, searchQuery, sortBy]);

  function jumpToTarget(targetId?: string, domId?: string) {
    if (targetId) {
      setHighlightedId(targetId);
      window.setTimeout(() => {
        setHighlightedId((cur) => (cur === targetId ? null : cur));
      }, 1800);
    }
    const el = domId ? document.getElementById(domId) : null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
      el.focus({ preventScroll: true });
    }
  }

  async function toggleMembership(openComposerAfter = false) {
    if (isDominion) return;
    setLoadingJoin(true);
    setError("");
    try {
      const res = await fetch(`/api/communities/${slug}/membership`, { method: "POST" });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        const msg = data.error || "Gagal memperbarui keanggotaan.";
        setError(msg);
        showNotice(msg, "error");
        return;
      }
      const next = Boolean(data.joined);
      setJoined(next);
      setMemberCount((c) => Math.max(0, c + (next ? 1 : -1)));
      showNotice(next ? "Berhasil bergabung di ruang ini." : "Kamu keluar dari ruang ini.", "info");
      if (next && openComposerAfter) {
        setComposerOpen(true);
      }
    } catch {
      const msg = "Koneksi terganggu saat memperbarui keanggotaan.";
      setError(msg);
      showNotice(msg, "error");
    } finally {
      setLoadingJoin(false);
    }
  }

  async function submitThread(e?: React.FormEvent) {
    e?.preventDefault();
    if (content.trim().length < 3 || submitting) return;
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
        setSortBy("latest");
      }
      setContent("");
      setComposerOpen(false);
    } catch {
      setError("Koneksi terganggu saat mengirim thread.");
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

  async function submitReply(e: React.FormEvent | null, postId: string) {
    e?.preventDefault();
    const text = (replyDrafts[postId] ?? "").trim();
    if (text.length < 2 || replySubmitting) return;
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
        replyReloadAbortRef.current?.abort();
        const ac = new AbortController();
        replyReloadAbortRef.current = ac;
        const reload = await fetch(`/api/posts/${postId}/comments`, { signal: ac.signal });
        const rdata = await reload.json();
        if (!ac.signal.aborted && reload.ok && Array.isArray(rdata.items)) {
          setRepliesByPost((prev) => ({ ...prev, [postId]: rdata.items }));
        }
      }
      setReplyDrafts((prev) => ({ ...prev, [postId]: "" }));
      setReplyTargets((prev) => ({ ...prev, [postId]: null }));
    } catch (err) {
      if ((err as { name?: string })?.name === "AbortError") return;
      setReplyError("Koneksi terganggu saat mengirim balasan.");
    } finally {
      setReplySubmitting(false);
    }
  }

  async function handleDeletePost(id: string) {
    if (deletingPostId) return;
    setDeletingPostId(id);
    try {
      const res = await fetch(`/api/posts/${id}`, { method: "DELETE" });
      if (res.ok) {
        setPosts((prev) => prev.filter((p) => p.id !== id));
        setConfirmDeleteId(null);
        showNotice("Thread berhasil dihapus.", "info");
      } else {
        showNotice("Gagal menghapus thread.", "error");
      }
    } catch {
      showNotice("Koneksi terganggu saat menghapus thread.", "error");
    } finally {
      setDeletingPostId(null);
    }
  }

  function handleCopyThreadLink(postId: string) {
    const url = `${window.location.origin}/communities/${slug}#t-${shortNo(postId)}`;
    void navigator.clipboard?.writeText(url);
    setCopiedPostId(postId);
    window.setTimeout(() => {
      setCopiedPostId((cur) => (cur === postId ? null : cur));
    }, 1800);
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
            className="inline-flex max-w-full items-center gap-1.5 rounded-lg border px-2.5 py-1 text-[11px] transition hover:border-[var(--dr-forest)]"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-paper)",
              color: "var(--dr-ink)",
            }}
          >
            <CornerUpLeft
              className="h-3 w-3 shrink-0"
              style={{ color: "var(--dr-forest)" }}
              aria-hidden="true"
             strokeWidth={1.75}/>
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
    <div className="space-y-5">
      {statusNotice && (
        <div
          role={statusNotice.tone === "error" ? "alert" : "status"}
          aria-live="polite"
          className="flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2 text-xs font-medium"
          style={{
            borderColor:
              statusNotice.tone === "error" ? "rgba(185, 28, 28, 0.35)" : "var(--dr-forest)",
            backgroundColor:
              statusNotice.tone === "error"
                ? "rgba(185, 28, 28, 0.08)"
                : "var(--dr-surface-soft)",
            color: statusNotice.tone === "error" ? "#b91c1c" : "var(--dr-ink)",
          }}
        >
          <span>{statusNotice.text}</span>
          <button
            type="button"
            onClick={() => setStatusNotice(null)}
            aria-label="Tutup pemberitahuan"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full opacity-75 hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:h-7 sm:w-7"
          >
            <X className="h-3.5 w-3.5" strokeWidth={1.75} />
          </button>
        </div>
      )}

      {/* 1. Prestige Board Switcher Dropdown */}
      {navBoards.length > 0 && (
        <nav
          aria-label="Navigasi ruang komunitas"
          className="flex items-center justify-end text-xs"
        >
          <div ref={switcherRef} className="relative">
            <button
              ref={switcherBtnRef}
              type="button"
              aria-haspopup="menu"
              aria-expanded={boardMenuOpen}
              onClick={() => setBoardMenuOpen((v) => !v)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full border px-3.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[36px]"
              style={{
                borderColor: boardMenuOpen ? "var(--dr-forest)" : "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            >
              <span>Pindah ruang</span>
              <ChevronDown
                className="h-3.5 w-3.5 transition-transform"
                style={{
                  color: "var(--dr-muted)",
                  transform: boardMenuOpen ? "rotate(180deg)" : "rotate(0deg)",
                }}
               strokeWidth={1.75}/>
            </button>

            {boardMenuOpen && (
              <div
                ref={switcherMenuRef}
                role="menu"
                aria-label="Pilih ruang komunitas"
                className="absolute right-0 z-30 mt-2 max-h-72 w-64 overflow-y-auto rounded-2xl border p-1.5 shadow-xl"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                {navBoards.map((b) => {
                  const active = b.slug === slug;
                  return (
                    <Link
                      key={b.slug}
                      role="menuitem"
                      aria-current={active ? "page" : undefined}
                      href={`/communities/${b.slug}`}
                      onClick={() => setBoardMenuOpen(false)}
                      className="flex min-h-[44px] items-center justify-between rounded-xl px-3 py-2 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[36px]"
                      style={{
                        backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                        color: active ? "var(--dr-forest)" : "var(--dr-ink)",
                        fontWeight: active ? 600 : 500,
                      }}
                    >
                      <span className="truncate">{b.name}</span>
                      {active && <Check className="h-3.5 w-3.5 shrink-0"  strokeWidth={1.75}/>}
                    </Link>
                  );
                })}
                <div
                  className="mt-1 border-t pt-1"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <Link
                    role="menuitem"
                    href="/communities"
                    onClick={() => setBoardMenuOpen(false)}
                    className="flex min-h-[44px] items-center rounded-xl px-3 py-2 text-xs font-semibold hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[36px]"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    Lihat semua ruang →
                  </Link>
                </div>
              </div>
            )}
          </div>
        </nav>
      )}

      {/* 2. Masthead Board (Editorial) */}
      <header
        className="rounded-2xl border p-5 sm:p-6"
        style={{
          borderColor: "var(--dr-divider)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className="rounded-full px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-[0.12em]"
                style={{
                  backgroundColor: isDominion
                    ? "rgba(31, 92, 77, 0.14)"
                    : "var(--dr-surface-soft)",
                  color: "var(--dr-forest)",
                }}
              >
                {CAT_LABEL[boardCategory] ?? boardCategory}
              </span>
              <span
                className="dr-tabular inline-flex items-center gap-1 text-xs"
                style={{ color: "var(--dr-muted)" }}
              >
                <Users className="h-3.5 w-3.5" aria-hidden="true"  strokeWidth={1.75}/>
                {posts.length} thread
              </span>
            </div>

            <h1
              className="font-editorial text-2xl leading-tight sm:text-3xl"
              style={{ color: "var(--dr-ink)" }}
            >
              {boardName}
            </h1>

            {boardDescription && (
              <p
                className="max-w-[60ch] text-xs leading-relaxed sm:text-sm"
                style={{ color: "var(--dr-muted)" }}
              >
                {boardDescription}
              </p>
            )}
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">

            {(isDominion ? joined : isLoggedIn) ? (
              <button
                type="button"
                onClick={() => setComposerOpen((v) => !v)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
                style={{
                  backgroundColor: "var(--dr-forest)",
                  color: "var(--dr-on-primary)",
                }}
              >
                {composerOpen ? (
                  <>
                    <X className="h-3.5 w-3.5"  strokeWidth={1.75}/>
                    <span>Tutup Form</span>
                  </>
                ) : (
                  <>
                    <Plus className="h-3.5 w-3.5"  strokeWidth={1.75}/>
                    <span>Mulai Thread</span>
                  </>
                )}
              </button>
            ) : isLoggedIn && !isDominion ? (
              <button
                type="button"
                disabled={loadingJoin}
                onClick={() => void toggleMembership(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-4 text-xs font-semibold shadow-sm transition-opacity hover:opacity-90 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[38px]"
                style={{
                  backgroundColor: "var(--dr-forest)",
                  color: "var(--dr-on-primary)",
                }}
              >
                <Plus className="h-3.5 w-3.5"  strokeWidth={1.75}/>
                <span>{loadingJoin ? "Bergabung..." : "Gabung & Mulai Thread"}</span>
              </button>
            ) : (
              <Link
                href="/auth"
                className="inline-flex min-h-[44px] items-center justify-center rounded-full px-5 text-xs font-semibold transition-opacity hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[38px]"
                style={{
                  backgroundColor: "var(--dr-forest)",
                  color: "var(--dr-on-primary)",
                }}
              >
                Masuk untuk diskusi
              </Link>
            )}
          </div>
        </div>

        {/* Composer Thread dengan Template Klinis & Etika Medis */}
        {composerOpen && (isDominion ? joined : isLoggedIn) && (
          <form
            onSubmit={submitThread}
            className="mt-5 space-y-3.5 rounded-xl border p-4"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-paper)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                <span
                  className="inline-flex items-center gap-1 text-[11px] font-medium"
                  style={{ color: "var(--dr-muted)" }}
                >
                  <FileText className="h-3.5 w-3.5"  strokeWidth={1.75}/>
                  Template:
                </span>
                {THREAD_TEMPLATES.map((tpl) => (
                  <button
                    key={tpl.id}
                    type="button"
                    onClick={() =>
                      setContent((prev) => (prev.trim() ? `${prev.trim()}\n\n${tpl.text}` : tpl.text))
                    }
                    className="rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition hover:border-[var(--dr-forest)]"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                      color: "var(--dr-ink)",
                    }}
                  >
                    + {tpl.label}
                  </button>
                ))}
              </div>
            </div>

            <textarea
              rows={5}
              autoFocus
              value={content}
              onChange={(e) => setContent(e.target.value)}
              onKeyDown={(e) => {
                if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                  void submitThread();
                }
              }}
              placeholder="Tulis topik diskusi, kasus klinis, atau pertanyaan... (pakai > di awal baris untuk sorotan)"
              className="w-full resize-y rounded-xl border p-3.5 text-[16px] leading-relaxed outline-none transition focus:border-[var(--dr-forest)] focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:text-sm"
              style={{
                borderColor: "var(--dr-border)",
                backgroundColor: "var(--dr-surface)",
                color: "var(--dr-ink)",
              }}
            />

            {error && (
              <p className="text-xs font-medium text-red-700 dark:text-red-300">{error}</p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2 text-[11px]">
              <span
                className="inline-flex items-center gap-1.5"
                style={{ color: "var(--dr-muted)" }}
              >
                <ShieldAlert className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--dr-forest)" }}  strokeWidth={1.75}/>
                Pastikan tanpa nama pasien, no. RM, atau foto wajah tanpa izin.
              </span>

              <div className="flex items-center gap-3">
                <span className="hidden sm:inline" style={{ color: "var(--dr-muted)" }}>
                  ⌘/Ctrl + Enter
                </span>
                <button
                  type="submit"
                  disabled={submitting || content.trim().length < 3}
                  className="rounded-full px-5 py-1.5 text-xs font-semibold shadow-sm transition-opacity hover:opacity-95 disabled:opacity-40"
                  style={{
                    backgroundColor: "var(--dr-forest)",
                    color: "var(--dr-on-primary)",
                  }}
                >
                  {submitting ? "Mengirim..." : "Kirim Thread"}
                </button>
              </div>
            </div>
          </form>
        )}
      </header>

      {/* 3. Bar Pencarian & Urutkan Thread */}
      {posts.length > 0 && (
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          <div
            className="flex flex-1 items-center gap-2 rounded-full border px-3.5 py-1.5 sm:max-w-xs"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <Search className="h-3.5 w-3.5 shrink-0" style={{ color: "var(--dr-muted)" }}  strokeWidth={1.75}/>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari di dalam ruang ini..."
              className="min-h-[40px] w-full bg-transparent text-[16px] outline-none sm:min-h-[30px] sm:text-xs"
              style={{ color: "var(--dr-ink)" }}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                aria-label="Hapus pencarian"
                style={{ color: "var(--dr-muted)" }}
              >
                <X className="h-3.5 w-3.5"  strokeWidth={1.75}/>
              </button>
            )}
          </div>

          <div
            role="tablist"
            aria-label="Urutkan diskusi"
            className="inline-flex w-fit items-center gap-1 rounded-full border p-1 text-xs"
            style={{
              borderColor: "var(--dr-divider)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            {(
              [
                { id: "latest", label: "Terbaru" },
                { id: "active", label: "Teraktif" },
                { id: "unanswered", label: "Belum dibalas" },
              ] as const
            ).map((opt) => {
              const active = sortBy === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSortBy(opt.id)}
                  className="inline-flex min-h-[38px] items-center rounded-full px-3 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[32px]"
                  style={{
                    backgroundColor: active ? "var(--dr-surface-soft)" : "transparent",
                    color: active ? "var(--dr-ink)" : "var(--dr-muted)",
                    fontWeight: active ? 600 : 500,
                  }}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 4. Daftar Thread & Balasan */}
      {visiblePosts.length === 0 ? (
        <div
          className="rounded-2xl border px-6 py-14 text-center"
          style={{
            borderColor: "var(--dr-divider)",
            backgroundColor: "var(--dr-surface)",
          }}
        >
          <p className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
            {posts.length === 0
              ? "Belum ada diskusi di ruang ini."
              : "Tidak ada thread yang sesuai filter."}
          </p>
          <p className="mx-auto mt-1.5 max-w-[46ch] text-xs sm:text-sm" style={{ color: "var(--dr-muted)" }}>
            {posts.length === 0
              ? "Ada kasus menarik di jaga atau topik yang ingin dibahas? Mulai thread pertama untuk sejawat lain."
              : "Coba ubah kata kunci pencarian atau pilih tab Terbaru."}
          </p>
          {posts.length === 0 && (isDominion ? joined : isLoggedIn) && (
            <button
              type="button"
              onClick={() => setComposerOpen(true)}
              className="mt-4 inline-flex items-center gap-1.5 rounded-full px-4 py-2 text-xs font-semibold"
              style={{
                backgroundColor: "var(--dr-forest)",
                color: "var(--dr-on-primary)",
              }}
            >
              <Plus className="h-3.5 w-3.5"  strokeWidth={1.75}/>
              Mulai Thread Pertama
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {visiblePosts.map((post) => {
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
            const cleanHandle = post.author_handle?.replace(/^@/, "") ?? "";
            const opSubline = !post.is_anonymous
              ? post.author_affiliation ||
                (post.author_stage ? STAGE_LABEL[post.author_stage] || post.author_stage : "")
              : "";
            const activeTarget = replyTargets[post.id] ?? null;
            const isHighlighted = highlightedId === post.id;

            return (
              <article
                key={post.id}
                id={`t-${opNo}`}
                tabIndex={-1}
                className="scroll-mt-24 rounded-2xl border p-5 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:scroll-mt-28 sm:p-6"
                style={{
                  borderColor: isHighlighted ? "var(--dr-forest)" : "var(--dr-divider)",
                  backgroundColor: "var(--dr-surface)",
                  boxShadow: isHighlighted ? "0 0 0 2px rgba(31, 92, 77, 0.14)" : "none",
                }}
              >
                {/* Header OP */}
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {!post.is_anonymous && post.author_avatar_url ? (
                      <img
                        src={post.author_avatar_url}
                        alt={opName}
                        className="h-9 w-9 shrink-0 rounded-full object-cover"
                      />
                    ) : (
                      <div
                        className="font-editorial flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold"
                        style={{
                          backgroundColor: "var(--dr-surface-soft)",
                          color: "var(--dr-forest)",
                        }}
                      >
                        {post.is_anonymous ? "?" : opName.slice(0, 1).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5 text-xs">
                        {!post.is_anonymous && cleanHandle ? (
                          <Link
                            href={`/u/${cleanHandle}`}
                            className="font-semibold hover:underline"
                            style={{ color: "var(--dr-forest)" }}
                          >
                            {opName}
                          </Link>
                        ) : (
                          <span className="font-semibold" style={{ color: "var(--dr-forest)" }}>
                            {opName}
                          </span>
                        )}
                        {!post.is_anonymous && cleanHandle && (
                          <span style={{ color: "var(--dr-muted)" }}>@{cleanHandle}</span>
                        )}
                        <span style={{ color: "var(--dr-muted)" }}>·</span>
                        <span className="dr-tabular" style={{ color: "var(--dr-muted)" }}>
                          {formatBoardDate(post.created_at)}
                        </span>
                      </div>
                      {opSubline && (
                        <p className="truncate text-[11px]" style={{ color: "var(--dr-muted)" }}>
                          {opSubline}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Aksi OP */}
                  <div className="flex items-center gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => handleCopyThreadLink(post.id)}
                      title="Salin tautan thread"
                      aria-label="Salin tautan thread"
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full border px-2.5 text-[11px] font-medium transition hover:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[32px] sm:min-w-0"
                      style={{
                        borderColor: "var(--dr-divider)",
                        backgroundColor: "var(--dr-paper)",
                        color: copiedPostId === post.id ? "var(--dr-forest)" : "var(--dr-muted)",
                      }}
                    >
                      {copiedPostId === post.id ? (
                        <>
                          <Check className="h-3 w-3"  strokeWidth={1.75}/>
                          <span>Tersalin</span>
                        </>
                      ) : (
                        <>
                          <Share2 className="h-3 w-3"  strokeWidth={1.75}/>
                          <span className="hidden sm:inline">Salin</span>
                        </>
                      )}
                    </button>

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
                      className="inline-flex min-h-[44px] items-center gap-1 rounded-full border px-3 text-[11px] font-semibold transition hover:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[32px]"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-paper)",
                        color: "var(--dr-forest)",
                      }}
                    >
                      <MessageSquare className="h-3 w-3"  strokeWidth={1.75}/>
                      <span>Balas</span>
                      {allReplies.length > 0 && (
                        <span className="dr-tabular opacity-75">({allReplies.length})</span>
                      )}
                    </button>

                    {post.is_owner &&
                      (confirmDeleteId === post.id ? (
                        <div className="inline-flex items-center gap-1.5" role="group" aria-label="Konfirmasi hapus thread">
                          <button
                            type="button"
                            disabled={deletingPostId === post.id}
                            onClick={() => void handleDeletePost(post.id)}
                            className="inline-flex min-h-[44px] items-center gap-1 rounded-full bg-red-600 px-3.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 sm:min-h-[32px] sm:px-3 sm:text-[11px]"
                          >
                            {deletingPostId === post.id && (
                              <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                            )}
                            <span>{deletingPostId === post.id ? "Menghapus..." : "Hapus"}</span>
                          </button>
                          <button
                            type="button"
                            disabled={deletingPostId === post.id}
                            onClick={() => setConfirmDeleteId(null)}
                            className="inline-flex min-h-[44px] items-center rounded-full border px-3 text-xs font-medium focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[32px] sm:px-2.5 sm:text-[11px]"
                            style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
                          >
                            Batal
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(post.id)}
                          aria-label="Hapus thread"
                          className="inline-flex h-11 w-11 items-center justify-center rounded-full transition hover:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:h-8 sm:w-8"
                          style={{ color: "var(--dr-terracotta)" }}
                        >
                          <Trash2 className="h-4 w-4 sm:h-3.5 sm:w-3.5" strokeWidth={1.75} />
                        </button>
                      ))}
                  </div>
                </div>

                {/* Isi OP */}
                <div
                  className="mt-3.5 text-[15px] tracking-[-0.008em]"
                  style={{ color: "var(--dr-ink)" }}
                >
                  {renderModernText(post.content)}
                </div>

                {/* Baris Balasan Tersembunyi / Collapse */}
                {allReplies.length > 4 && (
                  <div className="mt-3.5">
                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={() => {
                        const nextExpanded = !isExpanded;
                        setExpandedThreads((prev) => ({ ...prev, [post.id]: nextExpanded }));
                        if (nextExpanded && allReplies.length > 0) {
                          const firstId = `p-${shortNo(allReplies[0].id)}`;
                          window.setTimeout(() => {
                            const el = document.getElementById(firstId);
                            if (el) {
                              el.scrollIntoView({ behavior: "smooth", block: "start" });
                              el.focus({ preventScroll: true });
                            }
                          }, 50);
                        }
                      }}
                      className="inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-medium transition hover:opacity-85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[32px]"
                      style={{
                        backgroundColor: "var(--dr-surface-soft)",
                        color: "var(--dr-forest)",
                      }}
                    >
                      {omittedCount > 0
                        ? `Lihat ${omittedCount} balasan sebelumnya`
                        : "Ringkas balasan"}
                    </button>
                  </div>
                )}

                {/* Daftar Balasan */}
                {visibleReplies.length > 0 && (
                  <div
                    className="mt-4 space-y-2.5 border-l-2 pl-3.5 sm:pl-5"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    {visibleReplies.map((r) => {
                      const fullIdx = allReplies.findIndex((item) => item.id === r.id);
                      const seqNum = fullIdx >= 0 ? fullIdx + 1 : 1;
                      const seqLabel = `Balasan #${seqNum}`;
                      const rNo = shortNo(r.id);
                      const rName = r.is_anonymous
                        ? "Anonim"
                        : r.author_display_name || r.author_handle || "Sejawat";
                      const rHandle = r.author_handle?.replace(/^@/, "") ?? "";
                      const isReplyHighlighted = highlightedId === r.id;

                      return (
                        <div
                          key={r.id}
                          id={`p-${rNo}`}
                          tabIndex={-1}
                          className="scroll-mt-24 rounded-xl border px-4 py-3 transition focus:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:scroll-mt-28"
                          style={{
                            borderColor: isReplyHighlighted
                              ? "var(--dr-forest)"
                              : "var(--dr-divider)",
                            backgroundColor: isReplyHighlighted
                              ? "var(--dr-surface-soft)"
                              : "var(--dr-paper)",
                          }}
                        >
                          <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className="dr-tabular rounded px-1.5 py-0.5 text-[10.5px] font-semibold"
                                style={{
                                  backgroundColor: "var(--dr-surface)",
                                  color: "var(--dr-muted)",
                                }}
                              >
                                #{seqNum}
                              </span>
                              {!r.is_anonymous && rHandle ? (
                                <Link
                                  href={`/u/${rHandle}`}
                                  className="font-semibold hover:underline"
                                  style={{ color: "var(--dr-forest)" }}
                                >
                                  {rName}
                                </Link>
                              ) : (
                                <span
                                  className="font-semibold"
                                  style={{ color: "var(--dr-forest)" }}
                                >
                                  {rName}
                                </span>
                              )}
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
                              className="inline-flex min-h-[44px] items-center rounded-full border px-3 text-[11px] font-medium transition hover:border-[var(--dr-forest)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:min-h-[28px] sm:px-2.5"
                              style={{
                                borderColor: "var(--dr-border)",
                                color: "var(--dr-forest)",
                                backgroundColor: "var(--dr-surface)",
                              }}
                            >
                              Balas
                            </button>
                          </div>

                          <div className="text-[13.5px]" style={{ color: "var(--dr-ink)" }}>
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
                  <div className="scroll-mt-24 scroll-mb-24 mt-4 border-l-2 pl-3.5 sm:scroll-mt-28 sm:pl-5" style={{ borderColor: "var(--dr-forest)" }}>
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
                        className="space-y-2.5 rounded-xl border p-3.5"
                        style={{
                          borderColor: "var(--dr-border)",
                          backgroundColor: "var(--dr-paper)",
                        }}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <CornerUpLeft
                              className="h-3.5 w-3.5 shrink-0"
                              style={{ color: "var(--dr-forest)" }}
                             strokeWidth={1.75}/>
                            <span
                              className="font-semibold"
                              style={{ color: "var(--dr-ink)" }}
                            >
                              {activeTarget?.id
                                ? `Balas ${activeTarget.seqLabel} · ${activeTarget.label}`
                                : `Balas Thread · ${opName}`}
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

                          <div className="flex flex-wrap items-center gap-2">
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
                                Ke thread utama
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => setReplyBoxPostId(null)}
                              aria-label="Tutup form balasan"
                              className="inline-flex h-11 w-11 items-center justify-center rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] sm:h-7 sm:w-7"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              <X className="h-3.5 w-3.5" strokeWidth={1.75} />
                            </button>
                          </div>
                        </div>

                        <textarea
                          ref={replyTextareaRef}
                          rows={3}
                          value={replyDrafts[post.id] ?? ""}
                          onChange={(e) =>
                            setReplyDrafts((prev) => ({
                              ...prev,
                              [post.id]: e.target.value,
                            }))
                          }
                          onKeyDown={(e) => {
                            if ((e.metaKey || e.ctrlKey) && e.key === "Enter") {
                              void submitReply(null, post.id);
                            }
                          }}
                          placeholder="Tulis balasan sejawat... (pakai > untuk kutipan sorotan)"
                          className="w-full resize-y rounded-xl border p-3 text-[16px] leading-relaxed outline-none transition focus:border-[var(--dr-forest)] focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:p-2.5 sm:text-xs"
                          style={{
                            borderColor: "var(--dr-border)",
                            backgroundColor: "var(--dr-surface)",
                            color: "var(--dr-ink)",
                          }}
                        />

                        {replyError && (
                          <p className="text-xs font-medium text-red-700 dark:text-red-300">
                            {replyError}
                          </p>
                        )}

                        <div className="flex items-center justify-between text-[11px]">
                          <span style={{ color: "var(--dr-muted)" }}>
                            ⌘/Ctrl + Enter untuk kirim cepat
                          </span>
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
