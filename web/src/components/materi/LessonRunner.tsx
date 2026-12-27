"use client";

import { useRouter } from "next/navigation";
import { AnimatedNumber } from "@/components/ui/AnimatedNumber";
import { DEFAULT_PASSING_SCORE } from "@/lib/feed-and-raport";
import { ModalPortal } from "@/components/ui/ModalPortal";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { ArrowLeft, ArrowRight, Check, List, Lock, Share2, Star, X } from "lucide-react";
import { BrotyPortrait, scoreToBrotyEmotion } from "@/components/broty/BrotyPortrait";
import { ComingSoonSeyaCard } from "@/components/materi/ComingSoonSeyaCard";
import type { LessonItem, PublicQuizQuestion } from "@/lib/content/obsidian";


const SPOTLIGHT_STOPWORDS = new Set([
  "yang", "adalah", "berikut", "pada", "dengan", "kecuali", "pernyataan",
  "benar", "salah", "untuk", "dalam", "dari", "atau", "dan", "terutama",
  "disebabkan", "oleh", "menunjukkan", "paling", "tepat", "satu", "pilih",
  "jawaban", "sebagai", "memiliki", "terjadi", "akibat", "karena", "dapat",
  "pasien", "klinis", "kasus", "seorang", "datang", "keluhan", "pemeriksaan",
  "tindakan", "langkah", "terapi", "diagnosis", "manakah", "apakah", "tersebut",
]);

function extractSpotlightKeywords(text: string): string[] {
  const plain = text
    .replace(/<[^>]+>/g, " ")
    .toLowerCase()
    .replace(/[^a-z0-9\u00c0-\u024f\s-]/g, " ");
  const seen = new Set<string>();
  const out: string[] = [];
  for (const w of plain.split(/\s+/)) {
    if (w.length >= 4 && !SPOTLIGHT_STOPWORDS.has(w) && !seen.has(w)) {
      seen.add(w);
      out.push(w);
    }
  }
  return out;
}

export interface GradeResult {
  score: number;
  correct: number;
  total: number;
  wrongNums: number[];
  idkNums?: number[];
  timedOut: boolean;
  saved: boolean;
  correctAnswers?: Record<number, string>;
  explanations?: Record<number, string>;
  pointsEarned?: number;
  alreadyLocked?: boolean;
}

export function sanitizeLessonHtml(html: string): string {
  return html
    .replace(/&lt;br\s*\/?&gt;/gi, "<br />")
    .replace(/([A-Za-z0-9])<br\s*\/?>/gi, "$1<br />")
    .replace(/\\{1,2}uparrow(?![a-zA-Z])/g, "↑")
    .replace(/\\{1,2}downarrow(?![a-zA-Z])/g, "↓")
    .replace(/\\{1,2}rightarrow(?![a-zA-Z])/g, "→")
    .replace(/\\{1,2}leftarrow(?![a-zA-Z])/g, "←")
    .replace(/\\{1,2}leftrightarrow(?![a-zA-Z])/g, "↔")
    .replace(/\\&/g, "&")
    .replace(/\\text\{([^{}]+)\}/g, "$1");
}

function formatMMSS(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, "0");
  const ss = String(s % 60).padStart(2, "0");
  return `${mm}:${ss}`;
}

function extractDifficultyTag(rawHtml: string): {
  level: "Mudah" | "Sedang" | "Sulit" | null;
  cleanHtml: string;
} {
  const match = rawHtml.match(/^\s*(?:<[^>]+>\s*)*\[(Mudah|Sedang|Sulit)\]\s*/i);
  if (!match) {
    return { level: null, cleanHtml: rawHtml };
  }
  const normalized = match[1].charAt(0).toUpperCase() + match[1].slice(1).toLowerCase();
  const level = (normalized === "Mudah" || normalized === "Sedang" || normalized === "Sulit")
    ? normalized
    : null;
  return {
    level,
    cleanHtml: rawHtml.replace(match[0], ""),
  };
}

function DifficultyPill({ level }: { level: "Mudah" | "Sedang" | "Sulit" | null }) {
  if (!level) return null;
  const styles =
    level === "Mudah"
      ? {
          bg: "rgba(37, 76, 67, 0.10)",
          border: "rgba(37, 76, 67, 0.28)",
          color: "var(--dr-forest)",
          dot: "#254C43",
        }
      : level === "Sedang"
      ? {
          bg: "rgba(199, 123, 91, 0.14)",
          border: "rgba(199, 123, 91, 0.36)",
          color: "#9a4f32",
          dot: "#C77B5B",
        }
      : {
          bg: "rgba(41, 46, 43, 0.08)",
          border: "rgba(41, 46, 43, 0.26)",
          color: "var(--dr-ink)",
          dot: "#292E2B",
        };



  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase"
      style={{
        backgroundColor: styles.bg,
        borderColor: styles.border,
        color: styles.color,
      }}
    >
      <span
        aria-hidden="true"
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: styles.dot }}
      />
      {level}
    </span>
  );
}

interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

