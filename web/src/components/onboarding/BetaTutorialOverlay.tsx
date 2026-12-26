"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { usePathname, useRouter } from "next/navigation";
import {
  BETA_TUTORIAL_CONFIG,
  BETA_TUTORIAL_STEPS,
  type BetaTutorialStep,
} from "./betaTutorialSteps";

interface BetaTutorialOverlayProps {
  isAuthenticated: boolean;
  completedLessonsCount: number;
  hasCompletedPosttest: boolean;
  forceActive?: boolean;
}

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
  right: number;
  bottom: number;
  radius: number;
}

interface ViewportMetrics {
  w: number;
  h: number;
  offsetTop: number;
  keyboardOpen: boolean;
}

type LessonPhase =
  | "none"
  | "pretest_intro"
  | "pretest_q1"
  | "pretest_active"
  | "material"
  | "posttest_intro";

const emptySubscribe = () => () => {};

// Hidup selama 1 sesi SPA; reset otomatis ke Langkah 1 di "/" saat reload atau tutup-buka web
let hasInitializedPageLoad = false;
let inMemoryStepIdx = 0;

function readCompletedFromStorage(): boolean {
  if (typeof window === "undefined") return false;
  try {
    const raw = window.localStorage.getItem(BETA_TUTORIAL_CONFIG.storageKey);
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { completed?: boolean };
    return Boolean(parsed.completed);
  } catch {
    return false;
  }
}

function writeCompletedToStorage(completed: boolean): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      BETA_TUTORIAL_CONFIG.storageKey,
      JSON.stringify({ completed })
    );
  } catch {
    // ignore storage errors
  }
}

function isVisibleElement(el: HTMLElement | null): el is HTMLElement {
  if (!el) return false;
  if (el.closest(".dr-tutorial-dialog")) return false;
  const style = window.getComputedStyle(el);
  if (style.display === "none" || style.visibility === "hidden" || Number(style.opacity) === 0) {
    return false;
  }
  const r = el.getBoundingClientRect();
  return r.width > 8 && r.height > 8;
}

function isElementInViewport(el: HTMLElement | null): boolean {
  if (!isVisibleElement(el)) return false;
  const r = el.getBoundingClientRect();
  const vh = window.visualViewport?.height ?? window.innerHeight;
  return r.top < vh - 60 && r.bottom > 70;
}

function findButtonByText(keywords: string[], scope: ParentNode = document): HTMLElement | null {
  const candidates = Array.from(scope.querySelectorAll("button, a")) as HTMLElement[];
  return (
    candidates.find((el) => {
      if (!isVisibleElement(el)) return false;
      const t = (el.textContent ?? "").trim().toLowerCase();
      return keywords.some((kw) => t.includes(kw));
    }) ?? null
  );
}

function findHeaderLink(href: string): HTMLElement | null {
  const selectors = [
    `header a[href="${href}"]`,
    `nav a[href="${href}"]`,
    `a[href="${href}"]`,
  ];
  for (const sel of selectors) {
    const el = document.querySelector(sel) as HTMLElement | null;
    if (isVisibleElement(el)) return el;
  }
  return null;
}

function findMobileMenuButton(): HTMLElement | null {
  const buttons = Array.from(document.querySelectorAll("header button, nav button")) as HTMLElement[];
  const byAria = buttons.find((b) => {
    if (!isVisibleElement(b)) return false;
    const label = `${b.getAttribute("aria-label") ?? ""} ${b.getAttribute("title") ?? ""}`.toLowerCase();
    return label.includes("menu") || label.includes("navigasi") || label.includes("drawer");
  });
  if (byAria) return byAria;
  const visibleIconBtns = buttons.filter((b) => isVisibleElement(b) && Boolean(b.querySelector("svg")));
  if (visibleIconBtns.length === 0) return null;
  visibleIconBtns.sort((a, b) => b.getBoundingClientRect().right - a.getBoundingClientRect().right);
  return visibleIconBtns[0] ?? null;
}

function findMobileDrawerLink(href: string): HTMLElement | null {
  const links = Array.from(document.querySelectorAll(`a[href="${href}"]`)) as HTMLElement[];
  return (
    links.find((el) => {
      if (!isVisibleElement(el)) return false;
      if (el.closest("main")) return false;
      const r = el.getBoundingClientRect();
      return r.top >= 52 || Boolean(el.closest("aside, [role='dialog'], [data-mobile-menu]"));
    }) ?? null
  );
}

function getNextMobileNavHref(stepId: BetaTutorialStep["id"], pathname: string): string | null {
  if (stepId === "defer_posttest" && pathname.startsWith("/notifications")) return "/feed";
  if (stepId === "hide_score") return pathname.startsWith("/feed") ? "/communities" : "/feed";
  if (stepId === "community" && !pathname.startsWith("/communities")) return "/communities";
  if (stepId === "dominion") return pathname.startsWith("/communities") ? "/ranking" : "/communities";
  if (stepId === "leaderboard") return pathname.startsWith("/ranking") ? "/materi" : "/ranking";
  if (stepId === "neverending" && !pathname.startsWith("/neverending") && pathname !== "/materi") {
    return "/materi";
  }
  return null;
}

function findNotificationBell(): HTMLElement | null {
  const direct = findHeaderLink("/notifications");
  if (direct) return direct;
  const headerEls = Array.from(
    document.querySelectorAll("header a, header button, nav a, nav button")
  ) as HTMLElement[];
  return (
    headerEls.find((el) => {
      if (!isVisibleElement(el)) return false;
      const aria = (el.getAttribute("aria-label") ?? "").toLowerCase();
      const title = (el.getAttribute("title") ?? "").toLowerCase();
      return aria.includes("notifikasi") || title.includes("notifikasi") || aria.includes("bell");
    }) ?? null
  );
}

