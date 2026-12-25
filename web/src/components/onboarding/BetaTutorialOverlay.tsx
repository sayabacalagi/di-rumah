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

const emptySubscribe = () => () => {};

function readStoredTutorialState(): { stepIdx: number; completed: boolean } {
  if (typeof window === "undefined") {
    return { stepIdx: 0, completed: false };
  }
  try {
    const raw = window.localStorage.getItem(BETA_TUTORIAL_CONFIG.storageKey);
    if (!raw) return { stepIdx: 0, completed: false };
    const parsed = JSON.parse(raw) as { stepIdx?: number; completed?: boolean };
    const stepIdx =
      typeof parsed.stepIdx === "number"
        ? Math.min(Math.max(parsed.stepIdx, 0), BETA_TUTORIAL_STEPS.length - 1)
        : 0;
    return { stepIdx, completed: Boolean(parsed.completed) };
  } catch {
    return { stepIdx: 0, completed: false };
  }
}

function getRouteLabel(routeHint: string): string {
  switch (routeHint) {
    case "/materi":
      return "Buka katalog materi";
    case "/notifications":
      return "Buka Notifikasi";
    case "/feed":
      return "Buka Feed";
    case "/communities":
      return "Buka Komunitas";
    case "/explore":
      return "Buka Dominion";
    case "/ranking":
      return "Buka Peringkat";
    case "/neverending":
      return "Buka Neverending";
    default:
      return "Lanjut ke halaman";
  }
}

function isOnStepRoute(step: BetaTutorialStep, pathname: string): boolean {
  if (!step.routeHint) return true;
  if (step.routeHint === "/materi") {
    return pathname === "/materi" || pathname.startsWith("/materi/");
  }
  if (step.id === "defer_posttest" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
    return true;
  }
  return pathname === step.routeHint || pathname.startsWith(`${step.routeHint}/`);
}

function isVisibleElement(el: HTMLElement | null): el is HTMLElement {
  if (!el) return false;
  if (el.closest(".dr-tutorial-dialog")) return false;
  const r = el.getBoundingClientRect();
  return r.width > 8 && r.height > 8;
}

function findDominionCard(pathname: string): HTMLElement | null {
  if (!pathname.startsWith("/auth")) return null;
  const explicit = document.querySelector("[data-tutorial='dominion-card']") as HTMLElement | null;
  if (isVisibleElement(explicit)) return explicit;
  const nodes = Array.from(
    document.querySelectorAll("main section, main article, main div, [role='dialog']")
  ) as HTMLElement[];
  const hit = nodes.find(
    (n) =>
      isVisibleElement(n) &&
      n.textContent?.includes("SELAMAT DATANG DI DOMINION") &&
      n.offsetWidth > 240 &&
      n.offsetWidth < window.innerWidth * 0.94
  );
  if (!hit) return null;
  return (
    (hit.closest("[class*='rounded-2xl'], [class*='rounded-3xl'], section, article") as HTMLElement | null) ??
    hit
  );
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
    if (tabsEl && cur.contains(tabsEl) && !cur.textContent?.includes("NEVERENDING")) {
      return cur;
    }
    cur = cur.parentElement;
  }
  return (firstCard.closest("section") as HTMLElement | null) ?? firstCard.parentElement ?? firstCard;
}

function findPretestStartButton(): HTMLElement | null {
  const buttons = Array.from(document.querySelectorAll("main button, main a")) as HTMLElement[];
  return (
    buttons.find(
      (b) => isVisibleElement(b) && (b.textContent ?? "").toLowerCase().includes("mulai pretest")
    ) ?? null
  );
}

function findDeferPosttestButton(): HTMLElement | null {
  const btns = Array.from(document.querySelectorAll("main button, main a")) as HTMLElement[];
  return (
    btns.find((b) => {
      const t = (b.textContent ?? "").toLowerCase();
      return (
        isVisibleElement(b) &&
        (t.includes("kerjakan nanti") || t.includes("tunda posttest") || t.includes("nanti saja"))
      );
    }) ?? null
  );
}

