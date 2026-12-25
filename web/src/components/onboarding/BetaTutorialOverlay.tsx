"use client";

import React, { useEffect, useMemo, useState, useSyncExternalStore } from "react";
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

const emptySubscribe = () => () => {};

function escapeRegExp(v: string): string {
  return v.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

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

function renderHighlightedBody(body: string, terms: string[]) {
  const cleanTerms = terms.filter(Boolean);
  if (cleanTerms.length === 0) return body;

  const pattern = new RegExp(`(${cleanTerms.map(escapeRegExp).join("|")})`, "gi");
  const parts = body.split(pattern);

  return parts.map((part, idx) => {
    const isSeya = part.toLowerCase() === "seya";
    const isTerm = cleanTerms.some((t) => t.toLowerCase() === part.toLowerCase());
    if (!isTerm) return <React.Fragment key={idx}>{part}</React.Fragment>;

    return (
      <mark
        key={idx}
        className="rounded px-1.5 py-0.5 font-semibold"
        style={{
          backgroundColor: isSeya ? "rgba(37, 76, 67, 0.18)" : "rgba(180, 120, 20, 0.18)",
          color: isSeya ? "var(--dr-forest)" : "var(--dr-ink)",
          outline: isSeya ? "1px solid rgba(37, 76, 67, 0.35)" : undefined,
        }}
      >
        {part}
      </mark>
    );
  });
}

export function BetaTutorialOverlay({
  isAuthenticated,
  completedLessonsCount,
  hasCompletedPosttest,
  forceActive = false,
}: BetaTutorialOverlayProps) {
  const router = useRouter();
  const pathname = usePathname();

  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const initialState = useMemo(() => readStoredTutorialState(), []);
  const [stepIdx, setStepIdx] = useState<number>(initialState.stepIdx);
  const [completed, setCompleted] = useState<boolean>(initialState.completed);
  const [rect, setRect] = useState<DOMRect | null>(null);
  const [isDominionCardVisible, setIsDominionCardVisible] = useState(false);

  const lastIdx = BETA_TUTORIAL_STEPS.length - 1;
  const isCompleted = completed || (completedLessonsCount >= 1 && stepIdx === lastIdx);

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

  const eligibleForTutorial = !hasCompletedPosttest;
  const active = mounted && (forceActive || (eligibleForTutorial && !isCompleted && completedLessonsCount < 1));
  const step: BetaTutorialStep = BETA_TUTORIAL_STEPS[stepIdx] ?? BETA_TUTORIAL_STEPS[0];

  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let scrolledOnce = false;
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    void Boolean(conn?.saveData);
    const updateRect = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const onAuthRoute = pathname.startsWith("/auth");
        const findDominionCard = (): HTMLElement | null => {
          if (!onAuthRoute) return null;
          const explicit = document.querySelector("[data-tutorial='dominion-card']") as HTMLElement | null;
          if (explicit) return explicit;
          const nodes = Array.from(document.querySelectorAll("main section, main article, main div, [role='dialog']")) as HTMLElement[];
          const hit = nodes.find(
            (n) =>
              !n.closest(".dr-tutorial-dialog") &&
              n.textContent?.includes("SELAMAT DATANG DI DOMINION") &&
              n.offsetWidth > 260 &&
              n.offsetWidth < window.innerWidth * 0.92
          );
          if (!hit) return null;
          return (hit.closest("[class*='rounded-2xl'], [class*='rounded-3xl'], section, article") as HTMLElement | null) ?? hit;
        };

        const dominionEl = findDominionCard();
        setIsDominionCardVisible(Boolean(dominionEl));

        const isAuthTarget = step.id === "pick_lesson" && !isAuthenticated && onAuthRoute;
        const authForm = isAuthTarget && !dominionEl ? (document.querySelector("main form") as HTMLElement | null) : null;
        const el = dominionEl
          ? dominionEl
          : isAuthTarget
            ? ((authForm?.closest("section, article, [class*='rounded-2xl'], [class*='rounded-3xl'], [class*='max-w-']") as HTMLElement | null) ?? authForm)
            : ((step.id === "pick_lesson" && pathname === "/materi" ? null : (document.querySelector(step.targetSelector) as HTMLElement | null)) ??
              (step.id === "pick_lesson" && pathname === "/materi"
                ? (() => {
                    const firstCard = Array.from(document.querySelectorAll('main a[href^="/materi/"]')).find(
                      (a) => !a.textContent?.toLowerCase().includes("kembali")
                    ) as HTMLElement | null;
                    if (!firstCard) return null;
                    const tabsEl = document.querySelector("main [role='tablist'], main button") as HTMLElement | null;
                    let cur: HTMLElement | null = firstCard.parentElement;
                    while (cur && cur.tagName !== "MAIN" && cur !== document.body) {
                      if (tabsEl && cur.contains(tabsEl) && !cur.textContent?.includes("NEVERENDING")) {
                        return cur;
                      }
                      cur = cur.parentElement;
                    }
                    return (firstCard.closest("section") as HTMLElement | null) ?? firstCard.parentElement ?? firstCard;
                  })()
                : null));
        if (!el) {
          setRect(null);
          return;
        }
        if (!scrolledOnce) {
          scrolledOnce = true;
          el.scrollIntoView({ behavior: "auto", block: "center" });
        }
        setRect(el.getBoundingClientRect());
      });
    };

    const timer = window.setTimeout(updateRect, 180);
    const observer = new MutationObserver(updateRect);
    const observeRoot = document.querySelector("main") ?? document.body;
    observer.observe(observeRoot, { childList: true, subtree: true });
    const stopObs = window.setTimeout(() => observer.disconnect(), 1600);

    window.addEventListener("resize", updateRect);
    window.addEventListener("scroll", updateRect, { capture: true, passive: true });
    return () => {
      window.clearTimeout(timer);
      window.clearTimeout(stopObs);
      observer.disconnect();
      window.removeEventListener("resize", updateRect);
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", updateRect, { capture: true } as AddEventListenerOptions);
    };
  }, [active, step, pathname]);

  const persistStep = (nextIdx: number) => {
    const clamped = Math.min(Math.max(nextIdx, 0), lastIdx);
    setStepIdx(clamped);
    const done = clamped === lastIdx && completedLessonsCount >= 1;
    if (done) setCompleted(true);
    try {
      window.localStorage.setItem(
        BETA_TUTORIAL_CONFIG.storageKey,
        JSON.stringify({ stepIdx: clamped, completed: done || isCompleted })
      );
    } catch {
      // ignore
    }
  };

  const handlePrimaryAction = () => {
    if (step.id === "pick_lesson" && !isAuthenticated) {
      router.push(step.authRoute || BETA_TUTORIAL_CONFIG.authPath);
      return;
    }

    if (step.routeHint && pathname !== step.routeHint) {
      router.push(step.routeHint);
    }

    if (!step.requireUserAction) {
      persistStep(stepIdx + 1);
    }
  };

  const spotlightStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!rect) return undefined;
    const pad = 4;
    return {
      position: "fixed",
      top: Math.max(8, rect.top - pad),
      left: Math.max(8, rect.left - pad),
      width: rect.width + pad * 2,
      height: rect.height + pad * 2,
      borderRadius: 12,
      boxShadow: "0 0 0 9999px rgba(15, 23, 20, 0.72)",
      border: "2px solid var(--dr-forest)",
      pointerEvents: "none",
      zIndex: 9990,
    };
  }, [rect]);

  if (!active) return null;

  const needsAuthOnStep1 = step.id === "pick_lesson" && !isAuthenticated;
  const isAuthSideDock = (needsAuthOnStep1 && pathname.startsWith("/auth")) || (isDominionCardVisible && pathname.startsWith("/auth"));

  const dialogPositionStyle: React.CSSProperties = (() => {
    const baseTransition =
      "left 420ms cubic-bezier(0.22, 1, 0.36, 1), top 420ms cubic-bezier(0.22, 1, 0.36, 1), transform 420ms cubic-bezier(0.22, 1, 0.36, 1), width 360ms cubic-bezier(0.22, 1, 0.36, 1)";
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    if (isAuthSideDock) {
      if (vw >= 1024) {
        const cardW = Math.min(340, Math.max(280, vw - 48));
        const leftPx = rect
          ? Math.min(rect.right + 24, vw - cardW - 20)
          : Math.min(Math.round(vw / 2) + 250, vw - cardW - 20);
        const topPx = rect
          ? Math.max(120, Math.min(rect.top + rect.height / 2, vh - 160))
          : Math.round(vh / 2);
        return {
          position: "fixed",
          zIndex: 9995,
          left: `${leftPx}px`,
          top: `${topPx}px`,
          width: `${cardW}px`,
          transform: "translate3d(0, -50%, 0)",
          transition: baseTransition,
        };
      }
      return {
        position: "fixed",
        zIndex: 9995,
        left: "50%",
        top: "calc(100dvh - 16px)",
        width: "min(92vw, 460px)",
        transform: "translate3d(-50%, -100%, 0)",
        transition: baseTransition,
      };
    }

    if (rect) {
      if (vw >= 1024) {
        const cardW = Math.min(360, Math.max(300, vw - 48));
        const gap = 18;
        const spaceRight = vw - rect.right;
        const spaceLeft = rect.left;
        const clampedTop = Math.max(130, Math.min(rect.top + rect.height / 2, vh - 150));

        if (spaceRight >= cardW + gap + 16) {
          return {
            position: "fixed",
            zIndex: 9995,
            left: `${Math.round(rect.right + gap)}px`,
            top: `${Math.round(clampedTop)}px`,
            width: `${cardW}px`,
            transform: "translate3d(0, -50%, 0)",
            transition: baseTransition,
          };
        }

        if (spaceLeft >= cardW + gap + 16) {
          return {
            position: "fixed",
            zIndex: 9995,
            left: `${Math.round(rect.left - cardW - gap)}px`,
            top: `${Math.round(clampedTop)}px`,
            width: `${cardW}px`,
            transform: "translate3d(0, -50%, 0)",
            transition: baseTransition,
          };
        }
      }

      return {
        position: "fixed",
        zIndex: 9995,
        left: "50%",
        top: "calc(100dvh - 16px)",
        width: "min(92vw, 480px)",
        transform: "translate3d(-50%, -100%, 0)",
        transition: baseTransition,
      };
    }

    return {
      position: "fixed",
      zIndex: 9995,
      left: "50%",
      top: "50%",
      width: "min(92vw, 500px)",
      transform: "translate3d(-50%, -50%, 0)",
      transition: baseTransition,
    };
  })();

  return (
    <>
      <div
        className={`fixed inset-0 z-[9989] transition-colors duration-300 ${rect || isAuthSideDock || (step.requireUserAction && (!step.routeHint || pathname.startsWith(step.routeHint))) ? "pointer-events-none" : ""}`}
        style={{ backgroundColor: rect ? "transparent" : isAuthSideDock ? "rgba(15, 23, 20, 0.35)" : "rgba(15, 23, 20, 0.72)" }}
        aria-hidden="true"
      />
      {spotlightStyle && (
        <div className="dr-tutorial-spotlight" style={spotlightStyle} aria-hidden="true" />
      )}

      <style dangerouslySetInnerHTML={{ __html: `
.dr-tutorial-dialog kbd,
.dr-tutorial-dialog code,
.dr-tutorial-dialog mark {
  all: unset !important;
  font: inherit !important;
  color: inherit !important;
  background: transparent !important;
  border: 0 !important;
  padding: 0 !important;
  margin: 0 !important;
  box-shadow: none !important;
}
` }} />
      <div style={dialogPositionStyle}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Panduan Seya"
        className="dr-tutorial-dialog pointer-events-auto w-full max-w-[500px] max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border p-4 sm:p-5 shadow-2xl"
        style={{
          backgroundColor: "var(--dr-surface)",
          borderColor: "var(--dr-forest)",
          color: "var(--dr-ink)",
        }}
      >
        <div
          className="mb-2 flex items-center justify-between text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--dr-forest)" }}
        >
          <span>
            Langkah {stepIdx + 1} dari {BETA_TUTORIAL_STEPS.length}
          </span>
        </div>

        <h3 className="text-base font-bold">{isDominionCardVisible ? "Kenalan dengan Dominion-mu!" : step.title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed">
          {isDominionCardVisible ? "Ini Dominion tempat kampusmu bernaung—wilayah belajar bareng sejawat satu region. Cek profil singkatnya, lalu klik Lanjut ke materi untuk mulai." : renderHighlightedBody(step.body, step.highlightTerms)}
        </p>

        {needsAuthOnStep1 && !isDominionCardVisible && (
          <p className="mt-2 text-xs opacity-75">
            {isAuthSideDock ? "Silakan masuk atau buat akun dulu ya—begitu selesai, Seya langsung lanjutkan panduannya." : "Masuk dulu ya, nanti Seya antar ke halaman masuk."}
          </p>
        )}

        <div className="mt-4 flex items-center justify-end gap-2">
          <button
            type="button"
            disabled={isAuthSideDock}
            onClick={handlePrimaryAction}
            className="dr-pressable rounded-xl px-4 py-2 text-sm font-semibold text-white"
            style={{ backgroundColor: "var(--dr-forest)" }}
          >
            {isDominionCardVisible
              ? "Klik Lanjut ke materi di kartu"
              : isAuthSideDock
                ? "Menunggu kamu masuk..."
              : needsAuthOnStep1
                ? "Masuk sekarang"
              : step.routeHint && pathname !== step.routeHint
                ? (step.routeHint === "/materi" ? "Buka katalog materi" : step.routeHint === "/feed" ? "Buka Feed" : step.routeHint === "/rapor" ? "Buka Rapor" : "Lanjut ke halaman")
                : step.requireUserAction
                  ? "Menunggu aksimu di halaman"
                  : "Lanjut"}
          </button>
        </div>
      </div>
      </div>
    </>
  );
}