function findDominionWelcomeCard(pathname: string): HTMLElement | null {
  if (!pathname.startsWith("/auth")) return null;
  const explicit = document.querySelector("[data-tutorial='dominion-card']") as HTMLElement | null;
  if (isVisibleElement(explicit)) return explicit;

  const lanjutBtn = findButtonByText(["lanjut ke materi"]);
  if (lanjutBtn) {
    let cur: HTMLElement | null = lanjutBtn.parentElement;
    while (cur && cur !== document.body) {
      const txt = (cur.textContent ?? "").toLowerCase();
      if (
        txt.includes("selamat datang di dominion") &&
        cur.offsetWidth >= 260 &&
        cur.offsetWidth <= window.innerWidth * 0.94
      ) {
        return cur;
      }
      cur = cur.parentElement;
    }
  }

  const allNodes = Array.from(
    document.querySelectorAll("[role='dialog'], section, article, div")
  ) as HTMLElement[];
  let best: HTMLElement | null = null;
  for (const n of allNodes) {
    if (!isVisibleElement(n)) continue;
    const txt = (n.textContent ?? "").toLowerCase();
    if (!txt.includes("selamat datang di dominion") || !txt.includes("lanjut ke materi")) continue;
    if (n.offsetWidth < 260 || n.offsetWidth > window.innerWidth * 0.94) continue;
    if (!best || n.offsetWidth < best.offsetWidth) {
      best = n;
    }
  }
  return best;
}