function findFallbackTarget(step: BetaTutorialStep, pathname: string): HTMLElement | null {
  if (step.id === "pretest_unsure" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
    return findPretestStartButton();
  }

  if (step.id === "seya_companion" && pathname.startsWith("/materi")) {
    const seyaImg = document.querySelector('main img[alt*="seya" i]') as HTMLElement | null;
    const container =
      (seyaImg?.closest("aside, section, [class*='rounded-2xl'], [class*='rounded-xl']") as HTMLElement | null) ??
      seyaImg;
    return isVisibleElement(container) ? container : null;
  }

  if (step.id === "defer_posttest") {
    const deferBtn = findDeferPosttestButton();
    if (deferBtn) return deferBtn;
    if (pathname.startsWith("/notifications")) {
      const notifMain = document.querySelector("main section, main > div") as HTMLElement | null;
      return isVisibleElement(notifMain) ? notifMain : null;
    }
  }

  if (step.id === "hide_score" && pathname.startsWith("/feed")) {
    const labels = Array.from(document.querySelectorAll("main label, main button")) as HTMLElement[];
    const hideToggle = labels.find((el) => {
      const t = (el.textContent ?? "").toLowerCase();
      return isVisibleElement(el) && (t.includes("sembunyikan nilai") || t.includes("tanpa nilai"));
    });
    if (hideToggle) return hideToggle;
    const composer = document.querySelector("main form, main textarea") as HTMLElement | null;
    const box = (composer?.closest("form, section, [class*='rounded-2xl']") as HTMLElement | null) ?? composer;
    return isVisibleElement(box) ? box : null;
  }

  return null;
}

function measureSpotlight(el: HTMLElement, vw: number, vh: number): SpotlightRect | null {
  const raw = el.getBoundingClientRect();
  if (raw.width < 8 || raw.height < 8) return null;

  const headerOffset = vw < 768 ? 64 : 74;
  const pad = 4;
  const isTallSection = raw.height > vh - headerOffset - 48;

  const top = isTallSection ? Math.max(headerOffset, raw.top - pad) : raw.top - pad;
  const bottom = isTallSection ? Math.min(vh - 8, raw.bottom + pad) : raw.bottom + pad;
  const left = Math.max(6, raw.left - pad);
  const right = Math.min(vw - 6, raw.right + pad);

  const width = Math.max(0, right - left);
  const height = Math.max(0, bottom - top);
  if (width < 12 || height < 12) return null;

  const computedRadius = Number.parseFloat(window.getComputedStyle(el).borderRadius) || 12;
  const maxNaturalRadius = Math.round(Math.min(width, height) / 2);
  const radius = Math.min(Math.max(computedRadius + 2, 10), maxNaturalRadius);

  return { top, left, width, height, right, bottom, radius };
}

