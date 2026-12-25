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

const emptySubscribe = () => () => {};

// Hidup hanya selama satu sesi SPA; otomatis reset ke false saat user reload atau tutup/buka web.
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

function getRouteLabel(routeHint: string): string {
  switch (routeHint) {
    case "/materi":
      return "Buka katalog materi";
    case "/notifications":
      return "Buka Notifikasi";
    case "/feed":
      return "Buka Feed";
    case "/communities":
      return "Buka Komunitas & Dominion";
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
  const navigatingBackRef = useRef(false);

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [stepIdx, setStepIdx] = useState<number>(() => (hasInitializedPageLoad ? inMemoryStepIdx : 0));
  const [completed, setCompleted] = useState<boolean>(() => readCompletedFromStorage());
  const [rect, setRect] = useState<SpotlightRect | null>(null);
  const [isDominionCardVisible, setIsDominionCardVisible] = useState(false);
  const [isPretestStartVisible, setIsPretestStartVisible] = useState(false);
  const [isDeferButtonVisible, setIsDeferButtonVisible] = useState(false);
  const [viewport, setViewport] = useState<ViewportMetrics>({
    w: 1280,
    h: 800,
    offsetTop: 0,
    keyboardOpen: false,
  });
  const [dialogSize, setDialogSize] = useState<{ w: number; h: number }>({ w: 352, h: 210 });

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

  // Jika user reload atau baru membuka web lagi saat tutorial belum selesai:
  // mulai bersih dari Langkah 1 (index 0) dan kembali ke halaman "/"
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

  // Clear back-navigation guard once user leaves lesson runner route
  useEffect(() => {
    if (!/^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      navigatingBackRef.current = false;
    }
  }, [pathname]);

  // Track viewport size + virtual keyboard state accurately (Desktop & Mobile Safari)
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
        const keyboardOpen = w < 1024 && window.innerHeight - h > 140;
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

  // Measure actual rendered dialog box for exact collision-free placement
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
  }, [active, stepIdx, isDominionCardVisible, isPretestStartVisible, viewport.w]);

  // Auto-advance Step 1 -> Step 2 when entering a lesson runner route (unless navigating back)
  useEffect(() => {
    if (!active || navigatingBackRef.current) return;
    if (step.id === "pick_lesson" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      const id = window.requestAnimationFrame(() => {
        updateStep(stepIdx + 1);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [active, step.id, pathname, stepIdx, updateStep]);

  // Auto-advance Step 3 -> Step 4 when posttest defer screen ("Kerjakan nanti") appears
  useEffect(() => {
    if (!active) return;
    if (step.id === "seya_companion" && isDeferButtonVisible) {
      const id = window.requestAnimationFrame(() => {
        updateStep(stepIdx + 1);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [active, step.id, isDeferButtonVisible, stepIdx, updateStep]);

  // Track spotlight target smoothly with zero drift across DOM/resize/scroll changes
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

        if (el !== observedTarget) {
          targetResizeObserver.disconnect();
          observedTarget = el;
          if (el) targetResizeObserver.observe(el);
        }

        if (!isVisibleElement(el)) {
          setRect(null);
          return;
        }

        const raw = el.getBoundingClientRect();
        const headerOffset = vw < 768 ? 68 : 78;
        if (!scrolledOnce && (raw.top < headerOffset || raw.bottom > vh - 32)) {
          scrolledOnce = true;
          const isTall = raw.height > vh * 0.65;
          el.scrollIntoView({ behavior: "smooth", block: isTall ? "start" : "center" });
          settleTimer1 = window.setTimeout(updateRect, 200);
          settleTimer2 = window.setTimeout(updateRect, 460);
        }

        setRect(measureSpotlight(el, vw, vh));
      });
    };

    // Reset stale rect immediately on route/step transition
    const clearId = window.requestAnimationFrame(() => {
      setRect(null);
      updateRect();
    });

    const mutationObserver = new MutationObserver(updateRect);
    mutationObserver.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", updateRect, { passive: true });
    window.addEventListener("scroll", updateRect, { passive: true, capture: true });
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
      window.visualViewport?.removeEventListener("resize", updateRect);
    };
  }, [active, pathname, step, isAuthenticated]);

  const needsAuthOnStep1 = step.id === "pick_lesson" && !isAuthenticated;
  const isAuthSideDock =
    pathname.startsWith("/auth") && (needsAuthOnStep1 || isDominionCardVisible);
  const onTargetRoute = isOnStepRoute(step, pathname);
  const allowPageInteraction = Boolean(rect) || isAuthSideDock || onTargetRoute;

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

  // GPU-composited single-origin positioning: always top: 0, left: 0, translate3d(x, y, 0)
  const dialogPositionStyle = useMemo<React.CSSProperties>(() => {
    const { w: vw, h: vh, offsetTop, keyboardOpen } = viewport;
    const isDesktop = vw >= 1024;
    const margin = isDesktop ? 20 : 12;
    const headerSafeTop = (isDesktop ? 82 : 66) + offsetTop;
    const bottomSafeEdge = offsetTop + vh - margin;

    const targetW = isDesktop
      ? rect && vw - rect.right < 370 && rect.left < 370
        ? Math.min(440, vw - margin * 2)
        : !allowPageInteraction
          ? Math.min(460, vw - margin * 2)
          : Math.min(352, vw - margin * 2)
      : Math.min(440, vw - margin * 2);

    const cardH = Math.min(Math.max(dialogSize.h, 150), Math.round(vh * 0.48));
    let x = Math.round((vw - targetW) / 2);
    let y = Math.round(offsetTop + (vh - cardH) / 2);

    if (isDesktop) {
      const gap = 20;
      if (rect) {
        const spaceRight = vw - rect.right;
        const spaceLeft = rect.left;
        const spaceBelow = vh - rect.bottom;
        const spaceAbove = rect.top - headerSafeTop;

        if (spaceRight >= targetW + gap + margin) {
          // 1. Samping kanan spotlight
          x = Math.round(rect.right + gap);
          y = Math.round(rect.top + rect.height / 2 - cardH / 2);
        } else if (spaceLeft >= targetW + gap + margin) {
          // 2. Samping kiri spotlight
          x = Math.round(rect.left - targetW - gap);
          y = Math.round(rect.top + rect.height / 2 - cardH / 2);
        } else if (spaceBelow >= cardH + gap + margin) {
          // 3. Tepat di bawah spotlight
          x = Math.round(rect.left + rect.width / 2 - targetW / 2);
          y = Math.round(rect.bottom + gap);
        } else if (spaceAbove >= cardH + gap + margin) {
          // 4. Tepat di atas spotlight
          x = Math.round(rect.left + rect.width / 2 - targetW / 2);
          y = Math.round(rect.top - cardH - gap);
        } else {
          // 5. Pojok kanan-bawah
          x = Math.round(vw - targetW - margin);
          y = Math.round(bottomSafeEdge - cardH);
        }
      } else if (allowPageInteraction) {
        x = Math.round(vw - targetW - margin);
        y = Math.round(bottomSafeEdge - cardH);
      }
    } else if (allowPageInteraction) {
      // Mobile & Tablet: hindari keyboard & hindari menimpa target spotlight
      if (keyboardOpen) {
        x = Math.round((vw - targetW) / 2);
        y = Math.round(headerSafeTop);
      } else {
        const targetInLowerHalf = rect
          ? rect.top + rect.height / 2 > vh * 0.52 && rect.top > cardH + headerSafeTop + 12
          : false;
        x = Math.round((vw - targetW) / 2);
        y = targetInLowerHalf ? Math.round(headerSafeTop) : Math.round(bottomSafeEdge - cardH);
      }
    }

    // Clamp ketat agar kartu tidak pernah keluar layar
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
        "transform 340ms cubic-bezier(0.22, 1, 0.36, 1), width 280ms cubic-bezier(0.22, 1, 0.36, 1)",
      willChange: "transform",
    };
  }, [viewport, dialogSize.h, rect, allowPageInteraction]);

  if (!active) return null;

  const handleGoBack = () => {
    if (stepIdx <= 0) return;
    const prevIdx = stepIdx - 1;
    const prevStep = BETA_TUTORIAL_STEPS[prevIdx];
    if (prevStep.id === "pick_lesson") {
      navigatingBackRef.current = true;
      updateStep(prevIdx);
      router.push("/materi");
      return;
    }
    updateStep(prevIdx);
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
    updateStep(nextIdx);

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
          className="dr-tutorial-dialog pointer-events-auto w-full max-h-[44dvh] sm:max-h-[calc(100dvh-6rem)] overflow-y-auto rounded-2xl border shadow-2xl"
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
                  className="inline-flex min-h-[40px] items-center rounded-xl px-3 py-2 text-xs font-medium opacity-85"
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