function findWideMateriContainer(): HTMLElement | null {
  const firstCard = Array.from(document.querySelectorAll('main a[href^="/materi/"]')).find((a) => {
    const txt = (a.textContent ?? "").toLowerCase();
    return !txt.includes("kembali") && !txt.includes("katalog");
  }) as HTMLElement | null;
  if (!isVisibleElement(firstCard)) return null;

  const tabsEl = document.querySelector("main [role='tablist'], main button") as HTMLElement | null;
  let cur: HTMLElement | null = firstCard.parentElement;
  while (cur && cur.tagName !== "MAIN" && cur !== document.body) {
    if (tabsEl && cur.contains(tabsEl) && !cur.textContent?.toLowerCase().includes("neverending")) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return (firstCard.closest("section") as HTMLElement | null) ?? firstCard.parentElement ?? firstCard;
}

function findNeverendingBannerOnMateri(): HTMLElement | null {
  const link = document.querySelector('main a[href="/neverending"]') as HTMLElement | null;
  if (!isVisibleElement(link)) return null;
  const card = link.closest("section, article, [class*='rounded-2xl'], [class*='rounded-3xl']") as HTMLElement | null;
  if (isVisibleElement(card) && card.offsetWidth < window.innerWidth * 0.94) {
    return card;
  }
  return link;
}

function findPendingNotificationsBlock(): HTMLElement | null {
  const mainEl = document.querySelector("main");
  if (!mainEl) return null;
  const pendingLink = Array.from(mainEl.querySelectorAll("a, li, article, div")).find((n) => {
    const el = n as HTMLElement;
    const t = (el.textContent ?? "").toLowerCase();
    return (
      isVisibleElement(el) &&
      t.includes("belum dikerjakan") &&
      el.offsetHeight >= 48 &&
      el.offsetHeight <= 420 &&
      el.offsetWidth >= 260
    );
  }) as HTMLElement | null;
  if (pendingLink) {
    const listWrap = pendingLink.parentElement;
    if (isVisibleElement(listWrap) && listWrap.offsetHeight <= window.innerHeight * 0.72) {
      return listWrap;
    }
    return pendingLink;
  }
  const fallback = mainEl.querySelector("section, ul, div") as HTMLElement | null;
  return isVisibleElement(fallback) ? fallback : null;
}

function findFeedShowcaseBlock(): HTMLElement | null {
  const mainEl = document.querySelector("main");
  if (!mainEl) return null;
  const direct = mainEl.querySelector('[data-tutorial="feed-hide-score-toggle"]') as HTMLElement | null;
  if (isVisibleElement(direct)) return direct;
  const firstCard = mainEl.querySelector("article, form, section") as HTMLElement | null;
  return isVisibleElement(firstCard) ? firstCard : null;
}

function detectLessonPhase(pathname: string): LessonPhase {
  if (!/^\/materi\/[^/]+\/[^/]+/.test(pathname)) return "none";

  const mainEl = document.querySelector("main") ?? document.body;
  const mainText = (mainEl.textContent ?? "").toLowerCase();

  if (findButtonByText(["mulai pretest"], mainEl)) {
    return "pretest_intro";
  }

  if (findButtonByText(["kerjakan nanti", "tunda posttest", "cek perkembangan saya"], mainEl)) {
    return "posttest_intro";
  }

  if (findButtonByText(["lanjut ke posttest"], mainEl) || document.querySelector(".dr-article-content, .dr-article-body")) {
    return "material";
  }

  const unsureEl = document.querySelector('[data-tutorial="pretest-unsure-option"]') as HTMLElement | null;
  if (isVisibleElement(unsureEl) || mainText.includes("pretest")) {
    const isQ1 = mainText.includes("soal 1 dari");
    const hasAnsweredAny =
      /[1-9]\d*\/\d+\s+terjawab/i.test(mainText) ||
      Boolean(mainEl.querySelector('input[type="radio"]:checked'));
    if (isQ1 && !hasAnsweredAny) {
      return "pretest_q1";
    }
    return "pretest_active";
  }

  return "none";
}

function measureSpotlight(
  el: HTMLElement,
  vw: number,
  vh: number,
  options?: { spacious?: boolean }
): SpotlightRect | null {
  const raw = el.getBoundingClientRect();
  if (raw.width < 8 || raw.height < 8) return null;

  const isPillOrCompact = raw.height <= 56;
  const padX = isPillOrCompact ? 3 : options?.spacious ? 14 : 8;
  const padY = isPillOrCompact ? 3 : options?.spacious ? 12 : 8;
  const headerOffset = vw < 768 ? 64 : 74;
  const isTallSection = raw.height > vh - headerOffset - 48;

  const top = isTallSection ? Math.max(headerOffset, raw.top - padY) : Math.max(8, raw.top - padY);
  const bottom = isTallSection ? Math.min(vh - 8, raw.bottom + padY) : Math.min(vh - 8, raw.bottom + padY);
  const left = Math.max(8, raw.left - padX);
  const right = Math.min(vw - 8, raw.right + padX);

  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  if (width < 10 || height < 10) return null;

  const computedRadius = Number.parseFloat(window.getComputedStyle(el).borderRadius) || 14;
  const maxNaturalRadius = Math.round(Math.min(width, height) / 2);
  const radius =
    isPillOrCompact && computedRadius >= height / 2 - 4
      ? maxNaturalRadius
      : options?.spacious
        ? Math.min(20, maxNaturalRadius)
        : Math.min(Math.max(computedRadius + 4, 12), maxNaturalRadius);

  return { top, left, width, height, right, bottom, radius };
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min;
  return Math.min(Math.max(value, min), max);
}

export function BetaTutorialOverlay({
  isAuthenticated,
  completedLessonsCount,
  hasCompletedPosttest,
  forceActive = false,
}: BetaTutorialOverlayProps) {
  void completedLessonsCount;
  void hasCompletedPosttest;

  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const backGuardRef = useRef<number | null>(null);
  const lastLessonUrlRef = useRef<string | null>(null);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [stepIdx, setStepIdx] = useState<number>(() => (hasInitializedPageLoad ? inMemoryStepIdx : 0));
  const [completed, setCompleted] = useState<boolean>(() => readCompletedFromStorage());
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [isDominionCardVisible, setIsDominionCardVisible] = useState(false);
  const [lessonPhase, setLessonPhase] = useState<LessonPhase>("none");
  const [posttestBtnInView, setPosttestBtnInView] = useState(false);
  const [dominionSectionInView, setDominionSectionInView] = useState(false);
  const [viewport, setViewport] = useState<ViewportMetrics>({
    w: 1280,
    h: 800,
    offsetTop: 0,
    keyboardOpen: false,
  });
  const [dialogSize, setDialogSize] = useState<{ w: number; h: number }>({ w: 352, h: 200 });
  const [isMobileInputFocused, setIsMobileInputFocused] = useState(false);
  const [minimizedKey, setMinimizedKey] = useState<string | null>(null);
  const [isMobileDrawerTargetActive, setIsMobileDrawerTargetActive] = useState(false);

  const lastIdx = BETA_TUTORIAL_STEPS.length - 1;
  const active = mounted && (forceActive || !completed);
  const step: BetaTutorialStep = BETA_TUTORIAL_STEPS[stepIdx] ?? BETA_TUTORIAL_STEPS[0];

  const updateStep = useCallback(
    (nextIdx: number) => {
      if (nextIdx > lastIdx) {
        inMemoryStepIdx = 0;
        setCompleted(true);
        writeCompletedToStorage(true);
        return;
      }
      const clamped = Math.min(Math.max(nextIdx, 0), lastIdx);
      inMemoryStepIdx = clamped;
      setStepIdx(clamped);
    },
    [lastIdx]
  );

  useEffect(() => {
    if (/^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      lastLessonUrlRef.current = pathname;
    }
  }, [pathname]);

  // Reset otomatis ke Langkah 1 di "/" jika user reload atau keluar-masuk web sebelum selesai
  useEffect(() => {
    if (!mounted) return;
    if (hasInitializedPageLoad) return;
    hasInitializedPageLoad = true;

    if (!completed && !forceActive) {
      inMemoryStepIdx = 0;
      const id = window.requestAnimationFrame(() => {
        setStepIdx(0);
        setRect(null);
      });
      if (pathname !== "/") {
        router.replace("/");
      }
      return () => window.cancelAnimationFrame(id);
    }
  }, [mounted, completed, forceActive, pathname, router]);

  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const syncViewport = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const vv = window.visualViewport;
        const w = Math.round(vv?.width ?? window.innerWidth);
        const h = Math.round(vv?.height ?? window.innerHeight);
        const offsetTop = Math.round(vv?.offsetTop ?? 0);
        const keyboardOpen = w < 1024 && window.innerHeight - h > 110;
        setViewport({ w, h, offsetTop, keyboardOpen });
      });
    };
    syncViewport();
    window.addEventListener("resize", syncViewport, { passive: true });
    window.visualViewport?.addEventListener("resize", syncViewport, { passive: true });
    window.visualViewport?.addEventListener("scroll", syncViewport, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("scroll", syncViewport);
    };
  }, [active]);

  // Sembunyikan tutorial saat keyboard atau picker <select> aktif di mobile
  useEffect(() => {
    if (!active) return;
    let blurTimer = 0;
    const isFormField = (target: EventTarget | null) =>
      target instanceof HTMLElement &&
      Boolean(target.closest("input, textarea, select, [contenteditable='true']"));

    const onFocusIn = (e: FocusEvent) => {
      if (window.innerWidth >= 1024) return;
      if (isFormField(e.target)) {
        if (blurTimer) window.clearTimeout(blurTimer);
        setIsMobileInputFocused(true);
      }
    };

    const onFocusOut = () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      blurTimer = window.setTimeout(() => {
        setIsMobileInputFocused(isFormField(document.activeElement));
      }, 120);
    };

    document.addEventListener("focusin", onFocusIn, true);
    document.addEventListener("focusout", onFocusOut, true);
    return () => {
      if (blurTimer) window.clearTimeout(blurTimer);
      document.removeEventListener("focusin", onFocusIn, true);
      document.removeEventListener("focusout", onFocusOut, true);
    };
  }, [active]);

  // Tambah ruang scroll bawah di mobile agar tombol paling bawah tidak pernah ketutup kartu panduan
  useEffect(() => {
    if (!active || viewport.w >= 1024) return;
    const prevPadding = document.body.style.paddingBottom;
    document.body.style.paddingBottom = `${Math.min(Math.max(dialogSize.h + 40, 180), 280)}px`;
    return () => {
      document.body.style.paddingBottom = prevPadding;
    };
  }, [active, viewport.w, dialogSize.h]);

  useEffect(() => {
    if (!active || !dialogRef.current) return;
    const node = dialogRef.current;
    const syncSize = () => {
      const box = node.getBoundingClientRect();
      if (box.width > 40 && box.height > 40) {
        setDialogSize({ w: Math.round(box.width), h: Math.round(box.height) });
      }
    };
    syncSize();
    const ro = new ResizeObserver(syncSize);
    ro.observe(node);
    return () => ro.disconnect();
  }, [active, stepIdx, isDominionCardVisible, lessonPhase, posttestBtnInView, viewport.w]);

  // Progresi otomatis berbasis aksi nyata di halaman
  useEffect(() => {
    if (!active) return;
    if (backGuardRef.current === stepIdx) return;

    let nextIdx: number | null = null;

    if (step.id === "pick_lesson" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      nextIdx = 1;
    } else if (step.id === "pretest_unsure" && lessonPhase === "material") {
      nextIdx = 2;
    } else if (
      step.id === "seya_companion" &&
      (lessonPhase === "posttest_intro" || pathname.startsWith("/notifications"))
    ) {
      nextIdx = 3;
    } else if (step.id === "defer_posttest" && pathname.startsWith("/feed")) {
      nextIdx = 4;
    } else if (step.id === "hide_score" && pathname.startsWith("/communities")) {
      nextIdx = 5;
    } else if (step.id === "community" && pathname.startsWith("/communities") && dominionSectionInView) {
      nextIdx = 6;
    } else if (step.id === "dominion" && pathname.startsWith("/ranking")) {
      nextIdx = 7;
    } else if (
      step.id === "leaderboard" &&
      (pathname === "/materi" || pathname.startsWith("/neverending"))
    ) {
      nextIdx = 8;
    }

    if (nextIdx !== null) {
      const target = nextIdx;
      const id = window.requestAnimationFrame(() => {
        updateStep(target);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [active, step.id, stepIdx, pathname, lessonPhase, dominionSectionInView, updateStep]);

  useEffect(() => {
    backGuardRef.current = null;
  }, [pathname]);

  // Lacak target spotlight sesuai isi halaman yang sedang diulas
  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let settleTimer1 = 0;
    let settleTimer2 = 0;
    let scrolledOnce = false;
    let observedTarget: HTMLElement | null = null;
    const targetResizeObserver = new ResizeObserver(() => updateRect());

    const updateRect = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const vw = window.visualViewport?.width ?? window.innerWidth;
        const vh = window.visualViewport?.height ?? window.innerHeight;
        const onAuthRoute = pathname.startsWith("/auth");

        const dominionWelcome = findDominionWelcomeCard(pathname);
        setIsDominionCardVisible(Boolean(dominionWelcome));

        const phase = detectLessonPhase(pathname);
        setLessonPhase(phase);

        const posttestBtn =
          phase === "material"
            ? findButtonByText(["lanjut ke posttest"], document.querySelector("main") ?? document)
            : null;
        setPosttestBtnInView(isElementInViewport(posttestBtn));

        const domSection = pathname.startsWith("/communities")
          ? (document.querySelector('[data-tutorial="dominion-section"]') as HTMLElement | null)
          : null;
        setDominionSectionInView(isElementInViewport(domSection));

        let el: HTMLElement | null = null;
        let shouldAutoScroll = true;

        if (dominionWelcome) {
          el = dominionWelcome;
          shouldAutoScroll = false;
        } else if (step.id === "pick_lesson") {
          if (!isAuthenticated) {
            if (onAuthRoute) {
              shouldAutoScroll = false;
              const authForm = document.querySelector("main form") as HTMLElement | null;
              el =
                (authForm?.closest(
                  "section, article, [class*='rounded-2xl'], [class*='rounded-3xl'], [class*='max-w-']"
                ) as HTMLElement | null) ?? authForm;
            } else {
              el = findHeaderLink("/auth") ?? findButtonByText(["masuk"]);
              shouldAutoScroll = false;
            }
          } else if (pathname === "/materi" || /^\/materi\/[^/]+$/.test(pathname)) {
            el = findWideMateriContainer();
          } else {
            el =
              findButtonByText(["jelajahi materi"], document.querySelector("main") ?? document) ??
              findHeaderLink("/materi");
            shouldAutoScroll = false;
          }
        } else if (step.id === "pretest_unsure") {
          if (phase === "pretest_intro") {
            el = findButtonByText(["mulai pretest"], document.querySelector("main") ?? document);
          } else if (phase === "pretest_q1") {
            el = document.querySelector('[data-tutorial="pretest-unsure-option"]') as HTMLElement | null;
          } else if (phase === "pretest_active") {
            el = null;
            shouldAutoScroll = false;
          }
        } else if (step.id === "seya_companion") {
          shouldAutoScroll = false;
          if (posttestBtn && isElementInViewport(posttestBtn)) {
            el = posttestBtn;
          } else {
            el = null;
          }
        } else if (step.id === "defer_posttest") {
          shouldAutoScroll = false;
          if (pathname.startsWith("/notifications")) {
            el = findPendingNotificationsBlock();
          } else if (phase === "posttest_intro") {
            el =
              findButtonByText(["kerjakan nanti", "tunda posttest"], document.querySelector("main") ?? document) ??
              findNotificationBell();
          } else {
            el = findNotificationBell();
          }
        } else if (step.id === "hide_score") {
          shouldAutoScroll = false;
          if (pathname.startsWith("/feed")) {
            el = findFeedShowcaseBlock();
          } else {
            el = findHeaderLink("/feed") ?? (vw < 1024 ? findMobileMenuButton() : null);
          }
        } else if (step.id === "community") {
          shouldAutoScroll = false;
          if (pathname.startsWith("/communities")) {
            el = document.querySelector('[data-tutorial="community-section"]') as HTMLElement | null;
          } else {
            el = findHeaderLink("/communities") ?? (vw < 1024 ? findMobileMenuButton() : null);
          }
        } else if (step.id === "dominion") {
          shouldAutoScroll = false;
          if (pathname.startsWith("/communities")) {
            el = domSection;
          } else {
            el = findHeaderLink("/communities") ?? (vw < 1024 ? findMobileMenuButton() : null);
          }
        } else if (step.id === "leaderboard") {
          shouldAutoScroll = false;
          if (pathname.startsWith("/ranking")) {
            el = document.querySelector('[data-tutorial="leaderboard-card"]') as HTMLElement | null;
          } else {
            el = findHeaderLink("/ranking") ?? (vw < 1024 ? findMobileMenuButton() : null);
          }
        } else if (step.id === "neverending") {
          if (pathname.startsWith("/neverending")) {
            el = document.querySelector('[data-tutorial="neverending-entry"]') as HTMLElement | null;
          } else if (pathname === "/materi") {
            el = findNeverendingBannerOnMateri();
          } else {
            el = findHeaderLink("/materi") ?? (vw < 1024 ? findMobileMenuButton() : null);
            shouldAutoScroll = false;
          }
        }

        // Khusus mobile: begitu user membuka menu garis 3 (☰), langsung sorot item tujuan di dalam drawer
        const nextMobileHref = vw < 1024 ? getNextMobileNavHref(step.id, pathname) : null;
        const drawerTarget = nextMobileHref ? findMobileDrawerLink(nextMobileHref) : null;
        if (drawerTarget) {
          el = drawerTarget;
          shouldAutoScroll = false;
          setIsMobileDrawerTargetActive(true);
        } else {
          setIsMobileDrawerTargetActive(false);
        }

        if (el !== observedTarget) {
          targetResizeObserver.disconnect();
          observedTarget = el;
          if (el) targetResizeObserver.observe(el);
        }

        if (!isVisibleElement(el)) {
          if (!settleTimer1) {
            settleTimer1 = window.setTimeout(() => {
              settleTimer1 = 0;
              if (!observedTarget || !isVisibleElement(observedTarget)) {
                setRect(null);
              }
            }, 140);
          }
          return;
        }
        if (settleTimer1) {
          window.clearTimeout(settleTimer1);
          settleTimer1 = 0;
        }

        const raw = el.getBoundingClientRect();
        const headerOffset = vw < 768 ? 68 : 78;
        if (shouldAutoScroll && !scrolledOnce && (raw.top < headerOffset || raw.bottom > vh - 32)) {
          scrolledOnce = true;
          const isTall = raw.height > vh * 0.65;
          el.scrollIntoView({ behavior: "smooth", block: isTall ? "start" : "center" });
          settleTimer1 = window.setTimeout(updateRect, 180);
          settleTimer2 = window.setTimeout(updateRect, 450);
        }

        const isWideCatalog =
          step.id === "pick_lesson" &&
          (pathname === "/materi" || /^\/materi\/[^/]+$/.test(pathname));
        setRect(measureSpotlight(el, vw, vh, { spacious: isWideCatalog }));
      });
    };

    const clearId = window.requestAnimationFrame(() => {
      updateRect();
    });

    const mutationObserver = new MutationObserver(updateRect);
    mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["checked", "class", "style"],
    });
    window.addEventListener("resize", updateRect, { passive: true });
    window.addEventListener("scroll", updateRect, { passive: true, capture: true });
    window.addEventListener("change", updateRect, { passive: true, capture: true });
    window.visualViewport?.addEventListener("resize", updateRect, { passive: true });

    return () => {
      window.cancelAnimationFrame(clearId);
      if (rafId) window.cancelAnimationFrame(rafId);
      if (settleTimer1) window.clearTimeout(settleTimer1);
      if (settleTimer2) window.clearTimeout(settleTimer2);
      mutationObserver.disconnect();
      targetResizeObserver.disconnect();
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect, true);
      window.removeEventListener("change", updateRect, true);
      window.visualViewport?.removeEventListener("resize", updateRect);
    };
  }, [active, pathname, step.id, isAuthenticated]);

  // Mode terang penuh (0% penggelap) untuk membaca soal pretest Q2+ dan membaca materi
  const clearReadingMode =
    (step.id === "pretest_unsure" && lessonPhase === "pretest_active") ||
    (step.id === "seya_companion" && lessonPhase === "material" && !posttestBtnInView);

  // Mode ulasan halaman: bingkai konten utama dengan ring hijau tegas + 0% penggelap agar konten & navbar sama-sama jelas
  const isPageReviewMode =
    !isMobileDrawerTargetActive &&
    ((step.id === "defer_posttest" && pathname.startsWith("/notifications")) ||
      (step.id === "hide_score" && pathname.startsWith("/feed")) ||
      (step.id === "community" && pathname.startsWith("/communities")) ||
      (step.id === "dominion" && pathname.startsWith("/communities")) ||
      (step.id === "leaderboard" && pathname.startsWith("/ranking")));

  const isMobile = viewport.w < 1024;
  const isMobileHidden = isMobile && (viewport.keyboardOpen || isMobileInputFocused);
  const currentContextKey = `${stepIdx}:${pathname}:${isDominionCardVisible ? "dom" : "std"}`;
  const isMobileMinimized =
    isMobile &&
    (minimizedKey === currentContextKey ||
      (isDominionCardVisible && minimizedKey !== `open:${currentContextKey}`));

  const spotlightStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!rect || clearReadingMode || isMobileHidden) return undefined;
    return {
      position: "fixed",
      boxSizing: "border-box",
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      borderRadius: rect.radius,
      boxShadow: isPageReviewMode
        ? "0 0 0 4px rgba(37, 76, 67, 0.16)"
        : "0 0 0 9999px rgba(15, 23, 20, 0.62)",
      border: "2px solid var(--dr-forest)",
      pointerEvents: "none",
      zIndex: 9990,
      transition:
        "top 380ms cubic-bezier(0.22,1,0.36,1), left 380ms cubic-bezier(0.22,1,0.36,1), width 380ms cubic-bezier(0.22,1,0.36,1), height 380ms cubic-bezier(0.22,1,0.36,1), border-radius 300ms ease",
    };
  }, [rect, clearReadingMode, isPageReviewMode, isMobileHidden]);

  const dialogPositionStyle = useMemo<React.CSSProperties>(() => {
    const { w: vw, h: vh, offsetTop, keyboardOpen } = viewport;
    const isDesktop = vw >= 1024;
    const margin = isDesktop ? 20 : 12;
    const headerSafeTop = (isDesktop ? 82 : 66) + offsetTop;
    const bottomSafeEdge = offsetTop + vh - margin;

    const effectiveRect = clearReadingMode ? null : rect;
    const targetW = isDesktop ? Math.min(352, vw - margin * 2) : Math.min(420, vw - margin * 2);
    const cardH = Math.min(Math.max(dialogSize.h, 140), Math.round(vh * 0.46));

    // Default: pojok kanan-bawah (desktop) atau bawah-tengah (mobile)
    let x = isDesktop ? Math.round(vw - targetW - margin) : Math.round((vw - targetW) / 2);
    let y = Math.round(bottomSafeEdge - cardH);

    if (isDesktop && effectiveRect && !isPageReviewMode) {
      const gap = 18;
      const isNavbarTarget = effectiveRect.top < 76;

      if (isNavbarTarget) {
        x = Math.round(effectiveRect.left + effectiveRect.width / 2 - targetW / 2);
        y = Math.round(effectiveRect.bottom + 14);
      } else {
        const spaceRight = vw - effectiveRect.right;
        const spaceLeft = effectiveRect.left;
        const spaceBelow = vh - effectiveRect.bottom;
        const spaceAbove = effectiveRect.top - headerSafeTop;

        if (spaceRight >= targetW + gap + margin) {
          x = Math.round(effectiveRect.right + gap);
          y = Math.round(effectiveRect.top + effectiveRect.height / 2 - cardH / 2);
        } else if (spaceLeft >= targetW + gap + margin) {
          x = Math.round(effectiveRect.left - targetW - gap);
          y = Math.round(effectiveRect.top + effectiveRect.height / 2 - cardH / 2);
        } else if (spaceBelow >= cardH + gap + margin) {
          x = Math.round(effectiveRect.left + effectiveRect.width / 2 - targetW / 2);
          y = Math.round(effectiveRect.bottom + gap);
        } else if (spaceAbove >= cardH + gap + margin) {
          x = Math.round(effectiveRect.left + effectiveRect.width / 2 - targetW / 2);
          y = Math.round(effectiveRect.top - cardH - gap);
        }
      }
    } else if (!isDesktop) {
      if (isMobileMinimized) {
        const pillW = 196;
        return {
          position: "fixed",
          top: 0,
          left: 0,
          zIndex: 9995,
          width: `${pillW}px`,
          transform: `translate3d(${Math.max(10, vw - pillW - 12)}px, ${Math.max(10, offsetTop + 12)}px, 0)`,
          transition: "transform 280ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease",
          opacity: isMobileHidden ? 0 : 1,
          pointerEvents: isMobileHidden ? "none" : "auto",
          willChange: "transform",
        };
      }
      if (keyboardOpen) {
        x = Math.round((vw - targetW) / 2);
        y = Math.round(headerSafeTop);
      } else if (effectiveRect && !isPageReviewMode) {
        const targetInLowerHalf =
          effectiveRect.top + effectiveRect.height / 2 > vh * 0.52 &&
          effectiveRect.top > cardH + headerSafeTop + 12;
        x = Math.round((vw - targetW) / 2);
        y = targetInLowerHalf ? Math.round(headerSafeTop) : Math.round(bottomSafeEdge - cardH);
      }
    }

    const clampedX = Math.round(clamp(x, margin, vw - targetW - margin));
    const clampedY = Math.round(clamp(y, headerSafeTop, bottomSafeEdge - cardH));

    return {
      position: "fixed",
      top: 0,
      left: 0,
      zIndex: 9995,
      width: `${targetW}px`,
      transform: `translate3d(${clampedX}px, ${clampedY}px, 0)`,
      transition:
        "transform 400ms cubic-bezier(0.22, 1, 0.36, 1), width 320ms cubic-bezier(0.22, 1, 0.36, 1)",
      opacity: isMobileHidden ? 0 : 1,
      pointerEvents: isMobileHidden ? "none" : "auto",
      willChange: "transform",
    };
  }, [viewport, dialogSize.h, rect, clearReadingMode, isPageReviewMode, isMobileHidden, isMobileMinimized]);

  if (!active) return null;

  const handleGoBack = () => {
    if (stepIdx <= 0) return;
    const prevIdx = stepIdx - 1;
    const prevStep = BETA_TUTORIAL_STEPS[prevIdx];
    backGuardRef.current = prevIdx;
    updateStep(prevIdx);

    if (prevStep.id === "pick_lesson") {
      router.push("/materi");
    } else if (prevStep.id === "pretest_unsure" || prevStep.id === "seya_companion") {
      router.push(lastLessonUrlRef.current || "/materi");
    } else if (prevStep.id === "defer_posttest") {
      router.push("/notifications");
    } else if (prevStep.id === "hide_score") {
      router.push("/feed");
    } else if (prevStep.id === "community") {
      if (!pathname.startsWith("/communities")) {
        router.push("/communities");
      } else {
        window.scrollTo({ top: 0, behavior: "smooth" });
      }
    } else if (prevStep.id === "dominion") {
      if (!pathname.startsWith("/communities")) {
        router.push("/communities");
      } else {
        document.querySelector('[data-tutorial="dominion-section"]')?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }
    } else if (prevStep.id === "leaderboard") {
      router.push("/ranking");
    }
  };

  const progressPct = Math.round(((stepIdx + 1) / BETA_TUTORIAL_STEPS.length) * 100);
  const canGoBack = stepIdx > 0 && !isDominionCardVisible;
  const isFinishedReady = step.id === "neverending" && pathname.startsWith("/neverending");

  // Copy natural Seya tanpa 4th-wall break
  let displayTitle = step.title;
  let displayBody = step.body;
  let actionHint = "Lanjutkan di halaman";

  if (isDominionCardVisible) {
    displayTitle = "Kenalan dengan Dominion-mu!";
    displayBody =
      "Ini Dominion tempat kampusmu bernaung—wilayah belajar bareng sejawat satu region. Cek profilnya, lalu pilih Lanjut ke materi.";
    actionHint = "Klik “Lanjut ke materi”";
  } else if (step.id === "pick_lesson") {
    if (!isAuthenticated) {
      if (pathname.startsWith("/auth")) {
        displayTitle = "Masuk dulu ya";
        displayBody = "Silakan masuk atau buat akun supaya progres belajarmu selalu tersimpan.";
        actionHint = "Masuk atau buat akun";
      } else {
        displayTitle = "Masuk dulu untuk mulai";
        displayBody = "Klik tombol Masuk agar Seya bisa menyimpan catatan dan progres belajarmu.";
        actionHint = "Klik “Masuk”";
      }
    } else if (pathname === "/materi" || /^\/materi\/[^/]+$/.test(pathname)) {
      actionHint = "Pilih satu materi";
    } else {
      displayTitle = "Buka katalog materi";
      displayBody = "Pilih Jelajahi Materi atau menu Materi untuk mulai belajar dari satu topik dulu.";
      actionHint = "Buka menu “Materi”";
    }
  } else if (step.id === "pretest_unsure") {
    if (lessonPhase === "pretest_intro") {
      displayTitle = "Mulai pretest dulu ya";
      displayBody =
        "Pretest ini bukan penilaian akhir—cuma bantu Seya tahu bagian mana yang paling berguna untukmu. Yuk mulai.";
      actionHint = "Klik “Mulai pretest”";
    } else if (lessonPhase === "pretest_q1") {
      displayTitle = "Pretest tanpa tekanan";
      displayBody =
        "Kalau ketemu soal yang belum yakin jawabannya, kamu bisa pilih “Hehe, saya belum tahu” di bawah opsi E.";
      actionHint = "Pilih jawaban Soal 1";
    } else if (lessonPhase === "pretest_active") {
      displayTitle = "Pelan-pelan saja ya";
      displayBody = "Lanjutkan sampai semua soal selesai dan terkunci supaya materinya langsung terbuka.";
      actionHint = "Selesaikan pretest";
    }
  } else if (step.id === "seya_companion") {
    if (posttestBtnInView) {
      displayTitle = "Siap cek perkembanganmu?";
      displayBody = "Kamu sudah sampai di akhir materi. Pilih Lanjut ke posttest untuk melihat langkah berikutnya.";
      actionHint = "Klik “Lanjut ke posttest”";
    } else {
      displayTitle = "Bedah materi bersama Seya";
      displayBody =
        "Di sini materi disusun ringkas dan rapi bareng Seya. Baca sekilas, lalu gulir ke paling bawah untuk lanjut ke posttest.";
      actionHint = "Gulir ke bawah materi";
    }
  } else if (step.id === "defer_posttest") {
    if (pathname.startsWith("/notifications")) {
      displayTitle = "Pengingat posttest di Notifikasi";
      displayBody = isMobile
        ? "Semua posttest yang masih tertunda tersimpan rapi di sini. Selanjutnya, buka menu garis tiga (☰) di kanan atas lalu pilih Feed."
        : "Semua posttest yang masih tertunda tersimpan rapi di sini agar bisa kamu lanjutkan kapan saja. Yuk mampir ke Feed.";
      actionHint = isMobile
        ? isMobileDrawerTargetActive
          ? "Pilih “Feed” di menu"
          : "Buka ☰ → pilih “Feed”"
        : "Buka menu “Feed”";
    } else if (lessonPhase === "posttest_intro") {
      displayTitle = "Bisa tunda posttest kapan saja";
      displayBody =
        "Kalau belum sempat sekarang, pilih Kerjakan nanti—Seya simpan pengingatnya di ikon lonceng Notifikasi.";
      actionHint = "Klik “Kerjakan nanti” / lonceng";
    } else {
      displayTitle = "Cek ikon lonceng Notifikasi";
      displayBody = "Buka ikon lonceng di kanan atas untuk melihat daftar posttest yang masih tertunda.";
      actionHint = "Klik ikon lonceng";
    }
  } else if (step.id === "hide_score") {
    if (isMobile) {
      displayBody = pathname.startsWith("/feed")
        ? "Di Feed kamu bisa berbagi catatan, pertanyaan, atau progres belajar—dan bebas menyembunyikan nilai kalau mau. Buka menu garis tiga (☰) di kanan atas lalu pilih Komunitas."
        : "Buka menu garis tiga (☰) di kanan atas lalu pilih Feed untuk melihat Feed Sejawat.";
      actionHint = pathname.startsWith("/feed")
        ? isMobileDrawerTargetActive
          ? "Pilih “Komunitas” di menu"
          : "Buka ☰ → pilih “Komunitas”"
        : isMobileDrawerTargetActive
          ? "Pilih “Feed” di menu"
          : "Buka ☰ → pilih “Feed”";
    } else {
      actionHint = pathname.startsWith("/feed") ? "Buka menu “Komunitas”" : "Buka menu “Feed”";
    }
  } else if (step.id === "community") {
    if (isMobile && !pathname.startsWith("/communities")) {
      displayBody = "Buka menu garis tiga (☰) di kanan atas lalu pilih Komunitas.";
      actionHint = isMobileDrawerTargetActive ? "Pilih “Komunitas” di menu" : "Buka ☰ → pilih “Komunitas”";
    } else {
      actionHint = pathname.startsWith("/communities") ? "Gulir ke Peta Dominion" : "Buka menu “Komunitas”";
    }
  } else if (step.id === "dominion") {
    if (isMobile) {
      displayBody =
        "Ini peta 12 wilayah Dominion tempat kampus-kampus FK bernaung. Setelah melihatnya, buka menu garis tiga (☰) di kanan atas lalu pilih Peringkat.";
      actionHint = isMobileDrawerTargetActive ? "Pilih “Peringkat” di menu" : "Buka ☰ → pilih “Peringkat”";
    } else {
      actionHint = "Buka menu “Peringkat”";
    }
  } else if (step.id === "leaderboard") {
    if (isMobile) {
      displayBody =
        "Di sini kamu bisa memantau capaian umum maupun tab Materi tanpa memaksa menampilkan EXP mentah. Terakhir, buka menu garis tiga (☰) di kanan atas lalu pilih Materi.";
      actionHint = isMobileDrawerTargetActive ? "Pilih “Materi” di menu" : "Buka ☰ → pilih “Materi”";
    } else {
      actionHint = "Buka menu “Materi”";
    }
  } else if (step.id === "neverending") {
    if (pathname.startsWith("/neverending")) {
      displayTitle = "Mode Neverending siap!";
      displayBody =
        "Kamu sudah mengenal seluruh ruang di-rumah. Kapan pun ingin latihan lintas materi tanpa batas, ruang ini selalu terbuka.";
    } else {
      displayTitle = "Kenalan dengan Neverending";
      displayBody = "Buka mode Neverending di bawah katalog untuk latihan campuran lintas materi tanpa batas.";
      actionHint = "Klik “NEVERENDING”";
    }
  }

  return (
    <>
      {!isMobileHidden && !clearReadingMode && !isPageReviewMode && !spotlightStyle && (
        <div
          className="fixed inset-0 z-[9989] pointer-events-none transition-opacity duration-300"
          style={{ backgroundColor: "rgba(15, 23, 20, 0.2)" }}
          aria-hidden="true"
        />
      )}
      {spotlightStyle && (
        <div className="dr-tutorial-spotlight" style={spotlightStyle} aria-hidden="true" />
      )}

      <div style={dialogPositionStyle}>
        {isMobileMinimized ? (
          <button
            type="button"
            onClick={() => setMinimizedKey(`open:${currentContextKey}`)}
            className="dr-pressable flex w-full items-center justify-between gap-2 rounded-full border px-3.5 py-2 text-xs font-semibold shadow-lg"
            style={{
              backgroundColor: "var(--dr-surface)",
              borderColor: "var(--dr-forest)",
              color: "var(--dr-forest)",
            }}
          >
            <span className="truncate">
              {isDominionCardVisible ? "Klik Lanjut ke materi" : "Panduan Seya"}
            </span>
            <span className="shrink-0 opacity-75">
              {stepIdx + 1}/{BETA_TUTORIAL_STEPS.length}
            </span>
          </button>
        ) : (
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="false"
          aria-live="polite"
          aria-label="Panduan Seya"
          className="dr-tutorial-dialog pointer-events-auto w-full max-h-[42dvh] sm:max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border shadow-2xl"
          style={{
            backgroundColor: "var(--dr-surface)",
            borderColor: "var(--dr-forest)",
            color: "var(--dr-ink)",
          }}
        >
          <div
            className="h-1 w-full overflow-hidden rounded-t-2xl"
            style={{ backgroundColor: "var(--dr-surface-soft)" }}
          >
            <div
              className="h-full transition-all duration-300"
              style={{ width: `${progressPct}%`, backgroundColor: "var(--dr-forest)" }}
            />
          </div>

          <div className="p-4 sm:p-5">
            <div
              className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--dr-forest)" }}
            >
              <span>Panduan Seya</span>
              <span className="flex items-center gap-2">
                <span>
                  {stepIdx + 1} / {BETA_TUTORIAL_STEPS.length}
                </span>
                {isMobile && (
                  <button
                    type="button"
                    onClick={() => setMinimizedKey(currentContextKey)}
                    className="rounded-md border px-1.5 py-0.5 text-[10px] font-semibold normal-case tracking-normal"
                    style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
                    aria-label="Lipat panduan sementara"
                  >
                    Lipat
                  </button>
                )}
              </span>
            </div>

            <h3 className="text-[15px] font-bold leading-snug sm:text-base">{displayTitle}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed opacity-90 sm:text-sm">{displayBody}</p>

            <div className="mt-4 flex items-center justify-between gap-2">
              {canGoBack ? (
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="dr-pressable min-h-[38px] rounded-xl border px-3.5 py-1.5 text-xs font-semibold sm:text-sm"
                  style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
                >
                  Kembali
                </button>
              ) : (
                <span />
              )}

              {isFinishedReady ? (
                <button
                  type="button"
                  onClick={() => updateStep(lastIdx + 1)}
                  className="dr-pressable min-h-[38px] rounded-xl px-4 py-1.5 text-xs font-semibold text-white sm:text-sm"
                  style={{ backgroundColor: "var(--dr-forest)" }}
                >
                  Selesai
                </button>
              ) : (
                <span
                  className="inline-flex min-h-[38px] items-center rounded-xl px-3 py-1.5 text-xs font-medium"
                  style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
                >
                  {actionHint}
                </span>
              )}
            </div>
          </div>
        </div>
        )}
      </div>
    </>
  );
}