export function BetaTutorialOverlay({
  isAuthenticated,
  completedLessonsCount,
  hasCompletedPosttest,
  forceActive = false,
}: BetaTutorialOverlayProps) {
  const router = useRouter();
  const pathname = usePathname();
  const dialogRef = useRef<HTMLDivElement | null>(null);
  const navigatingBackRef = useRef(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const initialState = useMemo(() => readStoredTutorialState(), []);
  const [stepIdx, setStepIdx] = useState<number>(initialState.stepIdx);
  const [completed, setCompleted] = useState<boolean>(initialState.completed);
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [isDominionCardVisible, setIsDominionCardVisible] = useState(false);
  const [isPretestStartVisible, setIsPretestStartVisible] = useState(false);
  const [isDeferButtonVisible, setIsDeferButtonVisible] = useState(false);
  const [viewport, setViewport] = useState<{ w: number; h: number }>({ w: 1280, h: 800 });
  const [dialogHeight, setDialogHeight] = useState<number>(210);

  const lastIdx = BETA_TUTORIAL_STEPS.length - 1;
  const isCompleted = completed || (completedLessonsCount >= 1 && stepIdx === lastIdx);

  const persistStep = useCallback(
    (nextIdx: number) => {
      if (nextIdx > lastIdx) {
        setCompleted(true);
        return;
      }
      setStepIdx(Math.min(Math.max(nextIdx, 0), lastIdx));
    },
    [lastIdx]
  );

  useEffect(() => {
    if (!mounted) return;
    try {
      window.localStorage.setItem(
        BETA_TUTORIAL_CONFIG.storageKey,
        JSON.stringify({ stepIdx, completed: isCompleted })
      );
    } catch {
      // ignore storage errors
    }
  }, [mounted, stepIdx, isCompleted]);

  // Clear back-navigation guard once user leaves lesson runner route
  useEffect(() => {
    if (!/^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      navigatingBackRef.current = false;
    }
  }, [pathname]);

  const eligibleForTutorial = !hasCompletedPosttest;
  const active =
    mounted && (forceActive || (eligibleForTutorial && !isCompleted && completedLessonsCount < 1));
  const step: BetaTutorialStep = BETA_TUTORIAL_STEPS[stepIdx] ?? BETA_TUTORIAL_STEPS[0];

  // Track viewport size accurately on Desktop + Mobile Safari
  useEffect(() => {
    if (!active) return;
    let rafId = 0;
    const syncViewport = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const vv = window.visualViewport;
        setViewport({
          w: Math.round(vv?.width ?? window.innerWidth),
          h: Math.round(vv?.height ?? window.innerHeight),
        });
      });
    };
    syncViewport();
    window.addEventListener("resize", syncViewport, { passive: true });
    window.visualViewport?.addEventListener("resize", syncViewport, { passive: true });
    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("resize", syncViewport);
      window.visualViewport?.removeEventListener("resize", syncViewport);
    };
  }, [active]);

  // Measure actual dialog height for collision-free placement
  useEffect(() => {
    if (!active || !dialogRef.current) return;
    const node = dialogRef.current;
    const ro = new ResizeObserver((entries) => {
      const h = Math.round(entries[0]?.contentRect.height ?? 0);
      if (h > 40) setDialogHeight(h + 32);
    });
    ro.observe(node);
    return () => ro.disconnect();
  }, [active, stepIdx, isDominionCardVisible, isPretestStartVisible]);

  // Auto-advance Step 1 -> Step 2 when entering a lesson runner route (unless navigating back)
  useEffect(() => {
    if (!active || navigatingBackRef.current) return;
    if (step.id === "pick_lesson" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      const id = window.requestAnimationFrame(() => {
        persistStep(stepIdx + 1);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [active, step.id, pathname, stepIdx, persistStep]);

  // Auto-advance Step 3 -> Step 4 when posttest defer screen ("Kerjakan nanti") appears
  useEffect(() => {
    if (!active) return;
    if (step.id === "seya_companion" && isDeferButtonVisible) {
      const id = window.requestAnimationFrame(() => {
        persistStep(stepIdx + 1);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [active, step.id, isDeferButtonVisible, stepIdx, persistStep]);

  // Track spotlight target smoothly across route/DOM/resize/scroll changes
  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let settleTimer1 = 0;
    let settleTimer2 = 0;
    let scrolledOnce = false;

    const updateRect = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const vw = window.visualViewport?.width ?? window.innerWidth;
        const vh = window.visualViewport?.height ?? window.innerHeight;
        const onAuthRoute = pathname.startsWith("/auth");
        const dominionEl = findDominionCard(pathname);
        setIsDominionCardVisible(Boolean(dominionEl));

        const pretestStartEl =
          step.id === "pretest_unsure" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)
            ? findPretestStartButton()
            : null;
        setIsPretestStartVisible(Boolean(pretestStartEl));

        const deferBtnEl =
          /^\/materi\/[^/]+\/[^/]+/.test(pathname) ? findDeferPosttestButton() : null;
        setIsDeferButtonVisible(Boolean(deferBtnEl));

        let el: HTMLElement | null = null;

        if (dominionEl) {
          el = dominionEl;
        } else if (step.id === "pick_lesson" && !isAuthenticated && onAuthRoute) {
          const authForm = document.querySelector("main form") as HTMLElement | null;
          el =
            (authForm?.closest(
              "section, article, [class*='rounded-2xl'], [class*='rounded-3xl'], [class*='max-w-']"
            ) as HTMLElement | null) ?? authForm;
        } else if (
          step.id === "pick_lesson" &&
          (pathname === "/materi" || /^\/materi\/[^/]+$/.test(pathname))
        ) {
          el = findWideMateriContainer();
        } else {
          const direct = document.querySelector(step.targetSelector) as HTMLElement | null;
          el = isVisibleElement(direct) ? direct : findFallbackTarget(step, pathname);
        }

        if (!isVisibleElement(el)) {
          setRect(null);
          return;
        }

        const raw = el.getBoundingClientRect();
        if (!scrolledOnce && (raw.top < 76 || raw.bottom > vh - 32)) {
          scrolledOnce = true;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
          settleTimer1 = window.setTimeout(updateRect, 180);
          settleTimer2 = window.setTimeout(updateRect, 420);
        }

        setRect(measureSpotlight(el, vw, vh));
      });
    };

    updateRect();
    const observer = new MutationObserver(updateRect);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", updateRect, { passive: true });
    window.addEventListener("scroll", updateRect, { passive: true });
    window.visualViewport?.addEventListener("resize", updateRect, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      if (settleTimer1) window.clearTimeout(settleTimer1);
      if (settleTimer2) window.clearTimeout(settleTimer2);
      observer.disconnect();
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
      window.visualViewport?.removeEventListener("resize", updateRect);
    };
  }, [active, pathname, step, isAuthenticated]);

  const needsAuthOnStep1 = step.id === "pick_lesson" && !isAuthenticated;
  const isAuthSideDock =
    pathname.startsWith("/auth") && (needsAuthOnStep1 || isDominionCardVisible);
  const onTargetRoute = isOnStepRoute(step, pathname);
  const allowPageInteraction = Boolean(rect) || isAuthSideDock || onTargetRoute;

  // True when user should click the spotlighted element on the page instead of a card "Lanjut" button
  const waitingForPageClick =
    isDominionCardVisible ||
    isAuthSideDock ||
    (step.id === "pick_lesson" && !needsAuthOnStep1 && onTargetRoute) ||
    (step.id === "pretest_unsure" && isPretestStartVisible);

  const spotlightStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!rect) return undefined;
    return {
      position: "fixed",
      boxSizing: "border-box",
      top: rect.top,
      left: rect.left,
      width: rect.width,
      height: rect.height,
      borderRadius: rect.radius,
      boxShadow: "0 0 0 9999px rgba(15, 23, 20, 0.66)",
      border: "2px solid var(--dr-forest)",
      pointerEvents: "none",
      zIndex: 9990,
      transition:
        "top 260ms cubic-bezier(0.22,1,0.36,1), left 260ms cubic-bezier(0.22,1,0.36,1), width 260ms cubic-bezier(0.22,1,0.36,1), height 260ms cubic-bezier(0.22,1,0.36,1), border-radius 220ms ease",
    };
  }, [rect]);

  const dialogPositionStyle = useMemo<React.CSSProperties>(() => {
    const baseTransition =
      "left 360ms cubic-bezier(0.22, 1, 0.36, 1), top 360ms cubic-bezier(0.22, 1, 0.36, 1), transform 360ms cubic-bezier(0.22, 1, 0.36, 1), width 300ms cubic-bezier(0.22, 1, 0.36, 1)";
    const vw = viewport.w;
    const vh = viewport.h;
    const estH = Math.min(Math.max(dialogHeight, 170), vh * 0.45);

    // Desktop (>= 1024px)
    if (vw >= 1024) {
      const cardW = Math.min(352, Math.max(296, vw - 48));
      const gap = 20;
      const safeTopMin = 84;
      const safeBottomMax = vh - 20;

      if (rect) {
        const spaceRight = vw - rect.right;
        const spaceLeft = rect.left;
        const spaceBelow = vh - rect.bottom;
        const spaceAbove = rect.top - safeTopMin;

        const idealCenterY = rect.top + rect.height / 2;
        const clampedCenterY = Math.max(
          safeTopMin + estH / 2,
          Math.min(idealCenterY, safeBottomMax - estH / 2)
        );

        // 1. Samping kanan spotlight
        if (spaceRight >= cardW + gap + 16) {
          return {
            position: "fixed",
            zIndex: 9995,
            left: `${Math.round(rect.right + gap)}px`,
            top: `${Math.round(clampedCenterY)}px`,
            width: `${cardW}px`,
            transform: "translate3d(0, -50%, 0)",
            transition: baseTransition,
          };
        }

        // 2. Samping kiri spotlight
        if (spaceLeft >= cardW + gap + 16) {
          return {
            position: "fixed",
            zIndex: 9995,
            left: `${Math.round(rect.left - cardW - gap)}px`,
            top: `${Math.round(clampedCenterY)}px`,
            width: `${cardW}px`,
            transform: "translate3d(0, -50%, 0)",
            transition: baseTransition,
          };
        }

        // 3. Tepat di bawah spotlight
        if (spaceBelow >= estH + gap + 12) {
          const wideW = Math.min(440, vw - 32);
          const centerX = Math.max(
            wideW / 2 + 16,
            Math.min(rect.left + rect.width / 2, vw - wideW / 2 - 16)
          );
          return {
            position: "fixed",
            zIndex: 9995,
            left: `${Math.round(centerX)}px`,
            top: `${Math.round(rect.bottom + gap)}px`,
            width: `${wideW}px`,
            transform: "translate3d(-50%, 0, 0)",
            transition: baseTransition,
          };
        }

        // 4. Tepat di atas spotlight
        if (spaceAbove >= estH + gap + 12) {
          const wideW = Math.min(440, vw - 32);
          const centerX = Math.max(
            wideW / 2 + 16,
            Math.min(rect.left + rect.width / 2, vw - wideW / 2 - 16)
          );
          return {
            position: "fixed",
            zIndex: 9995,
            left: `${Math.round(centerX)}px`,
            top: `${Math.round(rect.top - gap)}px`,
            width: `${wideW}px`,
            transform: "translate3d(-50%, -100%, 0)",
            transition: baseTransition,
          };
        }

        // 5. Fallback pojok kanan-bawah
        return {
          position: "fixed",
          zIndex: 9995,
          left: `${Math.round(vw - cardW - 20)}px`,
          top: `${Math.round(vh - 20)}px`,
          width: `${cardW}px`,
          transform: "translate3d(0, -100%, 0)",
          transition: baseTransition,
        };
      }

      if (allowPageInteraction) {
        return {
          position: "fixed",
          zIndex: 9995,
          left: `${Math.round(vw - cardW - 24)}px`,
          top: `${Math.round(vh - 24)}px`,
          width: `${cardW}px`,
          transform: "translate3d(0, -100%, 0)",
          transition: baseTransition,
        };
      }

      return {
        position: "fixed",
        zIndex: 9995,
        left: "50%",
        top: "50%",
        width: "min(92vw, 460px)",
        transform: "translate3d(-50%, -50%, 0)",
        transition: baseTransition,
      };
    }

    // Mobile & Tablet (< 1024px)
    if (allowPageInteraction) {
      const targetInLowerHalf = rect
        ? rect.top + rect.height / 2 > vh * 0.54 && rect.top > estH + 84
        : false;
      if (targetInLowerHalf) {
        return {
          position: "fixed",
          zIndex: 9995,
          left: "50%",
          top: "calc(env(safe-area-inset-top, 0px) + 68px)",
          width: "min(94vw, 440px)",
          transform: "translate3d(-50%, 0, 0)",
          transition: baseTransition,
        };
      }

      return {
        position: "fixed",
        zIndex: 9995,
        left: "50%",
        top: "calc(100dvh - env(safe-area-inset-bottom, 0px) - 12px)",
        width: "min(94vw, 440px)",
        transform: "translate3d(-50%, -100%, 0)",
        transition: baseTransition,
      };
    }

    return {
      position: "fixed",
      zIndex: 9995,
      left: "50%",
      top: "50%",
      width: "min(92vw, 440px)",
      transform: "translate3d(-50%, -50%, 0)",
      transition: baseTransition,
    };
  }, [viewport, dialogHeight, rect, allowPageInteraction]);

  if (!active) return null;

  const handleGoBack = () => {
    if (stepIdx <= 0) return;
    const prevIdx = stepIdx - 1;
    const prevStep = BETA_TUTORIAL_STEPS[prevIdx];
    if (prevStep.id === "pick_lesson") {
      navigatingBackRef.current = true;
      persistStep(prevIdx);
      router.push("/materi");
      return;
    }
    persistStep(prevIdx);
    if (prevStep.routeHint && !isOnStepRoute(prevStep, pathname)) {
      router.push(prevStep.routeHint);
    }
  };

  const handlePrimaryAction = () => {
    if (waitingForPageClick) return;

    if (needsAuthOnStep1) {
      if (!pathname.startsWith("/auth")) {
        router.push(step.authRoute || BETA_TUTORIAL_CONFIG.authPath);
      }
      return;
    }

    if (!onTargetRoute && step.routeHint) {
      router.push(step.routeHint);
      return;
    }

    const nextIdx = stepIdx + 1;
    persistStep(nextIdx);

    // 1-click tour progression: advance step AND open next step's route automatically
    const nextStep = BETA_TUTORIAL_STEPS[nextIdx];
    if (nextStep?.routeHint && !isOnStepRoute(nextStep, pathname)) {
      router.push(nextStep.routeHint);
    }
  };

  const progressPct = Math.round(((stepIdx + 1) / BETA_TUTORIAL_STEPS.length) * 100);
  const canGoBack = stepIdx > 0 && !isDominionCardVisible && !isAuthSideDock;

  const displayTitle = isDominionCardVisible
    ? "Kenalan dengan Dominion-mu!"
    : step.id === "pretest_unsure" && isPretestStartVisible
      ? "Mulai pretest dulu ya"
      : step.title;

  const displayBody = isDominionCardVisible
    ? "Ini Dominion tempat kampusmu bernaung—wilayah belajar bareng sejawat satu region. Cek profil singkatnya, lalu klik Lanjut ke materi."
    : step.id === "pretest_unsure" && isPretestStartVisible
      ? "Klik tombol Mulai pretest yang disorot di halaman. Tenang saja, nanti kalau ada soal yang belum yakin kamu bisa pilih “Hehe, saya belum tahu”."
      : step.id === "defer_posttest" && isDeferButtonVisible
        ? "Belum sempat posttest sekarang? Klik Kerjakan nanti untuk menundanya—pengingatnya akan selalu siap di halaman Notifikasi."
        : step.body;

  const waitingHintText = isDominionCardVisible
    ? "Klik “Lanjut ke materi” di kartu Dominion"
    : isAuthSideDock
      ? "Silakan masuk atau buat akun dulu ya"
      : step.id === "pretest_unsure" && isPretestStartVisible
        ? "Klik “Mulai pretest” di halaman"
        : "Pilih salah satu materi di halaman";

  const ctaLabel = needsAuthOnStep1
    ? "Masuk sekarang"
    : !onTargetRoute && step.routeHint
      ? getRouteLabel(step.routeHint)
      : stepIdx === lastIdx
        ? "Selesai"
        : "Lanjut";

  return (
    <>
      <div
        className={`fixed inset-0 z-[9989] transition-colors duration-300 ${allowPageInteraction ? "pointer-events-none" : ""}`}
        style={{
          backgroundColor: rect
            ? "transparent"
            : allowPageInteraction
              ? "rgba(15, 23, 20, 0.24)"
              : "rgba(15, 23, 20, 0.72)",
        }}
        aria-hidden="true"
      />
      {spotlightStyle && (
        <div className="dr-tutorial-spotlight" style={spotlightStyle} aria-hidden="true" />
      )}

      <div style={dialogPositionStyle}>
        <div
          ref={dialogRef}
          role="dialog"
          aria-modal="true"
          aria-live="polite"
          aria-label="Panduan Seya"
          className="dr-tutorial-dialog pointer-events-auto w-full max-h-[42dvh] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border shadow-2xl"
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
              <span>
                {stepIdx + 1} / {BETA_TUTORIAL_STEPS.length}
              </span>
            </div>

            <h3 className="text-[15px] font-bold leading-snug sm:text-base">{displayTitle}</h3>
            <p className="mt-1.5 text-[13px] leading-relaxed opacity-90 sm:text-sm">{displayBody}</p>

            {needsAuthOnStep1 && !isDominionCardVisible && !isAuthSideDock && (
              <p className="mt-2 text-xs opacity-75">
                Masuk dulu ya, nanti Seya antar ke halaman masuk.
              </p>
            )}

            <div className="mt-4 flex items-center justify-between gap-2">
              {canGoBack ? (
                <button
                  type="button"
                  onClick={handleGoBack}
                  className="dr-pressable min-h-[40px] rounded-xl border px-3.5 py-2 text-xs font-semibold sm:text-sm"
                  style={{ borderColor: "var(--dr-border)", color: "var(--dr-ink)" }}
                >
                  Kembali
                </button>
              ) : (
                <span />
              )}

              {waitingForPageClick ? (
                <span
                  className="inline-flex min-h-[40px] items-center rounded-xl px-3 py-2 text-xs font-medium opacity-80"
                  style={{ backgroundColor: "var(--dr-surface-soft)", color: "var(--dr-forest)" }}
                >
                  {waitingHintText}
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handlePrimaryAction}
                  className="dr-pressable min-h-[40px] rounded-xl px-4 py-2 text-xs font-semibold text-white sm:text-sm"
                  style={{ backgroundColor: "var(--dr-forest)" }}
                >
                  {ctaLabel}
                </button>
              )}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