function buildArticleWithToc(rawHtml: string): { html: string; toc: TocItem[] } {
  const toc: TocItem[] = [];
  let idx = 0;
  const html = rawHtml.replace(
    /<h([23])([^>]*)>([\s\S]*?)<\/h>/gi,
    (match, levelStr: string, attrs: string, inner: string) => {
      const plain = inner
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&nbsp;/g, " ")
        .trim();
      if (!plain) return match;
      idx += 1;
      const slugBase = plain
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 42);
      const id = `sec-${idx}-${slugBase || "bagian"}`;
      toc.push({ id, text: plain, level: levelStr === "3" ? 3 : 2 });
      const cleanAttrs = attrs.replace(/\s+id=(["']).*?/i, "");
      return `<h${levelStr}${cleanAttrs} id="${id}">${inner}</h${levelStr}>`;
    }
  );
  const wrappedHtml = html.replace(
    /<table\b[\s\S]*?<\/table>/gi,
    (tableHtml) => `<div class="dr-table-wrap">${tableHtml}</div>`
  );
  return { html: wrappedHtml, toc };
}

function shuffleWithSeed<T>(items: readonly T[], seed: number): T[] {
  const arr = [...items];
  let s = (seed || 1) >>> 0;
  for (let i = arr.length - 1; i > 0; i--) {
    s = (s * 1664525 + 1013904223) >>> 0;
    const j = s % (i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function LessonRunner({
  lesson,
  quiz,
  initialPreResult = null,
  initialPostResult = null,
  initialPostAnswers = {},
  initialCompleted = false,
  initialReflection = "",
  isAdminBypass = false,
}: {
  lesson: LessonItem;
  quiz: PublicQuizQuestion[];
  initialPreResult?: GradeResult | null;
  initialPostResult?: GradeResult | null;
  initialPostAnswers?: Record<string, string>;
  initialCompleted?: boolean;
  initialReflection?: string;
  isAdminBypass?: boolean;
}) {
  const hasQuiz = quiz.length > 0;

  useEffect(() => {
    try {
      window.localStorage.setItem(
        "dirumah_last_lesson_v1",
        JSON.stringify({
          fullSlug: lesson.fullSlug,
          title: lesson.title,
          systemName: lesson.systemName,
          group: lesson.group,
        })
      );
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [lesson.fullSlug, lesson.title, lesson.systemName, lesson.group]);

  useEffect(() => {
    const syncTableHints = () => {
      document.querySelectorAll<HTMLElement>(".dr-table-wrap").forEach((wrap) => {
        const overflows = wrap.scrollWidth > wrap.clientWidth + 6;
        wrap.dataset.scrollable = overflows ? "true" : "false";
      });
    };
    const t = window.setTimeout(syncTableHints, 120);
    window.addEventListener("resize", syncTableHints, { passive: true });
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", syncTableHints);
    };
  }, [lesson.fullSlug]);
  const durationSec = Math.max(5, quiz.length) * 60;

  const initialStage: "pretest" | "material" | "posttest" =
    !hasQuiz || isAdminBypass || initialCompleted || initialPostResult?.alreadyLocked
      ? "material"
      : initialPostResult
        ? "posttest"
        : initialPreResult
          ? "material"
          : "pretest";

  const [stage, setStage] = useState<"pretest" | "material" | "posttest">(initialStage);
  const router = useRouter();
  const [zoomImg, setZoomImg] = useState<{ src: string; alt: string } | null>(null);
  const [zoomScale, setZoomScale] = useState<1 | 2>(1);
  const [readScale, setReadScale] = useState<0.92 | 1 | 1.12>(1);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      try {
        const saved = window.localStorage.getItem("dirumah_read_scale_v1");
        if (saved === "0.92") setReadScale(0.92);
        else if (saved === "1.12") setReadScale(1.12);
      } catch {
        // Abaikan jika localStorage tidak tersedia
      }
    });
    return () => window.cancelAnimationFrame(rafId);
  }, []);

  useEffect(() => {
    try {
      window.localStorage.setItem("dirumah_read_scale_v1", String(readScale));
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [readScale]);

  useEffect(() => {
    if (!zoomImg) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setZoomImg(null);
        setZoomScale(1);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [zoomImg]);
  const readingMinutes = Math.max(
    1,
    Math.round(
      lesson.html
        .replace(/<[^>]+>/g, " ")
        .trim()
        .split(/\s+/)
        .filter(Boolean).length / 200
    )
  );
  const [preStarted, setPreStarted] = useState(false);
  const [postStarted, setPostStarted] = useState(false);

  const [preAnswers, setPreAnswers] = useState<Record<string, string>>({});
  const [postAnswers, setPostAnswers] = useState<Record<string, string>>(initialPostAnswers);

  const [preResult, setPreResult] = useState<GradeResult | null>(initialPreResult);
  const [postResult, setPostResult] = useState<GradeResult | null>(initialPostResult);

  const quizStorageKey = `dr_lesson_quiz:${lesson.systemSlug}/${lesson.slug}`;

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(quizStorageKey);
      if (!raw) return;
      const parsed = JSON.parse(raw) as {
        preResult?: GradeResult | null;
        postResult?: GradeResult | null;
        preAnswers?: Record<string, string>;
        postAnswers?: Record<string, string>;
      };
      if (!initialPreResult && parsed.preResult) {
        queueMicrotask(() => {
          setPreResult(parsed.preResult!);
          if (!initialPostResult && !parsed.postResult) {
            setStage("material");
          }
        });
      } else if (!initialPreResult && parsed.preAnswers && Object.keys(parsed.preAnswers).length > 0) {
        queueMicrotask(() => {
          setPreAnswers((prev) => (Object.keys(prev).length === 0 ? parsed.preAnswers! : prev));
        });
      }
      if (!initialPostResult && parsed.postResult) {
        queueMicrotask(() => {
          setPostResult(parsed.postResult!);
          if (parsed.postAnswers) setPostAnswers(parsed.postAnswers);
          if (!isAdminBypass && !parsed.postResult?.alreadyLocked && !initialCompleted) setStage("posttest");
        });
      } else if (!initialPostResult && parsed.postAnswers && Object.keys(parsed.postAnswers).length > 0) {
        queueMicrotask(() => {
          setPostAnswers((prev) => (Object.keys(prev).length === 0 ? parsed.postAnswers! : prev));
        });
      }
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }, [initialCompleted, initialPostResult, initialPreResult, isAdminBypass, quizStorageKey]);

  useEffect(() => {
    const hasDraft =
      Object.keys(preAnswers).length > 0 || Object.keys(postAnswers).length > 0;
    if (!preResult && !postResult && !hasDraft) return;
    try {
      window.localStorage.setItem(
        quizStorageKey,
        JSON.stringify({ preResult, postResult, preAnswers, postAnswers })
      );
    } catch {
      // Abaikan jika kuota penyimpanan penuh
    }
  }, [postAnswers, postResult, preAnswers, preResult, quizStorageKey]);

  const [remainingSec, setRemainingSec] = useState<number>(durationSec);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [preQuestionIdx, setPreQuestionIdx] = useState(0);
  const [preNavOpen, setPreNavOpen] = useState(false);
  const [preReviewMode, setPreReviewMode] = useState(false);
  const [postQuestionIdx, setPostQuestionIdx] = useState(0);
  const [postNavOpen, setPostNavOpen] = useState(false);
  const [postReviewMode, setPostReviewMode] = useState(false);

  // DR_QUIZ_KEYBOARD_SHORTCUTS: pintasan keyboard ala Anki untuk sesi Pretest & Posttest di desktop
  useEffect(() => {
    const isPreActive = stage === "pretest" && preStarted && !preResult && !preReviewMode;
    const isPostActive = stage === "posttest" && postStarted && !postResult && !postReviewMode;
    if (!isPreActive && !isPostActive) return;

    const currentIndex = isPreActive ? preQuestionIdx : postQuestionIdx;
    const currentQ = quiz[currentIndex];
    if (!currentQ) return;

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      const key = e.key;
      const lower = key.toLowerCase();
      const optionLetters = Object.keys(currentQ.options ?? {});
      const digitMap: Record<string, string> = {
        "1": "A",
        "2": "B",
        "3": "C",
        "4": "D",
        "5": "E",
      };
      const mapped = digitMap[key] ?? (lower.length === 1 ? lower.toUpperCase() : "");

      if (mapped && optionLetters.includes(mapped)) {
        e.preventDefault();
        if (isPreActive) {
          setPreAnswers((prev) => ({ ...prev, [String(currentQ.num)]: mapped }));
        } else {
          setPostAnswers((prev) => ({ ...prev, [String(currentQ.num)]: mapped }));
        }
        return;
      }

      if (key === "ArrowRight" || key === "Enter") {
        if (currentIndex < quiz.length - 1) {
          e.preventDefault();
          if (isPreActive) setPreQuestionIdx((i) => Math.min(quiz.length - 1, i + 1));
          else setPostQuestionIdx((i) => Math.min(quiz.length - 1, i + 1));
        }
      } else if (key === "ArrowLeft") {
        if (currentIndex > 0) {
          e.preventDefault();
          if (isPreActive) setPreQuestionIdx((i) => Math.max(0, i - 1));
          else setPostQuestionIdx((i) => Math.max(0, i - 1));
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    postQuestionIdx,
    postResult,
    postReviewMode,
    postStarted,
    preQuestionIdx,
    preResult,
    preReviewMode,
    preStarted,
    quiz,
    stage,
  ]);
  const [tocOpen, setTocOpen] = useState(false);
  const [readProgress, setReadProgress] = useState(0);
  const [tocItems, setTocItems] = useState<Array<{ id: string; text: string; level: number }>>([]);
  const [miniTocOpen, setMiniTocOpen] = useState(false);
  const [activeFootnote, setActiveFootnote] = useState<{ id: string; text: string } | null>(null);
  const [totalReadMins, setTotalReadMins] = useState<number>(0);
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);
  const [resumeY, setResumeY] = useState<number | null>(null);

  useEffect(() => {
    if (stage !== "material") return;
    const posKey = `dr-read-pos:${window.location.pathname}`;

    const raf = window.requestAnimationFrame(() => {
      try {
        const raw = Number(window.localStorage.getItem(posKey) ?? "0");
        if (Number.isFinite(raw) && raw > 360 && window.scrollY < 180) {
          setResumeY(raw);
        }
      } catch {
        // Abaikan jika storage dibatasi
      }
    });

    let timer: number | null = null;
    const onScroll = () => {
      if (timer !== null) return;
      timer = window.setTimeout(() => {
        timer = null;
        try {
          if (window.scrollY > 240) {
            window.localStorage.setItem(posKey, String(Math.round(window.scrollY)));
          }
        } catch {
          // Abaikan
        }
      }, 400);
    };

    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.cancelAnimationFrame(raf);
      if (timer !== null) window.clearTimeout(timer);
      window.removeEventListener("scroll", onScroll);
    };
  }, [stage]);

  useEffect(() => {
    const raf = window.requestAnimationFrame(() => {
      const article = document.querySelector(".dr-article-content");
      const text = article?.textContent?.trim() ?? "";
      const words = text ? text.split(/\s+/).length : 0;
      setTotalReadMins(words > 0 ? Math.max(1, Math.ceil(words / 200)) : 0);

      try {
        const key = `dr-pinned-sections:${window.location.pathname}`;
        const saved = JSON.parse(window.localStorage.getItem(key) ?? "[]");
        if (Array.isArray(saved)) setPinnedIds(saved.filter((x): x is string => typeof x === "string"));
      } catch {
        // Abaikan jika storage dibatasi browser
      }
    });
    return () => window.cancelAnimationFrame(raf);
  }, [stage]);

  const togglePinSection = (id: string) => {
    setPinnedIds((prev) => {
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      try {
        window.localStorage.setItem(`dr-pinned-sections:${window.location.pathname}`, JSON.stringify(next));
      } catch {
        // Abaikan jika storage penuh
      }
      return next;
    });
  };

  useEffect(() => {
    const onFootnoteClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement | null)?.closest(".dr-article-content [data-fn]") as HTMLElement | null;
      if (!target) return;
      const id = target.dataset.fn ?? "";
      const article = target.closest(".dr-article-content");
      const fnItem = Array.from(article?.querySelectorAll(".dr-footnotes li") ?? []).find((li) =>
        (li.textContent ?? "").includes(`[${id}]`)
      );
      if (fnItem) {
        e.preventDefault();
        setActiveFootnote({ id, text: (fnItem.textContent ?? "").replace(`[${id}]`, "").trim() });
      }
    };
    document.addEventListener("click", onFootnoteClick);
    return () => document.removeEventListener("click", onFootnoteClick);
  }, []);
  const [zenMode, setZenMode] = useState(false);
  const [shareCopied, setShareCopied] = useState(false);

  async function handleSharePosttestResult() {
    if (!postResult) return;
    const url = typeof window !== "undefined" ? window.location.href : "https://di-rumah.com";
    const text = `Baru saja menyelesaikan Posttest "${lesson.title}" di di-rumah dengan skor ${postResult.score}% (${postResult.correct}/${postResult.total} benar).`;
    try {
      if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
        await navigator.share({ title: `Skor Posttest · ${lesson.title}`, text, url });
        return;
      }
      if (typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${text} ${url}`);
        setShareCopied(true);
        window.setTimeout(() => setShareCopied(false), 2200);
      }
    } catch {
      // Pengguna membatalkan dialog share
    }
  }
  const isZenActive = zenMode && stage === "material";

  useEffect(() => {
    if (isZenActive) {
      document.documentElement.dataset.zen = "1";
    } else {
      delete document.documentElement.dataset.zen;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isZenActive) {
        setZenMode(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => {
      delete document.documentElement.dataset.zen;
      window.removeEventListener("keydown", onKeyDown);
    };
  }, [isZenActive]);

  useEffect(() => {
    const rafId = window.requestAnimationFrame(() => {
      if (stage !== "material") {
        setTocItems([]);
        setMiniTocOpen(false);
        return;
      }
      const container = articleBodyRef.current;
      if (!container) return;
      const headings = Array.from(container.querySelectorAll("h2, h3"));
      const items: Array<{ id: string; text: string; level: number }> = [];
      headings.forEach((h, idx) => {
        const text = (h.textContent ?? "").trim();
        if (!text) return;
        let id = h.id;
        if (!id) {
          const slug = text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "")
            .slice(0, 48);
          id = `bab-${idx + 1}-${slug || "bagian"}`;
          h.id = id;
        }
        items.push({ id, text, level: h.tagName === "H3" ? 3 : 2 });
      });
      setTocItems(items);
    });
    return () => window.cancelAnimationFrame(rafId);
  }, [stage, lesson.html]);
  const articleBodyRef = useRef<HTMLDivElement | null>(null);
  const [spotlightHits, setSpotlightHits] = useState<Record<number, string>>({});

  const { html: articleHtml, toc: articleToc } = useMemo(
    () => buildArticleWithToc(lesson.html),
    [lesson.html]
  );

  useEffect(() => {
    const container = articleBodyRef.current;
    if (!container || stage !== "material") return;

    // Bersihkan sorotan lama
    container.querySelectorAll(".seya-spotlight-badge").forEach((el) => el.remove());
    container.querySelectorAll(".seya-spotlight-hit").forEach((el) => {
      el.classList.remove("seya-spotlight-hit");
      if (el.id.startsWith("seya-spot-")) el.removeAttribute("id");
    });

    const wrongNums = preResult?.wrongNums ?? [];
    if (wrongNums.length === 0 || postResult) {
      const id = window.requestAnimationFrame(() => setSpotlightHits({}));
      return () => window.cancelAnimationFrame(id);
    }

    const candidates = Array.from(
      container.querySelectorAll<HTMLElement>("p, li, blockquote, tbody tr")
    ).filter((el) => {
      const txt = (el.textContent ?? "").trim();
      return txt.length >= 30 && !el.closest(".seya-callout, .dr-seya-callout, figcaption");
    });

    const usedEls = new Set<HTMLElement>();
    const hits: Record<number, string> = {};

    for (const qNum of wrongNums) {
      const q = quiz.find((item) => item.num === qNum);
      if (!q) continue;
      const combined = `${q.question} ${Object.values(q.options ?? {}).join(" ")}`;
      const keywords = extractSpotlightKeywords(combined);
      if (keywords.length === 0) continue;

      let bestEl: HTMLElement | null = null;
      let bestScore = 0;

      for (const el of candidates) {
        if (usedEls.has(el)) continue;
        const lower = (el.textContent ?? "").toLowerCase();
        let score = 0;
        for (const kw of keywords) {
          if (lower.includes(kw)) score += kw.length >= 7 ? 2 : 1;
        }
        if (score > bestScore) {
          bestScore = score;
          bestEl = el;
        }
      }

      if (bestEl && bestScore >= 2) {
        usedEls.add(bestEl);
        const spotId = `seya-spot-${qNum}`;
        bestEl.id = spotId;
        bestEl.classList.add("seya-spotlight-hit");

        const badge = document.createElement("span");
        badge.className = "seya-spotlight-badge";
        badge.textContent = `Fokus Pretest #${qNum}`;
        if (bestEl.tagName === "TR" && bestEl.firstElementChild) {
          bestEl.firstElementChild.prepend(badge);
        } else {
          bestEl.prepend(badge);
        }
        hits[qNum] = spotId;
      }
    }

    const raf = window.requestAnimationFrame(() => setSpotlightHits(hits));
    return () => window.cancelAnimationFrame(raf);
  }, [stage, articleHtml, preResult, postResult, quiz]);

  useEffect(() => {
    if (stage !== "material") {
      const id = window.requestAnimationFrame(() => setReadProgress(0));
      return () => window.cancelAnimationFrame(id);
    }
    const onScroll = () => {
      const doc = document.documentElement;
      const maxScroll = Math.max(1, doc.scrollHeight - window.innerHeight);
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / maxScroll) * 100)));
      setReadProgress(pct);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [stage]);

  const [shareNote, setShareNote] = useState(initialReflection);
  const [showScoreInFeed, setShowScoreInFeed] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [, setMaterialCompleted] = useState(Boolean(initialStage === "posttest"));
  const [isRetakeAttempt, setIsRetakeAttempt] = useState(false);
  const [retakeSeed] = useState(0);
  const [sharedDone, setSharedDone] = useState(
    Boolean(initialCompleted || initialPostResult?.alreadyLocked)
  );
  const [shareError, setShareError] = useState("");
  const [remedialPopupOpen, setRemedialPopupOpen] = useState(false);
  const [, setAutoUploadTriggered] = useState(false);

  const deadlineRef = useRef<number | null>(null);
  const lockedRef = useRef<boolean>(false);

  const submitQuiz = useCallback(
    async (mode: "pretest" | "posttest", timedOut: boolean) => {
      if (lockedRef.current) return;
      const ans = mode === "pretest" ? preAnswers : postAnswers;

      if (!timedOut) {
        const missing = quiz.filter((q) => !ans[String(q.num)]).map((q) => q.num);
        if (missing.length > 0) {
          setErrorMsg(
            `Masih ada ${missing.length} soal belum dipilih (No. ${missing.slice(0, 6).join(", ")}).`
          );
          return;
        }
      }

      lockedRef.current = true;
      setSubmitting(true);
      setErrorMsg("");

      try {
        const elapsed = timedOut ? durationSec : Math.max(1, durationSec - remainingSec);
        const res = await fetch("/api/quiz/submit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            systemSlug: lesson.systemSlug,
            lessonSlug: lesson.slug,
            lessonTitle: lesson.title,
            systemName: lesson.systemName,
            mode,
            answers: ans,
            timedOut,
            durationSec: elapsed,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          lockedRef.current = false;
          setErrorMsg(data.error || "Gagal mengirim jawaban.");
          return;
        }

        const graded: GradeResult = {
          score: data.score,
          correct: data.correct,
          total: data.total,
          wrongNums: data.wrongNums ?? [],
          timedOut: Boolean(data.timedOut),
          saved: Boolean(data.saved),
          correctAnswers: data.correctAnswers,
          explanations: data.explanations,
          pointsEarned: Number(data.pointsEarned ?? 0),
          alreadyLocked: Boolean(data.alreadyLocked),
        };

        deadlineRef.current = null;
        if (mode === "pretest") {
          setPreResult(graded);
          setStage("material");
          window.dispatchEvent(new CustomEvent("dirumah:pretest-submitted", { detail: { score: graded.score } }));
        } else {
          setPostResult(graded);
          window.dispatchEvent(new CustomEvent("dirumah:posttest-submitted", { detail: { score: graded.score } }));
          if (graded.score < DEFAULT_PASSING_SCORE) {
            setRemedialPopupOpen(true);
          }
          if (data.autoPostedToFeed) {
            setSharedDone(true);
          }
        }
      } catch {
        lockedRef.current = false;
        setErrorMsg("Koneksi bermasalah. Coba kirim ulang.");
      } finally {
        setSubmitting(false);
      }
    },
    [durationSec, lesson.slug, lesson.systemName, lesson.systemSlug, lesson.title, postAnswers, preAnswers, quiz, remainingSec]
  );

  const activeMode =
    stage === "pretest" && preStarted && !preResult
      ? "pretest"
      : stage === "posttest" && postStarted && !postResult
        ? "posttest"
        : null;


  const mustFinishPosttest = hasQuiz && Boolean(preResult) && !postResult;
  const shouldWarnBeforeLeave =
    hasQuiz && ((preStarted && !preResult) || mustFinishPosttest);

  useEffect(() => {
    if (!shouldWarnBeforeLeave) return;

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    const handleDocumentClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank") return;

      const url = new URL(anchor.href, window.location.href);
      const isSamePageHash =
        url.origin === window.location.origin &&
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      if (isSamePageHash) return;

      const ok = window.confirm(
        "Pretest sudah dikunci, tetapi Posttest belum selesai. Jika keluar sekarang, nilai akhir dan poin belum masuk ke Raport & Ranking. Tetap keluar?"
      );
      if (!ok) {
        e.preventDefault();
        e.stopPropagation();
      }
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    document.addEventListener("click", handleDocumentClick, true);
    return () => {
      window.removeEventListener("beforeunload", handleBeforeUnload);
      document.removeEventListener("click", handleDocumentClick, true);
    };
  }, [shouldWarnBeforeLeave]);

  useEffect(() => {
    if (!activeMode || !deadlineRef.current) return;
    const id = window.setInterval(() => {
      const rem = Math.ceil(((deadlineRef.current ?? Date.now()) - Date.now()) / 1000);
      if (rem <= 0) {
        setRemainingSec(0);
        window.clearInterval(id);
        void submitQuiz(activeMode, true);
      } else {
        setRemainingSec(rem);
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [activeMode, submitQuiz]);

  function startTimedMode(mode: "pretest" | "posttest") {
    if ((mode === "pretest" && preResult) || (mode === "posttest" && postResult)) return;
    lockedRef.current = false;
    setErrorMsg("");
    setRemainingSec(durationSec);
    deadlineRef.current = Date.now() + durationSec * 1000;
    if (mode === "pretest") setPreStarted(true);
    else setPostStarted(true);
  }

  const focusReflectionRequired = useCallback(() => {
    const el = document.getElementById("posttest-reflection-input") as HTMLTextAreaElement | null;
    if (!el) {
      setShareError("");
      return false;
    }
    setShareError("Tulis catatan refleksi posttest terlebih dahulu sebelum keluar ke Feed.");
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    window.setTimeout(() => el.focus(), 120);
    return true;
  }, []);

  useEffect(() => {
    /* REFLECTION_EXIT_GUARD */
    if (!postResult || sharedDone || initialCompleted || postResult.alreadyLocked || shareNote.trim().length > 0) return;

    const handleExitClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0) return;
      if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a[href]") as HTMLAnchorElement | null;
      if (!anchor || anchor.target === "_blank") return;

      const url = new URL(anchor.href, window.location.href);
      const isSamePage =
        url.origin === window.location.origin &&
        url.pathname === window.location.pathname &&
        url.search === window.location.search;
      if (isSamePage) return;

      const hasInput = Boolean(document.getElementById("posttest-reflection-input"));
      if (hasInput) {
        e.preventDefault();
        e.stopPropagation();
        focusReflectionRequired();
      }
    };

    document.addEventListener("click", handleExitClick, true);
    return () => {
      document.removeEventListener("click", handleExitClick, true);
    };
  }, [initialCompleted, postResult, shareNote, sharedDone, focusReflectionRequired]);

  async function finishPosttestAndPublish() {
    if (!postResult || sharing || sharedDone || isLocked) return;
    const trimmedNote = shareNote.trim();
    if (!trimmedNote && document.getElementById("posttest-reflection-input")) {
      focusReflectionRequired();
      return;
    }
    setSharing(true);
    setShareError("");
    try {
      const res = await fetch("/api/quiz/finish", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemSlug: lesson.systemSlug,
          lessonSlug: lesson.slug,
          lessonTitle: lesson.title,
          systemName: lesson.systemName,
          materialCompleted: true,
          reflection: trimmedNote,
          showScoreInFeed,
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.ok) {
        setShareError(data.error || "Gagal menyelesaikan dan memposting skor ke Feed.");
      } else {
        setMaterialCompleted(true);
        setSharedDone(true);
        router.push("/feed");
      }
    } catch {
      setShareError("Terjadi gangguan jaringan saat menyelesaikan posttest.");
    } finally {
      setSharing(false);
    }
  }

  function handleRetakePosttest() {
    setRemedialPopupOpen(false);
    setAutoUploadTriggered(false);
    setSharedDone(false);
    setIsRetakeAttempt(true);
    setMaterialCompleted(true);
    setPostAnswers({});
    setPostResult(null);
    setPostStarted(false);
    setShareError("");
    try {
      window.localStorage.setItem(
        quizStorageKey,
        JSON.stringify({ preResult, postResult: null, preAnswers, postAnswers: {} })
      );
    } catch {
      // Abaikan jika localStorage tidak tersedia
    }
  }

  const isLocked = Boolean(sharedDone || initialCompleted || postResult?.alreadyLocked);


  // DR_AUTO_TABLE_COL_WIDTH
  useEffect(() => {
    const container = articleBodyRef.current;
    if (!container) return;

    const tables = container.querySelectorAll("table");
    tables.forEach((table: Element) => {
      const htmlTable = table as HTMLTableElement;
      const rows = Array.from(htmlTable.rows);
      if (rows.length === 0) return;

      const colCount = Math.max(...rows.map((r) => r.cells.length));
      const maxWordCh = Array.from({ length: colCount }, () => 0);

      rows.forEach((row) => {
        Array.from(row.cells).forEach((cell, idx) => {
          const text = (cell.textContent || "").trim();
          const words = text.split(/\s+/);
          for (const w of words) {
            const cleanLen = w.replace(/[^\p{L}\p{N}-]/gu, "").length;
            if (cleanLen > maxWordCh[idx]) {
              maxWordCh[idx] = cleanLen;
            }
          }
        });
      });

      const parent = htmlTable.parentElement;
      if (parent && !parent.classList.contains("dr-table-scroll")) {
        parent.style.overflowX = "auto";
        (parent.style as CSSStyleDeclaration & { webkitOverflowScrolling?: string }).webkitOverflowScrolling =
          "touch";
      }

      htmlTable.style.tableLayout = "auto";
      htmlTable.style.width = "100%";
      htmlTable.style.borderCollapse = "collapse";

      htmlTable.querySelector("colgroup[data-auto-col]")?.remove();
      const colgroup = document.createElement("colgroup");
      colgroup.setAttribute("data-auto-col", "true");

      maxWordCh.forEach((wordLen, idx) => {
        const col = document.createElement("col");
        const baseCh =
          idx === 0
            ? Math.min(Math.max(wordLen + 4, 11), 24)
            : Math.min(Math.max(wordLen + 3, 14), 34);
        col.style.minWidth = `${baseCh}ch`;
        colgroup.appendChild(col);
      });

      htmlTable.prepend(colgroup);

      rows.forEach((row) => {
        Array.from(row.cells).forEach((cell, idx) => {
          const el = cell as HTMLElement;
          el.style.wordBreak = "normal";
          el.style.overflowWrap = "normal";
          el.style.hyphens = "none";
          el.style.whiteSpace = "normal";
          if (idx === 0) {
            el.style.wordBreak = "keep-all";
          }
        });
      });
    });
  }, [articleHtml]);
  return (
    <div className="dr-reveal space-y-12">
      {isAdminBypass && (
        <div
          className="flex flex-wrap items-center justify-between gap-2 rounded-xl border px-3.5 py-2 text-xs"
          style={{
            borderColor: "rgba(37,76,67,0.28)",
            backgroundColor: "rgba(37,76,67,0.08)",
            color: "var(--dr-forest)",
          }}
        >
          <span>
            <strong>Mode Admin (@jujubrot):</strong> Bypass Pretest &amp; Posttest aktif untuk cek materi.
          </span>
        </div>
      )}
      {/* Stepper 1 baris tipis gaya Apple */}
      
        

      {mustFinishPosttest && stage === "material" && (
        <div
          role="status"
          className="flex flex-col gap-3 rounded-2xl border px-4 py-3.5 text-sm sm:flex-row sm:items-center sm:justify-between"
          style={{
            borderColor: "var(--dr-forest)",
            backgroundColor: "var(--dr-surface-soft)",
          }}
        >
          <p className="leading-relaxed" style={{ color: "var(--dr-ink)" }}>
            <strong>Pretest terkunci ({preResult?.score}%).</strong> Selesaikan{" "}
            <strong>Posttest</strong> sebelum keluar agar nilai akhir dan poin belajar tercatat di{" "}
            <strong>Raport &amp; Ranking</strong>.
          </p>
          
        </div>
      )}

      {/* TAHAP 1: PRETEST (hanya jika belum terkunci) */}
      {/* PLACEHOLDER TAHAP 1: PRETEST (format seragam saat bank soal sedang disusun) */}
      {!hasQuiz && stage === "pretest" && (
        <section aria-label="Pretest segera hadir" className="mx-auto max-w-2xl space-y-8">
            <div
            className="grid grid-cols-3 gap-3 rounded-xl border p-4 sm:p-5"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div>
              <p className="dr-eyebrow">Jumlah Soal</p>
              <p className="mt-1 text-base font-semibold sm:text-lg" style={{ color: "var(--dr-muted)" }}>
                Segera
              </p>
            </div>
            <div>
              <p className="dr-eyebrow">Format</p>
              <p className="mt-1 text-sm font-semibold sm:text-base">Pilihan ganda</p>
            </div>
            <div>
              <p className="dr-eyebrow">Status</p>
              <p className="mt-1 text-sm font-semibold sm:text-base" style={{ color: "var(--dr-forest)" }}>
                Disusun
              </p>
            </div>
          </div>

          <div
            className="space-y-2 border-y py-5 text-sm leading-relaxed"
            style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
          >
            <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
              Informasi latihan
            </p>
            <p>
              Seluruh materi di di-rumah mengikuti alur yang sama: Pretest, Baca Materi, lalu
              Posttest. Begitu paket soal selesai ditinjau, latihan untuk submateri ini akan aktif
              otomatis di halaman ini.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                setStage("material");
                setErrorMsg("");
              }}
              className="dr-btn-primary w-full rounded-full px-6 py-3 text-sm font-semibold sm:w-auto"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              Lanjut baca materi
            </button>
            <Link
              href="/#request-materi"
              className="dr-btn-secondary inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-xs font-medium sm:w-auto sm:text-sm"
            >
              Usulkan paket soal
            </Link>
          </div>
        </section>
      )}

      {hasQuiz && stage === "pretest" && !preResult && (
        <section aria-label="Pretest" className="mx-auto max-w-2xl space-y-8">
          {!preStarted ? (
            <div className="space-y-8">
            {/* Assessment Information Panel */}
              <div
                className="grid grid-cols-3 gap-3 rounded-xl border p-4 sm:p-5"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div>
                  <p className="dr-eyebrow">Jumlah Soal</p>
                  <p className="dr-tabular mt-1 text-lg font-semibold sm:text-xl">
                    {quiz.length}
                  </p>
                </div>
                <div>
                  <p className="dr-eyebrow">Durasi</p>
                  <p className="dr-tabular mt-1 text-lg font-semibold sm:text-xl">
                    {Math.round(durationSec / 60)} menit
                  </p>
                </div>
                <div>
                  <p className="dr-eyebrow">Kesempatan</p>
                  <p className="mt-1 text-sm font-semibold sm:text-base">1 kali</p>
                </div>
              </div>

              {/* Instructions */}
              <div
                className="space-y-2 border-y py-5 text-sm leading-relaxed"
                style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
              >
                <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                  Kenali dulu apa yang sudah kamu pahami
                </p>
                <p>
                  Pretest ini bukan penilaian akhir—salah atau belum tahu adalah bagian normal dari belajar.
                  Jika belum yakin, kamu bisa memilih <strong>&ldquo;Hehe, saya belum tahu&rdquo;</strong>{" "}
                  supaya aku bisa nandain bagian materi yang paling perlu kamu baca ulang.
                </p>
                <p>
                  Setelah pretest selesai, materi terbuka otomatis dan kamu bebas mengatur ritme belajarmu sebelum posttest.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setPreQuestionIdx(0);
                    setPreReviewMode(false);
                    startTimedMode("pretest");
                  }}
                  className="dr-btn-primary group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-3 text-sm font-semibold transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:w-auto"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  <span>Mulai pretest</span>
                  <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none" strokeWidth={1.75} aria-hidden="true" />
                </button>
                <Link
                  href={`/materi/${lesson.systemSlug}`}
                  className="dr-btn-secondary group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:w-auto sm:text-sm"
                >
                  <ArrowLeft className="h-4 w-4 shrink-0 transition-transform group-hover:-translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none" strokeWidth={1.75} aria-hidden="true" />
                  <span>Kembali ke {lesson.systemName}</span>
                </Link>
              </div>
            </div>
          ) : (
            <div className="space-y-7">
              {/* Zone A & B: Compact Assessment Header, Progress & Timer */}
              <div
                className="sticky top-16 z-10 space-y-2.5 rounded-2xl border px-4 py-3.5 backdrop-blur-md transition-colors"
                style={{
                  borderColor: remainingSec <= 60 ? "#dc2626" : "var(--dr-divider)",
                  backgroundColor: "var(--dr-paper)",
                }}
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrotyPortrait
                      emotion={
                        remainingSec <= 60
                          ? "shocked"
                          : remainingSec <= 120
                            ? "worried"
                            : "thinking"
                      }
                      size={36}
                      className="shrink-0 border"
                      style={{
                        borderColor:
                          remainingSec <= 60
                            ? "#dc2626"
                            : remainingSec <= 120
                              ? "var(--dr-terracotta)"
                              : "var(--dr-border)",
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
                        Pretest · {lesson.title}
                      </p>
                      <p className="dr-tabular font-semibold" style={{ color: "var(--dr-ink)" }}>
                        {preReviewMode
                          ? "Tinjauan jawaban"
                          : `Soal ${Math.min(preQuestionIdx + 1, quiz.length)} dari ${quiz.length}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPreNavOpen((v) => !v)}
                      aria-expanded={preNavOpen}
                      className="dr-tabular rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface)",
                        color: "var(--dr-ink)",
                      }}
                    >
                      {Object.keys(preAnswers).length}/{quiz.length} terjawab
                    </button>
                    <span
                      className="dr-tabular text-base font-semibold"
                      style={{ color: remainingSec <= 60 ? "#dc2626" : "var(--dr-forest)" }}
                    >
                      {formatMMSS(remainingSec)}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--dr-surface-soft)" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (Object.keys(preAnswers).length / Math.max(1, quiz.length)) * 100
                      )}%`,
                      backgroundColor: remainingSec <= 60 ? "#dc2626" : "var(--dr-forest)",
                    }}
                  />
                </div>

                {/* Zone F: Collapsible Question Navigator */}
                {preNavOpen && (
                  <div
                    className="flex flex-wrap gap-1.5 border-t pt-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    {quiz.map((item, i) => {
                      const answered = Boolean(preAnswers[String(item.num)]);
                      const isCurrent = !preReviewMode && i === preQuestionIdx;
                      return (
                        <button
                          key={item.num}
                          type="button"
                          onClick={() => {
                            setPreQuestionIdx(i);
                            setPreReviewMode(false);
                            setPreNavOpen(false);
                          }}
                          className="dr-tabular h-8 w-8 rounded-lg border text-xs font-semibold transition-colors"
                          style={{
                            borderColor: isCurrent
                              ? "var(--dr-forest)"
                              : answered
                                ? "var(--dr-forest)"
                                : "var(--dr-border)",
                            backgroundColor: isCurrent
                              ? "var(--dr-forest)"
                              : answered
                                ? "var(--dr-surface-soft)"
                                : "var(--dr-surface)",
                            color: isCurrent
                              ? "var(--dr-on-primary)"
                              : answered
                                ? "var(--dr-forest)"
                                : "var(--dr-muted)",
                          }}
                        >
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Zone C & D: Active Question OR Pre-Submission Review */}
              {preReviewMode ? (
                <div className="space-y-6">
                  <div
                    className="rounded-2xl border p-5"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                    }}
                  >
                    <h2 className="font-editorial text-xl">Ringkasan sebelum mengunci</h2>
                    <p className="dr-tabular mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
                      Terjawab {Object.keys(preAnswers).length} dari {quiz.length} soal.
                      {quiz.filter((q) => !preAnswers[String(q.num)]).length > 0
                        ? ` Belum terjawab: nomor ${quiz
                            .map((q, i) => (!preAnswers[String(q.num)] ? i + 1 : null))
                            .filter((n): n is number => n !== null)
                            .join(", ")}.`
                        : " Semua soal sudah dipilih."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setPreReviewMode(false)}
                      className="dr-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-5 text-xs font-medium transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:text-sm"
                    >
                      <ArrowLeft className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                      <span>Kembali ke soal</span>
                    </button>
                    {preQuestionIdx >= quiz.length - 1 && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void submitQuiz("pretest", false)}
                        className="dr-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-6 text-sm font-semibold transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none"
                        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                      >
                        {!submitting && <Lock className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />}
                        <span>{submitting ? "Menilai…" : "Kunci pretest"}</span>
                      </button>
                    )}
                  </div>
                </div>
              ) : (
                (() => {
                  const q = quiz[preQuestionIdx] ?? quiz[0];
                  const { level, cleanHtml } = extractDifficultyTag(q.question);
                  return (
                    <fieldset key={q.num} className="space-y-4">
                      <legend className="w-full text-base font-medium leading-relaxed sm:text-lg">
                        <span className="flex flex-col gap-2.5">
                          <span className="flex items-center gap-2">
                            <span
                              className="font-editorial text-sm font-normal"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              Soal {preQuestionIdx + 1} dari {quiz.length}
                            </span>
                            <DifficultyPill level={level} />
                          </span>
                          <span dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(cleanHtml) }} />
                        </span>
                      </legend>

                      <div className="space-y-2.5 pt-1">
                        {Object.entries(q.options).map(([letter, optHtml]) => {
                          const checked = preAnswers[String(q.num)] === letter;
                          return (
                            <label
                              key={letter}
                              className="flex min-h-[52px] cursor-pointer select-none items-start gap-3.5 rounded-xl border px-4 py-3.5 text-sm transition-all duration-150 hover:border-[var(--dr-forest)] active:scale-[0.99] sm:text-[15px]"
                              style={{
                                borderColor: checked ? "var(--dr-forest)" : "var(--dr-border)",
                                backgroundColor: checked
                                  ? "var(--dr-surface-soft)"
                                  : "var(--dr-surface)",
                              }}
                            >
                              <input
                                type="radio"
                                name={`pre_${q.num}`}
                                value={letter}
                                checked={checked}
                                onChange={() => {
                                  setErrorMsg("");
                                  setPreAnswers((prev) => ({ ...prev, [String(q.num)]: letter }));
                                }}
                                className="mt-1"
                              />
                              <span
                                dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(`<strong>${letter}.</strong> ${optHtml}`,) }}
                              />
                            </label>
                          );
                        })}
                        {(() => {
                          const checked = preAnswers[String(q.num)] === "UNSURE";
                          return (
                            <label
                              data-tutorial="pretest-unsure-option"
                              className="flex min-h-[52px] cursor-pointer select-none items-start gap-3.5 rounded-xl border border-dashed px-4 py-3.5 text-sm transition-all duration-150 hover:border-[var(--dr-forest)] active:scale-[0.99] sm:text-[15px]"
                              style={{
                                borderColor: checked ? "var(--dr-forest)" : "var(--dr-border)",
                                backgroundColor: checked
                                  ? "var(--dr-surface-soft)"
                                  : "var(--dr-surface)",
                              }}
                            >
                              <input
                                type="radio"
                                name={`pre_${q.num}`}
                                value="UNSURE"
                                checked={checked}
                                onChange={() => {
                                  setErrorMsg("");
                                  setPreAnswers((prev) => ({ ...prev, [String(q.num)]: "UNSURE" }));
                                }}
                                className="mt-1"
                              />
                              <span className="italic opacity-90">
                                Hehe, saya belum tahu
                              </span>
                            </label>
                          );
                        })()}
                      </div>
                    </fieldset>
                  );
                })()
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300/60 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
                >
                  <span className="font-medium">{errorMsg}</span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitQuiz("pretest", false)}
                    className="rounded-full border border-current px-3 py-1 text-xs font-semibold hover:opacity-80 disabled:opacity-50"
                  >
                    Coba lagi
                  </button>
                </div>
              )}

              {/* Zone E: Question Step Navigation & Submit */}
              {!preReviewMode && (
                <div
                  className="dr-quiz-sticky-bar flex flex-wrap items-center justify-between gap-3 border-t pt-6"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={preQuestionIdx === 0}
                      onClick={() => setPreQuestionIdx((i) => Math.max(0, i - 1))}
                      className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40 sm:text-sm"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      disabled={preQuestionIdx >= quiz.length - 1}
                      onClick={() =>
                        setPreQuestionIdx((i) => Math.min(quiz.length - 1, i + 1))
                      }
                      className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40 sm:text-sm"
                    >
                      Berikutnya
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPreReviewMode(true)}
                      className="rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:text-sm"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface)",
                        color: "var(--dr-ink)",
                      }}
                    >
                      Tinjau ({Object.keys(preAnswers).length}/{quiz.length})
                    </button>
                    {preQuestionIdx >= quiz.length - 1 && (
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => void submitQuiz("pretest", false)}
                        className="dr-btn-primary rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-50"
                        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                      >
                        {submitting ? "Menilai…" : "Kunci pretest"}
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
          {!hasQuiz && (
            <div
              className="mx-auto flex max-w-3xl flex-col gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="space-y-0.5">
                <p className="text-sm font-semibold" style={{ color: "var(--dr-ink)" }}>
                  Posttest sedang disusun
                </p>
                <p className="text-xs leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                  Paket soal latihan untuk submateri ini akan segera tersedia.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setStage("posttest");
                    setErrorMsg("");
                  }}
                  className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-medium sm:text-sm"
                >
                  Lihat status posttest
                </button>
                <Link
                  href="/#request-materi"
                  className="rounded-full px-4 py-2 text-xs font-medium transition-opacity hover:opacity-85 sm:text-sm"
                  style={{
                    backgroundColor: "var(--dr-forest)",
                    color: "var(--dr-on-primary)",
                  }}
                >
                  Usulkan soal
                </Link>
              </div>

            </div>
          )}
        </section>
      )}

      {/* TAHAP 2: BACA MATERI (langsung di atas kanvas paper, tanpa card-itis) */}
      {stage === "material" && (
        <div className="space-y-10">
          {readProgress > 0 && (
            <div
              aria-hidden="true"
              className="pointer-events-none fixed inset-x-0 top-0 z-40 h-[2px] bg-transparent"
            >
              <div
                className="h-full transition-[width] duration-150 ease-out"
                style={{
                  width: `${readProgress}%`,
                  backgroundColor: "var(--dr-forest)",
                }}
              />
            </div>
          )}

          <div
            className="pointer-events-none fixed inset-x-0 z-40 flex justify-center px-4 transition-[bottom] duration-300 ease-out motion-reduce:transition-none"
            style={{
              bottom: isZenActive
                ? "calc(1.1rem + env(safe-area-inset-bottom))"
                : "calc(5.15rem + env(safe-area-inset-bottom))",
            }}
          >
            <div
              role={resumeY !== null && stage === "material" ? "status" : undefined}
              className="dr-reading-dock pointer-events-auto inline-flex items-center gap-1 rounded-full border p-1 shadow-lg backdrop-blur-xl"
              style={{
                borderColor:
                  resumeY !== null && stage === "material"
                    ? "color-mix(in srgb, var(--dr-forest) 38%, var(--dr-border))"
                    : "var(--dr-border)",
                backgroundColor: "color-mix(in srgb, var(--dr-surface) 94%, transparent)",
                color: "var(--dr-ink)",
              }}
            >
              {resumeY !== null && stage === "material" ? (
                <>
                  <span className="pl-3 pr-1 text-xs font-medium opacity-85">
                    Lanjut posisi terakhir?
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const y = resumeY;
                      setResumeY(null);
                      window.scrollTo({ top: y, behavior: "smooth" });
                    }}
                    className="dr-micro-tap inline-flex min-h-[44px] items-center rounded-full px-3.5 text-xs font-semibold transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[34px]"
                    style={{
                      backgroundColor: "var(--dr-forest)",
                      color: "var(--dr-on-primary)",
                    }}
                  >
                    Lompat
                  </button>
                  <button
                    type="button"
                    aria-label="Tutup pengingat posisi baca"
                    onClick={() => setResumeY(null)}
                    className="dr-micro-tap inline-flex h-11 w-11 items-center justify-center rounded-full opacity-65 transition-opacity hover:opacity-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-8 sm:w-8"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </>
              ) : (
                <>
                  <span
                    className="px-3 text-xs font-semibold tabular-nums opacity-75"
                    title="Progres & estimasi sisa waktu baca"
                  >
                    {Math.round(readProgress)}%
                    {totalReadMins > 0 && (
                      <span className="ml-1 opacity-70">
                        · ~{Math.max(1, Math.ceil(totalReadMins * (1 - Math.min(readProgress, 99) / 100)))}m
                      </span>
                    )}
                  </span>
                  {tocItems.length >= 2 && (
                    <>
                      <span
                        aria-hidden="true"
                        className="h-4 w-px opacity-20"
                        style={{ backgroundColor: "var(--dr-ink)" }}
                      />
                      <button
                        type="button"
                        aria-label="Buka daftar bab materi"
                        onClick={() => {
                          setMiniTocOpen(true);
                        }}
                        className="dr-micro-tap inline-flex min-h-[44px] items-center gap-1.5 rounded-full px-3.5 text-xs font-semibold transition-colors active:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:min-h-[36px]"
                        style={{ color: "var(--dr-ink)" }}
                      >
                        <List className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                        <span>Bab</span>
                        <span
                          className="rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums"
                          style={{
                            backgroundColor: "var(--dr-forest-soft, rgba(37, 76, 67, 0.12))",
                            color: "var(--dr-forest)",
                          }}
                        >
                          {tocItems.length}
                        </span>
                      </button>
                    </>
                  )}
                </>
              )}
            </div>
          </div>
          {tocItems.length >= 2 && (
            <>
              {activeFootnote && (
            <div
              className="dr-anim-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
              onClick={() => setActiveFootnote(null)}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-label="Catatan Kaki"
                className="dr-anim-sheet w-full max-w-lg rounded-t-3xl border-t px-5 pt-4 shadow-2xl sm:rounded-2xl sm:border"
                style={{
                  paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                  color: "var(--dr-ink)",
                }}
                onClick={(e) => e.stopPropagation()}
              >
                <div className="mb-2 flex items-center justify-between">
                  <span className="text-xs font-semibold uppercase tracking-wider" style={{ color: "var(--dr-forest)" }}>
                    Referensi [{activeFootnote.id}]
                  </span>
                  <button
                    type="button"
                    aria-label="Tutup referensi"
                    onClick={() => setActiveFootnote(null)}
                    className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium opacity-75 transition-opacity hover:opacity-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)]"
                  >
                    <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                    <span>Tutup</span>
                  </button>
                </div>
                <p className="font-classical text-sm leading-relaxed">{activeFootnote.text}</p>
              </div>
            </div>
          )}

          {miniTocOpen && (
                <div
                  className="dr-anim-backdrop fixed inset-0 z-50 flex items-end justify-center bg-black/45 sm:items-center sm:p-4"
                  onClick={() => setMiniTocOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Daftar Bab Materi"
                    className="dr-anim-sheet w-full max-w-lg rounded-t-3xl border-t px-5 pt-3 shadow-2xl sm:rounded-2xl sm:border"
                    style={{
                      paddingBottom: "calc(1.25rem + env(safe-area-inset-bottom))",
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                      color: "var(--dr-ink)",
                    }}
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-black/20 dark:bg-white/25 sm:hidden" />
                    <div className="mb-3 flex items-center justify-between gap-3">
                      <h3 className="text-sm font-semibold">Daftar Bab</h3>
                      <button
                        type="button"
                        aria-label="Tutup daftar bab"
                        onClick={() => setMiniTocOpen(false)}
                        className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center gap-1 rounded-full px-2.5 text-xs font-medium opacity-75 transition-opacity hover:opacity-100 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none"
                      >
                        <X className="h-4 w-4" strokeWidth={1.75} aria-hidden="true" />
                        <span>Tutup</span>
                      </button>
                    </div>
                    <nav className="max-h-[60vh] space-y-1 overflow-y-auto pr-1">
                      {tocItems.map((item) => (
                        <div key={item.id} className="flex items-center gap-1">
                        <button
                          type="button"
                          aria-label={pinnedIds.includes(item.id) ? "Lepas pin bab" : "Sematkan bab untuk diulang"}
                          aria-pressed={pinnedIds.includes(item.id)}
                          onClick={(e) => {
                            e.stopPropagation();
                            togglePinSection(item.id);
                          }}
                          className="dr-micro-tap inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] motion-reduce:transition-none sm:h-9 sm:w-9"
                          style={{
                            color: pinnedIds.includes(item.id) ? "var(--dr-terracotta)" : "var(--dr-muted)",
                            opacity: pinnedIds.includes(item.id) ? 1 : 0.55,
                          }}
                        >
                          <Star
                            className="h-4 w-4"
                            strokeWidth={1.75}
                            fill={pinnedIds.includes(item.id) ? "currentColor" : "none"}
                            aria-hidden="true"
                          />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setMiniTocOpen(false);
                            const el = document.getElementById(item.id);
                            if (el) {
                              el.scrollIntoView({ behavior: "smooth", block: "start" });
                            }
                          }}
                          className={`flex min-h-[40px] w-full items-center rounded-xl px-3 py-2 text-left text-sm transition-colors hover:bg-black/5 dark:hover:bg-white/5 ${
                            item.level === 3 ? "pl-6 text-xs opacity-80" : "font-medium"
                          }`}
                        >
                          {item.text}
                        </button>
                      
                        </div>
                      ))}
                    </nav>
                  </div>
                </div>
              )}
            </>
          )}
          {(preResult || postResult) && (
            <div
              className="dr-card dr-card-elevated flex flex-wrap items-center justify-between gap-4 rounded-[20px] px-5 py-4"
              style={{ borderColor: "var(--dr-divider)" }}
            >
              <div className="flex items-center gap-3.5">
                <BrotyPortrait
                  emotion={
                    postResult
                      ? scoreToBrotyEmotion(postResult.score, lesson.slug)
                      : preResult && preResult.wrongNums.length === 0
                        ? "celebrate"
                        : "explaining"
                  }
                  size={44}
                  className="shrink-0 border"
                  style={{ borderColor: "var(--dr-border)" }}
                />
                <div className="space-y-0.5">
                  <p className="dr-tabular text-sm font-semibold">
                    {preResult && (
                      <span>
                        Pretest: {preResult.score}% ({preResult.correct}/{preResult.total})
                      </span>
                    )}
                    {preResult && postResult && <span className="mx-2 opacity-40">·</span>}
                    {postResult && (
                      <span style={{ color: "var(--dr-forest)" }}>
                        Posttest: <AnimatedNumber value={postResult.score} suffix="%" /> ({postResult.correct}/{postResult.total})
                      </span>
                    )}
                  </p>
                  <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
                    {postResult
                      ? "Modul telah tuntas dan catatan tersimpan. Kamu tetap bisa membaca ulang materi ini kapan saja."
                      : preResult && preResult.wrongNums.length > 0
                        ? (() => {
                            const idkCount = preResult.idkNums?.length ?? 0;
                            const reinforceCount = Math.max(0, preResult.wrongNums.length - idkCount);
                            const parts: string[] = [];
                            if (preResult.correct > 0) parts.push(`${preResult.correct} sudah cukup dipahami`);
                            if (reinforceCount > 0) parts.push(`${reinforceCount} bisa diperkuat`);
                            if (idkCount > 0) parts.push(`${idkCount} mari pelajari lebih lanjut`);
                            return `Baseline kamu: ${parts.join(" · ")}. Bagian terkait sudah aku tandain di bawah biar langsung fokus.`;
                          })()
                        : "Semua konsep dasar di Pretest sudah cukup dipahami. Tinjau ringkasan di bawah lalu cek perkembanganmu di Posttest."}
                  </p>
                  {!postResult && preResult && preResult.wrongNums.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1.5">
                      {preResult.wrongNums.map((num) => {
                        const targetId = spotlightHits[num];
                        return (
                          <button
                            key={num}
                            type="button"
                            disabled={!targetId}
                            onClick={() => {
                              if (!targetId) return;
                              document
                                .getElementById(targetId)
                                ?.scrollIntoView({ behavior: "smooth", block: "center" });
                            }}
                            className="dr-tabular rounded-full border px-2.5 py-0.5 text-[11px] font-semibold transition hover:opacity-85 disabled:opacity-45"
                            style={{
                              borderColor: "var(--dr-terracotta)",
                              color: "var(--dr-terracotta)",
                              backgroundColor: "var(--dr-paper)",
                            }}
                          >
                            Sorotan #{num} {targetId ? "↓" : ""}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>

              {postResult && (
                <button
                  type="button"
                  onClick={() => setStage("posttest")}
                  className="shrink-0 text-xs font-medium hover:underline"
                  style={{ color: "var(--dr-forest)" }}
                >
                  Lihat hasil &amp; kunci
                </button>
              )}
            </div>
          )}

          {/* Reading progress bar menempel penuh di tepi paling atas viewport */}
          {typeof document !== "undefined" &&
            createPortal(
              <div
                aria-hidden="true"
                className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] bg-transparent"
              >
                <div
                  className="h-full transition-[width] duration-150"
                  style={{
                    width: `${readProgress}%`,
                    backgroundColor: "var(--dr-forest)",
                  }}
                />
              </div>,
              document.body
            )}

          <article className="mx-auto w-full max-w-[680px] space-y-6">
            <div
              className="flex flex-wrap items-center justify-between gap-3 border-b pb-3 text-xs"
              style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
            >
              <span className="dr-tabular">
                Estimasi baca ~{readingMinutes} menit · Klik gambar untuk memperbesar
                {readProgress > 0 ? ` · ${readProgress}%` : ""}
              </span>

              {articleToc.length >= 3 && (
                <button
                  type="button"
                  onClick={() => setTocOpen((v) => !v)}
                  aria-expanded={tocOpen}
                  className="rounded-full border px-3 py-1 text-xs font-medium transition-colors"
                  style={{
                    borderColor: tocOpen ? "var(--dr-forest)" : "var(--dr-border)",
                    backgroundColor: tocOpen ? "var(--dr-surface-soft)" : "var(--dr-surface)",
                    color: tocOpen ? "var(--dr-forest)" : "var(--dr-ink)",
                  }}
                >
                  {tocOpen ? "Tutup daftar isi" : `Daftar isi (${articleToc.length})`}
                </button>
              )}
            </div>

            {tocOpen && articleToc.length >= 3 && (
              <nav
                aria-label="Daftar isi materi"
                className="rounded-2xl border p-4 sm:p-5"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <p className="dr-eyebrow mb-2.5">Lompat ke bagian</p>
                <ol className="grid grid-cols-1 gap-1.5 text-sm sm:grid-cols-2 sm:gap-x-6">
                  {articleToc.map((item) => (
                    <li
                      key={item.id}
                      className={item.level === 3 ? "pl-3.5 text-xs" : "font-medium"}
                    >
                      <a
                        href={`#${item.id}`}
                        onClick={() => setTocOpen(false)}
                        className="block truncate py-0.5 transition-colors hover:underline"
                        style={{
                          color: item.level === 3 ? "var(--dr-muted)" : "var(--dr-ink)",
                        }}
                      >
                        {item.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </nav>
            )}

            <div className="flex items-center justify-end pb-1">
              <div
                role="group"
                aria-label="Ukuran teks materi"
                className="inline-flex items-center overflow-hidden rounded-full border"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <button
                  type="button"
                  aria-label="Perkecil teks"
                  title="Perkecil teks"
                  disabled={readScale === 0.92}
                  onClick={() => setReadScale((s) => (s === 1.12 ? 1 : 0.92))}
                  className="flex h-7 w-8 cursor-pointer items-center justify-center text-sm font-semibold transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                  style={{ color: "var(--dr-ink)" }}
                >
                  −
                </button>
                <button
                  type="button"
                  aria-label="Reset ukuran teks ke standar"
                  title="Reset ukuran teks"
                  onClick={() => setReadScale(1)}
                  className="flex h-7 cursor-pointer items-center justify-center border-x px-2.5 text-[11px] font-semibold tracking-tight transition-colors hover:bg-black/5 dark:hover:bg-white/10"
                  style={{
                    borderColor: "var(--dr-divider)",
                    color: readScale === 1 ? "var(--dr-muted)" : "var(--dr-forest)",
                  }}
                >
                  Aa
                </button>
                <button
                  type="button"
                  aria-label="Perbesar teks"
                  title="Perbesar teks"
                  disabled={readScale === 1.12}
                  onClick={() => setReadScale((s) => (s === 0.92 ? 1 : 1.12))}
                  className="flex h-7 w-8 cursor-pointer items-center justify-center text-sm font-semibold transition-colors hover:bg-black/5 disabled:cursor-not-allowed disabled:opacity-35 dark:hover:bg-white/10"
                  style={{ color: "var(--dr-ink)" }}
                >
                  +
                </button>
              </div>
            </div>

            <div
              lang="id"
              className="dr-article-content dr-landing-editorial pt-2 [&_img]:cursor-zoom-in"
              style={{ ["--dr-read-scale" as string]: readScale }}
              onClick={(e) => {
                const target = e.target as HTMLElement | null;
                if (target && target.tagName === "IMG") {
                  const img = target as HTMLImageElement;
                  setZoomImg({ src: img.src, alt: img.alt || lesson.title });
                }
              }}
              ref={articleBodyRef}
              dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(articleHtml) }}
            />

            <div
              className="border-t pt-5 text-xs leading-relaxed"
              style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
            >
              Catatan ini disusun untuk belajar mandiri mahasiswa kedokteran dan tidak menggantikan
              buku teks resmi maupun keputusan klinis pada pasien.
            </div>
          </article>
      {quiz.length === 0 && (
        <ComingSoonSeyaCard title={lesson.title} variant="quiz" />
      )}

          {hasQuiz && (
            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => {
                  setStage("posttest");
                  setErrorMsg("");
                }}
                className="dr-btn-primary group inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full px-6 py-2.5 text-sm font-semibold transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:w-auto"
                style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
              >
                <span>{postResult ? "Lihat hasil posttest" : "Lanjut ke posttest"}</span>
                <ArrowRight className="h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5 motion-reduce:transform-none motion-reduce:transition-none" strokeWidth={1.75} aria-hidden="true" />
              </button>
            </div>
          )}
        </div>
      )}

      {/* TAHAP 3: POSTTEST (atau HASIL TERKUNCI jika sudah dikerjakan) */}
      {/* PLACEHOLDER TAHAP 3: POSTTEST (format seragam saat bank soal sedang disusun) */}
      {!hasQuiz && stage === "posttest" && (
        <section aria-label="Posttest segera hadir" className="mx-auto max-w-2xl space-y-8">
            <div
            className="grid grid-cols-3 gap-3 rounded-xl border p-4 sm:p-5"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div>
              <p className="dr-eyebrow">Jumlah Soal</p>
              <p className="mt-1 text-base font-semibold sm:text-lg" style={{ color: "var(--dr-muted)" }}>
                Segera
              </p>
            </div>
            <div>
              <p className="dr-eyebrow">Pembahasan</p>
              <p className="mt-1 text-sm font-semibold sm:text-base">Lengkap</p>
            </div>
            <div>
              <p className="dr-eyebrow">Status</p>
              <p className="mt-1 text-sm font-semibold sm:text-base" style={{ color: "var(--dr-forest)" }}>
                Disusun
              </p>
            </div>
          </div>

          <div
            className="space-y-2 border-y py-5 text-sm leading-relaxed"
            style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
          >
            <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
              Ingin submateri ini diprioritaskan?
            </p>
            <p>
              Sampaikan usulan paket soal melalui halaman Usulan Materi agar kami mendahulukan
              penyusunan Pretest, Posttest, dan pembahasannya.
            </p>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button
              type="button"
              onClick={() => {
                setStage("material");
                setErrorMsg("");
              }}
              className="dr-btn-primary w-full rounded-full px-6 py-3 text-sm font-semibold sm:w-auto"
              style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
            >
              Kembali baca materi
            </button>
            <Link
              href="/#request-materi"
              className="dr-btn-secondary inline-flex w-full items-center justify-center rounded-full px-5 py-2.5 text-xs font-medium sm:w-auto sm:text-sm"
            >
              Usulkan paket soal
            </Link>
          </div>
        </section>
      )}

      {hasQuiz && stage === "posttest" && (
        <section aria-label="Posttest" className="mx-auto max-w-2xl space-y-8">
          {!postStarted && !postResult ? (
            <div className="space-y-8">
            {/* Assessment Information Panel */}
              <div
                className="grid grid-cols-3 gap-3 rounded-xl border p-4 sm:p-5"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div>
                  <p className="dr-eyebrow">Jumlah Soal</p>
                  <p className="dr-tabular mt-1 text-lg font-semibold sm:text-xl">
                    {quiz.length}
                  </p>
                </div>
                <div>
                  <p className="dr-eyebrow">Durasi</p>
                  <p className="dr-tabular mt-1 text-lg font-semibold sm:text-xl">
                    {Math.round(durationSec / 60)} menit
                  </p>
                </div>
                <div>
                  <p className="dr-eyebrow">Kesempatan</p>
                  <p className="mt-1 text-sm font-semibold sm:text-base">1 kali</p>
                </div>
              </div>

              {/* Instructions */}
              <div
                className="space-y-2 border-y py-5 text-sm leading-relaxed"
                style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
              >
                <p className="font-semibold" style={{ color: "var(--dr-ink)" }}>
                  Mari lihat perkembanganmu
                </p>
                <p>
                  Materinya sudah kelar dibaca. Bukan soal nilai sempurna,
                  melainkan melihat konsep apa yang sekarang sudah lebih kamu pahami.
                </p>
                <p>
                  Belum sempat sekarang? Kamu bisa menunda posttest—pengingat lembut akan muncul di{" "}
                  <strong>Notifikasi</strong> sampai kamu siap melanjutkannya.
                </p>
              </div>

              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <button
                  type="button"
                  onClick={() => {
                    setPostQuestionIdx(0);
                    setPostReviewMode(false);
                    startTimedMode("posttest");
                  }}
                  className="dr-btn-primary w-full rounded-full px-6 py-3 text-sm font-semibold sm:w-auto"
                  style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                >
                  Cek perkembangan saya
                </button>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setStage("material");
                      setErrorMsg("");
                    }}
                    className="dr-btn-secondary rounded-full px-4 py-2.5 text-xs font-medium sm:text-sm"
                  >
                    Baca ulang materi
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/materi")}
                    className="rounded-full border px-4 py-2.5 text-xs font-medium transition-opacity hover:opacity-80 sm:text-sm"
                    style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
                  >
                    Kerjakan nanti
                  </button>
                </div>
              </div>
            </div>
          ) : !postResult ? (
            /* MODE PENGERJAAN POSTTEST (STEP-BY-STEP FOKUS) */
            <div className="space-y-7">
              <div
                className="sticky top-16 z-10 space-y-2.5 rounded-2xl border px-4 py-3.5 backdrop-blur-md transition-colors"
                style={{
                  borderColor: remainingSec <= 60 ? "#dc2626" : "var(--dr-divider)",
                  backgroundColor: "var(--dr-paper)",
                }}
              >
                <div className="flex items-center justify-between gap-3 text-sm">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <BrotyPortrait
                      emotion={
                        remainingSec <= 60
                          ? "shocked"
                          : remainingSec <= 120
                            ? "worried"
                            : "determined"
                      }
                      size={36}
                      className="shrink-0 border"
                      style={{
                        borderColor:
                          remainingSec <= 60
                            ? "#dc2626"
                            : remainingSec <= 120
                              ? "var(--dr-terracotta)"
                              : "var(--dr-border)",
                      }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium" style={{ color: "var(--dr-muted)" }}>
                        Posttest · {lesson.title}
                      </p>
                      <p className="dr-tabular font-semibold" style={{ color: "var(--dr-ink)" }}>
                        {postReviewMode
                          ? "Tinjauan jawaban"
                          : `Soal ${Math.min(postQuestionIdx + 1, quiz.length)} dari ${quiz.length}`}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => setPostNavOpen((v) => !v)}
                      aria-expanded={postNavOpen}
                      className="dr-tabular rounded-full border px-3 py-1 text-xs font-medium"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface)",
                        color: "var(--dr-ink)",
                      }}
                    >
                      {Object.keys(postAnswers).length}/{quiz.length} terjawab
                    </button>
                    <span
                      className="dr-tabular text-base font-semibold"
                      style={{ color: remainingSec <= 60 ? "#dc2626" : "var(--dr-forest)" }}
                    >
                      {formatMMSS(remainingSec)}
                    </span>
                  </div>
                </div>

                {/* Progress bar */}
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full"
                  style={{ backgroundColor: "var(--dr-surface-soft)" }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round(
                        (Object.keys(postAnswers).length / Math.max(1, quiz.length)) * 100
                      )}%`,
                      backgroundColor: remainingSec <= 60 ? "#dc2626" : "var(--dr-forest)",
                    }}
                  />
                </div>

                {/* Collapsible Question Navigator */}
                {postNavOpen && (
                  <div
                    className="flex flex-wrap gap-1.5 border-t pt-3"
                    style={{ borderColor: "var(--dr-divider)" }}
                  >
                    {quiz.map((item, i) => {
                      const answered = Boolean(postAnswers[String(item.num)]);
                      const isCurrent = !postReviewMode && i === postQuestionIdx;
                      return (
                        <button
                          key={item.num}
                          type="button"
                          onClick={() => {
                            setPostQuestionIdx(i);
                            setPostReviewMode(false);
                            setPostNavOpen(false);
                          }}
                          className="dr-tabular h-8 w-8 rounded-lg border text-xs font-semibold transition-colors"
                          style={{
                            borderColor: isCurrent
                              ? "var(--dr-forest)"
                              : answered
                                ? "var(--dr-forest)"
                                : "var(--dr-border)",
                            backgroundColor: isCurrent
                              ? "var(--dr-forest)"
                              : answered
                                ? "var(--dr-surface-soft)"
                                : "var(--dr-surface)",
                            color: isCurrent
                              ? "var(--dr-on-primary)"
                              : answered
                                ? "var(--dr-forest)"
                                : "var(--dr-muted)",
                          }}
                        >
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {postReviewMode ? (
                <div className="space-y-6">
                  <div
                    className="rounded-2xl border p-5"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                    }}
                  >
                    <h2 className="font-editorial text-xl">Ringkasan sebelum mengunci</h2>
                    <p className="dr-tabular mt-1 text-sm" style={{ color: "var(--dr-muted)" }}>
                      Terjawab {Object.keys(postAnswers).length} dari {quiz.length} soal.
                      {quiz.filter((q) => !postAnswers[String(q.num)]).length > 0
                        ? ` Belum terjawab: nomor ${quiz
                            .map((q, i) => (!postAnswers[String(q.num)] ? i + 1 : null))
                            .filter((n): n is number => n !== null)
                            .join(", ")}.`
                        : " Semua soal sudah dipilih."}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => setPostReviewMode(false)}
                      className="dr-btn-secondary rounded-full px-5 py-2.5 text-xs font-medium sm:text-sm"
                    >
                      Kembali ke soal
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitQuiz("posttest", false)}
                      className="dr-btn-primary rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-50"
                      style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                    >
                      {submitting ? "Menilai…" : "Kunci posttest"}
                    </button>
                  </div>
                </div>
              ) : (
                (() => {
                  const q = quiz[postQuestionIdx] ?? quiz[0];
                  const { level, cleanHtml } = extractDifficultyTag(q.question);
                  return (
                    <fieldset key={q.num} className="space-y-4">
                      <legend className="w-full text-base font-medium leading-relaxed sm:text-lg">
                        <span className="flex flex-col gap-2.5">
                          <span className="flex items-center gap-2">
                            <span
                              className="font-editorial text-sm font-normal"
                              style={{ color: "var(--dr-muted)" }}
                            >
                              Soal {postQuestionIdx + 1} dari {quiz.length}
                            </span>
                            <DifficultyPill level={level} />
                          </span>
                          <span dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(cleanHtml) }} />
                        </span>
                      </legend>

                      <div className="space-y-2.5 pt-1">
                        {(retakeSeed > 0 ? shuffleWithSeed(Object.entries(q.options), retakeSeed * 31 + q.num) : Object.entries(q.options)).map(([letter, optHtml]) => {
                          const checked = postAnswers[String(q.num)] === letter;
                          return (
                            <label
                              key={letter}
                              className="flex min-h-[52px] cursor-pointer select-none items-start gap-3.5 rounded-xl border px-4 py-3.5 text-sm transition-all duration-150 hover:border-[var(--dr-forest)] active:scale-[0.99] sm:text-[15px]"
                              style={{
                                borderColor: checked ? "var(--dr-forest)" : "var(--dr-border)",
                                backgroundColor: checked
                                  ? "var(--dr-surface-soft)"
                                  : "var(--dr-surface)",
                              }}
                            >
                              <input
                                type="radio"
                                name={`post_${q.num}`}
                                value={letter}
                                checked={checked}
                                onChange={() => {
                                  setErrorMsg("");
                                  setPostAnswers((prev) => ({ ...prev, [String(q.num)]: letter }));
                                }}
                                className="mt-1"
                              />
                              <span
                                dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(`<strong>${letter}.</strong> ${optHtml}`,) }}
                              />
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  );
                })()
              )}

              {errorMsg && (
                <div
                  role="alert"
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-red-300/60 bg-red-50/70 px-3.5 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/30 dark:text-red-300"
                >
                  <span className="font-medium">{errorMsg}</span>
                  <button
                    type="button"
                    disabled={submitting}
                    onClick={() => void submitQuiz("posttest", false)}
                    className="rounded-full border border-current px-3 py-1 text-xs font-semibold hover:opacity-80 disabled:opacity-50"
                  >
                    Coba lagi
                  </button>
                </div>
              )}

              {!postReviewMode && (
                <div
                  className="dr-quiz-sticky-bar flex flex-wrap items-center justify-between gap-3 border-t pt-6"
                  style={{ borderColor: "var(--dr-divider)" }}
                >
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      disabled={postQuestionIdx === 0}
                      onClick={() => setPostQuestionIdx((i) => Math.max(0, i - 1))}
                      className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40 sm:text-sm"
                    >
                      Sebelumnya
                    </button>
                    <button
                      type="button"
                      disabled={postQuestionIdx >= quiz.length - 1}
                      onClick={() =>
                        setPostQuestionIdx((i) => Math.min(quiz.length - 1, i + 1))
                      }
                      className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-medium disabled:opacity-40 sm:text-sm"
                    >
                      Berikutnya
                    </button>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setPostReviewMode(true)}
                      className="rounded-full border px-4 py-2 text-xs font-medium transition-colors sm:text-sm"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-surface)",
                        color: "var(--dr-ink)",
                      }}
                    >
                      Tinjau ({Object.keys(postAnswers).length}/{quiz.length})
                    </button>
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void submitQuiz("posttest", false)}
                      className="dr-btn-primary rounded-full px-6 py-2.5 text-sm font-semibold disabled:opacity-50"
                      style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                    >
                      {submitting ? "Menilai…" : "Kunci posttest"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          ) : (
            /* HASIL TERKUNCI + AUTO-UP / SHARE FEED + KUNCI JAWABAN & PEMBAHASAN */
            <div className="space-y-8">
              <header className="flex flex-wrap items-baseline justify-between gap-3">
                <p className="dr-meta-row dr-tabular">
                  <span className="inline-flex items-center gap-1" style={{ color: "var(--dr-forest)" }}>
                    <Lock className="h-3.5 w-3.5" />
                    Skor terkunci
                  </span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {postResult.correct}/{postResult.total} benar
                  </span>
                  <span aria-hidden="true">·</span>
                  <span
                    className="rounded-full px-2 py-0.5 text-[11px] font-semibold"
                    style={{
                      backgroundColor: isRetakeAttempt ? "rgba(199, 123, 91, 0.14)" : "var(--dr-surface-soft)",
                      color: isRetakeAttempt ? "#9a4f32" : "var(--dr-forest)",
                    }}
                  >
                    {isRetakeAttempt ? "Retake" : "Pertama"}
                  </span>
                </p>

                <button
                  type="button"
                  onClick={() => setStage("material")}
                  className="text-xs font-medium hover:underline sm:text-sm"
                  style={{ color: "var(--dr-forest)" }}
                >
                  Baca ulang materi
                </button>
              </header>

              <div
                className="space-y-6 border-y py-6"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-4">
                    <BrotyPortrait
                      emotion={scoreToBrotyEmotion(postResult.score, lesson.slug)}
                      size={56}
                      className="shrink-0 border"
                      style={{ borderColor: "var(--dr-border)" }}
                    />
                    <div className="space-y-1">
                      <p className="dr-tabular font-editorial text-3xl leading-none">
                        {postResult.score}%
                      </p>
                      <p className="dr-meta-row dr-tabular">
                        <span>
                          {postResult.correct}/{postResult.total} benar
                        </span>
                        {preResult && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>Pretest {preResult.score}%</span>
                          </>
                        )}
                        {postResult.pointsEarned && postResult.pointsEarned > 0 ? (
                          <>
                            <span aria-hidden="true">·</span>
                            <span style={{ color: "var(--dr-forest)", fontWeight: 600 }}>
                              +{postResult.pointsEarned} XP
                            </span>
                          </>
                        ) : null}
                      </p>
                    </div>
                  </div>

                  <Link
                    href="/raport"
                    className="text-xs font-medium hover:underline sm:text-sm"
                    style={{ color: "var(--dr-forest)" }}
                  >
                    Lihat di Rapor
                  </Link>
                </div>


              </div>

              {isLocked ? (
                <div
                  className="space-y-3 rounded-2xl border p-5"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                  }}
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span
                      className="text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "var(--dr-forest)" }}
                    >
                      Modul Tuntas · Sudah Dibagikan ke Feed
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setStage("material")}
                        className="dr-btn-secondary rounded-full px-4 py-1.5 text-xs font-medium"
                      >
                        Baca ulang materi
                      </button>
                      <button
                        type="button"
                        onClick={() => router.push("/feed")}
                        className="dr-btn-primary rounded-full px-4 py-1.5 text-xs font-semibold"
                        style={{ backgroundColor: "var(--dr-forest)", color: "var(--dr-on-primary)" }}
                      >
                        Ke Feed
                      </button>
                    </div>
                  </div>
                  {shareNote.trim().length > 0 && (
                    <blockquote
                      className="border-l-2 pl-3.5 text-sm italic leading-relaxed"
                      style={{ borderColor: "var(--dr-terracotta)", color: "var(--dr-muted)" }}
                    >
                      “{shareNote.trim()}”
                    </blockquote>
                  )}
                </div>
              ) : (
                <div
                  className="space-y-4 rounded-2xl border p-5"
                  style={{
                    borderColor: "var(--dr-border)",
                    backgroundColor: "var(--dr-surface)",
                  }}
                >
                  <div className="space-y-1.5">
                    <label
                      htmlFor="posttest-reflection-input"
                      className="block text-xs font-semibold uppercase tracking-wider"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      Catatan Refleksi Posttest (wajib sebelum ke Feed)
                    </label>
                    <textarea
                      id="posttest-reflection-input"
                      rows={2}
                      maxLength={500}
                      value={shareNote}
                      onChange={(e) => setShareNote(e.target.value)}
                      placeholder="Tulis poin kunci atau hal baru yang kamu pahami setelah mempelajari materi ini…"
                      className="w-full rounded-xl border px-3.5 py-2.5 text-sm"
                      style={{
                        borderColor: "var(--dr-border)",
                        backgroundColor: "var(--dr-paper)",
                        color: "var(--dr-ink)",
                      }}
                    />
                  </div>

                  <div
                    className="space-y-2 rounded-xl border p-3.5"
                    style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-paper)" }}
                  >
                    <p
                      className="text-[11px] font-semibold uppercase tracking-wider"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      Tampilan di Feed
                    </p>
                    <div className="grid gap-2 sm:grid-cols-2">
                      <label
                        className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs"
                        style={{
                          borderColor: !showScoreInFeed ? "var(--dr-forest)" : "var(--dr-border)",
                          backgroundColor: !showScoreInFeed ? "var(--dr-surface-soft)" : "transparent",
                        }}
                      >
                        <input
                          type="radio"
                          name="feed_visibility_mode"
                          checked={!showScoreInFeed}
                          onChange={() => setShowScoreInFeed(false)}
                          className="mt-0.5"
                        />
                        <span>
                          <strong className="block" style={{ color: "var(--dr-ink)" }}>
                            Sembunyikan angka nilai
                          </strong>
                          <span style={{ color: "var(--dr-muted)" }}>
                            Tetap dibagikan ke Feed hanya sebagai status “Menyelesaikan” &amp; catatan refleksi, tanpa angka nilai.
                          </span>
                        </span>
                      </label>
                      <label
                        className="flex cursor-pointer items-start gap-2.5 rounded-lg border p-2.5 text-xs"
                        style={{
                          borderColor: showScoreInFeed ? "var(--dr-forest)" : "var(--dr-border)",
                          backgroundColor: showScoreInFeed ? "var(--dr-surface-soft)" : "transparent",
                        }}
                      >
                        <input
                          type="radio"
                          name="feed_visibility_mode"
                          checked={showScoreInFeed}
                          onChange={() => setShowScoreInFeed(true)}
                          className="mt-0.5"
                        />
                        <span>
                          <strong className="block" style={{ color: "var(--dr-ink)" }}>
                            Tampilkan nilai ({postResult?.score ?? 0}%)
                          </strong>
                          <span style={{ color: "var(--dr-muted)" }}>
                            Bagikan skor Pretest → Posttest secara terbuka.
                          </span>
                        </span>
                      </label>
                    </div>
                  </div>

                  {shareError && (
                    <p className="text-xs font-medium text-red-700 dark:text-red-300">
                      {shareError}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                    <span className="text-xs" style={{ color: "var(--dr-muted)" }}>
                      {(postResult?.score ?? 0) < DEFAULT_PASSING_SCORE
                        ? `Nilai masih di bawah ${DEFAULT_PASSING_SCORE}%. Kamu bisa Retake untuk memperkuat pemahaman atau langsung Selesai.`
                        : "Hasilmu tersimpan di Rapor dan akan dibagikan ke Feed sesuai pilihan di atas."}
                    </span>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="button"
                        disabled={sharing}
                        onClick={handleRetakePosttest}
                        className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-semibold sm:text-sm"
                      >
                        Retake
                      </button>

                      <button
                        type="button"
                        onClick={() => void handleSharePosttestResult()}
                        className="dr-btn-secondary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-4 text-xs font-medium transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 motion-reduce:transition-none sm:text-sm"
                      >
                        {shareCopied ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                            <span>Teks Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Share2 className="h-4 w-4 shrink-0" strokeWidth={1.75} aria-hidden="true" />
                            <span>Bagikan Skor</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={sharing}
                        onClick={() => void finishPosttestAndPublish()}
                        className="dr-btn-primary inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-full px-6 text-xs font-semibold transition-transform active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] focus-visible:ring-offset-2 disabled:opacity-50 motion-reduce:transition-none sm:text-sm"
                        style={{
                          backgroundColor: "var(--dr-forest)",
                          color: "var(--dr-on-primary)",
                        }}
                      >
                        {!sharing && <Check className="h-4 w-4 shrink-0" strokeWidth={1.9} aria-hidden="true" />}
                        <span>{sharing ? "Mengunggah…" : "Selesai & ke Feed"}</span>
                      </button>
                    </div>
                    <p
                      className="pt-2 text-right text-[11px] tracking-wide opacity-60"
                      style={{ color: "var(--dr-muted)" }}
                    >
                      di-rumah.com
                    </p>
                  </div>
                </div>
              )}

              {remedialPopupOpen && (postResult?.score ?? 0) < DEFAULT_PASSING_SCORE && (
                <ModalPortal>
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="Nilai Remedial — Retake Posttest"
                    className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
                  >
                  <div
                    className="w-full max-w-md space-y-4 rounded-2xl border p-6 shadow-xl"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-paper)",
                    }}
                  >
                    <div className="flex items-center gap-3">
                      <BrotyPortrait
                        emotion={scoreToBrotyEmotion(postResult?.score ?? 0, lesson.slug)}
                        size={48}
                        className="border"
                        style={{ borderColor: "var(--dr-border)" }}
                      />
                      <div>
                        <p className="text-xs font-bold uppercase tracking-wider" style={{ color: "var(--dr-terracotta)" }}>
                          Nilai Remedial ({postResult?.score ?? 0}%)
                        </p>
                        <h3 className="font-editorial text-xl" style={{ color: "var(--dr-ink)" }}>
                          Ingin Retake Posttest?
                        </h3>
                      </div>
                    </div>

                    <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
                      Skor kamu saat ini <strong>{postResult?.score ?? 0}%</strong> ({postResult?.correct ?? 0}/{postResult?.total ?? 0} benar), di bawah batas lulus <strong>{DEFAULT_PASSING_SCORE}%</strong>. Kamu bisa langsung <strong>Retake</strong> sekarang atau tutup pop-up untuk melihat pembahasan dan menekan <strong>Selesai</strong> ke Feed.
                    </p>

                    <div className="flex items-center justify-end gap-2.5 pt-2">
                      <button
                        type="button"
                        onClick={() => setRemedialPopupOpen(false)}
                        className="dr-btn-secondary rounded-full px-4 py-2 text-xs font-medium sm:text-sm"
                      >
                        Lihat pembahasan
                      </button>
                      <button
                        type="button"
                        onClick={isLocked ? undefined : handleRetakePosttest}
                        className="dr-btn-primary rounded-full px-5 py-2 text-xs font-semibold sm:text-sm"
                        style={{
                          backgroundColor: "var(--dr-forest)",
                          color: "var(--dr-on-primary)",
                        }}
                      >
                        Retake sekarang
                      </button>
                    </div>
                  </div>
                  </div>
                </ModalPortal>
              )}

              {/* Daftar kunci jawaban & pembahasan lengkap */}
              <div className="space-y-8">
                {quiz.map((q, idx) => {
                  const keyAns = postResult?.correctAnswers?.[q.num];
                  const chosenAns = postAnswers[String(q.num)];
                  return (
                    <fieldset
                      key={q.num}
                      className="space-y-3 border-b pb-7"
                      style={{ borderColor: "var(--dr-divider)" }}
                    >
                      <legend className="text-base font-medium leading-relaxed">
                        {(() => {
                          const { level, cleanHtml } = extractDifficultyTag(q.question);
                          return (
                            <span className="flex flex-col gap-2">
                              <span className="flex items-center gap-2">
                                <span
                                  className="font-editorial text-sm font-normal"
                                  style={{ color: "var(--dr-muted)" }}
                                >
                                  Soal {idx + 1}
                                </span>
                                <DifficultyPill level={level} />
                              </span>
                              <span dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(cleanHtml) }} />
                            </span>
                          );
                        })()}
                      </legend>
                      <div className="space-y-2 pt-1">
                        {(retakeSeed > 0 ? shuffleWithSeed(Object.entries(q.options), retakeSeed * 31 + q.num) : Object.entries(q.options)).map(([letter, optHtml]) => {
                          const isRight = Boolean(keyAns === letter);
                          const isWrongChosen = Boolean(
                            chosenAns === letter && keyAns !== letter
                          );
                          const isSelected = chosenAns === letter;
                          return (
                            <label
                              key={letter}
                              className="flex cursor-default items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm transition-colors"
                              style={{
                                borderColor: isRight
                                  ? "#15803d"
                                  : isWrongChosen
                                    ? "#b91c1c"
                                    : isSelected
                                      ? "var(--dr-forest)"
                                      : "var(--dr-border)",
                                backgroundColor: isRight
                                  ? "rgba(21,128,61,0.08)"
                                  : isWrongChosen
                                    ? "rgba(185,28,28,0.08)"
                                    : isSelected
                                      ? "var(--dr-surface-soft)"
                                      : "var(--dr-surface)",
                              }}
                            >
                              <span className="flex items-start gap-3">
                                <input
                                  type="radio"
                                  name={`post_${q.num}`}
                                  value={letter}
                                  disabled
                                  checked={isSelected}
                                  readOnly
                                  className="mt-1"
                                />
                                <span
                                  dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(`<strong>${letter}.</strong> ${optHtml}`,) }}
                                />
                              </span>
                              {isRight && (
                                <span className="shrink-0 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                                  Benar
                                </span>
                              )}
                              {isWrongChosen && (
                                <span className="shrink-0 text-xs font-semibold text-red-700 dark:text-red-400">
                                  Pilihanmu
                                </span>
                              )}
                            </label>
                          );
                        })}
                      </div>
                      {postResult.explanations?.[q.num] && (
                        <div
                          className="mt-3 rounded-xl border-l-4 px-4 py-3 text-xs leading-relaxed"
                          style={{
                            borderColor: "var(--dr-forest)",
                            backgroundColor: "var(--dr-surface-soft)",
                            color: "var(--dr-ink)",
                          }}
                        >
                          <p
                            className="mb-1 text-[11px] font-bold uppercase tracking-wider"
                            style={{ color: "var(--dr-forest)" }}
                          >
                            Pembahasan
                          </p>
                          <div
                            dangerouslySetInnerHTML={{ __html: sanitizeLessonHtml(postResult.explanations[q.num],) }}
                          />
                        </div>
                      )}
                    </fieldset>
                  );
                })}
              </div>
            </div>
          )}
        </section>
      )}

      {zoomImg && (
        <ModalPortal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={zoomImg.alt}
            onClick={() => {
              setZoomImg(null);
              setZoomScale(1);
            }}
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-2 backdrop-blur-sm sm:p-4"
            style={{
              paddingBottom: "max(0.5rem, env(safe-area-inset-bottom))",
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative flex max-h-[92dvh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-[var(--dr-paper)] p-2.5 shadow-2xl sm:p-3.5"
            >
              <div
                className="mb-2 flex items-center justify-between gap-2 border-b pb-2"
                style={{ borderColor: "var(--dr-divider)" }}
              >
                <p
                  className="min-w-0 flex-1 truncate pl-1 text-xs font-medium"
                  style={{ color: "var(--dr-muted)" }}
                >
                  {zoomImg.alt}
                </p>
                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setZoomScale((s) => (s === 1 ? 2 : 1))}
                    aria-pressed={zoomScale === 2}
                    className="dr-tabular inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border px-3 text-xs font-semibold transition-colors active:scale-95"
                    style={{
                      borderColor: zoomScale === 2 ? "var(--dr-forest)" : "var(--dr-border)",
                      backgroundColor:
                        zoomScale === 2 ? "var(--dr-forest)" : "var(--dr-surface)",
                      color: zoomScale === 2 ? "var(--dr-on-primary)" : "var(--dr-ink)",
                    }}
                  >
                    {zoomScale === 2 ? "1× Fit" : "2× Zoom"}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setZoomImg(null);
                      setZoomScale(1);
                    }}
                    aria-label="Tutup gambar"
                    className="inline-flex min-h-[36px] cursor-pointer items-center justify-center rounded-full border px-3.5 text-xs font-semibold transition-colors active:scale-95"
                    style={{
                      borderColor: "var(--dr-border)",
                      backgroundColor: "var(--dr-surface)",
                      color: "var(--dr-ink)",
                    }}
                  >
                    Tutup
                  </button>
                </div>
              </div>

              <div
                className="flex-1 overflow-auto overscroll-contain rounded-xl bg-[var(--dr-surface)]"
                style={{
                  WebkitOverflowScrolling: "touch",
                  touchAction: "pan-x pan-y pinch-zoom",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={zoomImg.src}
                  alt={zoomImg.alt}
                  onClick={() => setZoomScale((s) => (s === 1 ? 2 : 1))}
                  className={
                    zoomScale === 2
                      ? "block w-[200%] max-w-none cursor-zoom-out sm:w-[165%]"
                      : "mx-auto block max-h-[78dvh] w-auto max-w-full cursor-zoom-in object-contain"
                  }
                />
              </div>

              <p
                className="mt-1.5 text-center text-[11px]"
                style={{ color: "var(--dr-muted)" }}
              >
                {zoomScale === 2
                  ? "Geser dengan jari untuk melihat detail · ketuk gambar untuk kembali"
                  : "Ketuk gambar atau tekan 2× Zoom untuk memperbesar detail"}
              </p>
            </div>
          </div>
        </ModalPortal>
      )}
    </div>
  );
}
