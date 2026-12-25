"use client";

import React, { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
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
  return pathname === step.routeHint || pathname.startsWith(`${step.routeHint}/`);
}

function findDominionCard(pathname: string): HTMLElement | null {
  if (!pathname.startsWith("/auth")) return null;
  const explicit = document.querySelector("[data-tutorial='dominion-card']") as HTMLElement | null;
  if (explicit) return explicit;
  const nodes = Array.from(
    document.querySelectorAll("main section, main article, main div, [role='dialog']")
  ) as HTMLElement[];
  const hit = nodes.find(
    (n) =>
      !n.closest(".dr-tutorial-dialog") &&
      n.textContent?.includes("SELAMAT DATANG DI DOMINION") &&
      n.offsetWidth > 260 &&
      n.offsetWidth < window.innerWidth * 0.92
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
}

function findPretestButton(): HTMLElement | null {
  const buttons = Array.from(document.querySelectorAll("main button, main a")) as HTMLElement[];
  return (
    buttons.find((b) => (b.textContent ?? "").toLowerCase().includes("mulai pretest")) ?? null
  );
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

  const eligibleForTutorial = !hasCompletedPosttest;
  const active =
    mounted && (forceActive || (eligibleForTutorial && !isCompleted && completedLessonsCount < 1));
  const step: BetaTutorialStep = BETA_TUTORIAL_STEPS[stepIdx] ?? BETA_TUTORIAL_STEPS[0];

  // Auto-advance Step 1 (pick_lesson) as soon as user enters a lesson runner route
  useEffect(() => {
    if (!active) return;
    if (step.id === "pick_lesson" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
      const id = window.requestAnimationFrame(() => {
        persistStep(stepIdx + 1);
      });
      return () => window.cancelAnimationFrame(id);
    }
  }, [active, step.id, pathname, stepIdx, persistStep]);

  // Track spotlight target rect smoothly across route/DOM/resize/scroll changes
  useEffect(() => {
    if (!active) return;

    let rafId = 0;
    let scrolledOnce = false;

    const updateRect = () => {
      if (rafId) return;
      rafId = window.requestAnimationFrame(() => {
        rafId = 0;
        const onAuthRoute = pathname.startsWith("/auth");
        const dominionEl = findDominionCard(pathname);
        setIsDominionCardVisible(Boolean(dominionEl));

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
          el = document.querySelector(step.targetSelector) as HTMLElement | null;
          if (!el && step.id === "pretest_unsure" && /^\/materi\/[^/]+\/[^/]+/.test(pathname)) {
            el = findPretestButton();
          }
        }

        if (!el) {
          setRect(null);
          return;
        }

        const r = el.getBoundingClientRect();
        if (r.width === 0 || r.height === 0) {
          setRect(null);
          return;
        }

        if (!scrolledOnce && (r.top < 72 || r.bottom > window.innerHeight - 40)) {
          scrolledOnce = true;
          el.scrollIntoView({ behavior: "smooth", block: "center" });
        }
        setRect(r);
      });
    };

    updateRect();
    const observer = new MutationObserver(updateRect);
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener("resize", updateRect, { passive: true });
    window.addEventListener("scroll", updateRect, { passive: true });

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      observer.disconnect();
      window.removeEventListener("resize", updateRect);
      window.removeEventListener("scroll", updateRect);
    };
  }, [active, pathname, step.id, step.targetSelector, isAuthenticated]);

  const spotlightStyle = useMemo<React.CSSProperties | undefined>(() => {
    if (!rect) return undefined;
    const pad = 4;
    return {
      position: "fixed",
      top: Math.max(4, rect.top - pad),
      left: Math.max(4, rect.left - pad),
      width: Math.min(rect.width + pad * 2, window.innerWidth - 8),
      height: rect.height + pad * 2,
      borderRadius: 12,
      boxShadow: "0 0 0 9999px rgba(15, 23, 20, 0.68)",
      border: "2px solid var(--dr-forest)",
      pointerEvents: "none",
      zIndex: 9990,
      transition: "top 320ms cubic-bezier(0.22,1,0.36,1), left 320ms cubic-bezier(0.22,1,0.36,1), width 320ms cubic-bezier(0.22,1,0.36,1), height 320ms cubic-bezier(0.22,1,0.36,1)",
    };
  }, [rect]);

  if (!active) return null;

  const needsAuthOnStep1 = step.id === "pick_lesson" && !isAuthenticated;
  const isAuthSideDock =
    pathname.startsWith("/auth") && (needsAuthOnStep1 || isDominionCardVisible);
  const onTargetRoute = isOnStepRoute(step, pathname);
  const allowPageInteraction = Boolean(rect) || isAuthSideDock || onTargetRoute;

  const handlePrimaryAction = () => {
    if (isDominionCardVisible) return;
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

    if (!step.requireUserAction) {
      persistStep(stepIdx + 1);
    }
  };

  const dialogPositionStyle: React.CSSProperties = (() => {
    const baseTransition =
      "left 400ms cubic-bezier(0.22, 1, 0.36, 1), top 400ms cubic-bezier(0.22, 1, 0.36, 1), transform 400ms cubic-bezier(0.22, 1, 0.36, 1), width 340ms cubic-bezier(0.22, 1, 0.36, 1)";
    const vw = typeof window !== "undefined" ? window.innerWidth : 1280;
    const vh = typeof window !== "undefined" ? window.innerHeight : 800;

    // Desktop (>= 1024px)
    if (vw >= 1024) {
      const cardW = Math.min(350, Math.max(290, vw - 48));
      const gap = 18;

      if (rect) {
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

        // Target terlalu lebar (seperti katalog /materi): taruh rapi di bawah-tengah
        return {
          position: "fixed",
          zIndex: 9995,
          left: "50%",
          top: "calc(100dvh - 18px)",
          width: "min(92vw, 460px)",
          transform: "translate3d(-50%, -100%, 0)",
          transition: baseTransition,
        };
      }

      // Tidak ada rect tapi sudah di halaman target (atau /auth): minggir ke kanan-bawah agar tidak menutupi tombol
      if (allowPageInteraction) {
        return {
          position: "fixed",
          zIndex: 9995,
          left: `${Math.round(vw - cardW - 24)}px`,
          top: "calc(100dvh - 24px)",
          width: `${cardW}px`,
          transform: "translate3d(0, -100%, 0)",
          transition: baseTransition,
        };
      }

      // Belum di halaman target (mis. di / sebelum login): tepat di tengah
      return {
        position: "fixed",
        zIndex: 9995,
        left: "50%",
        top: "50%",
        width: "min(92vw, 480px)",
        transform: "translate3d(-50%, -50%, 0)",
        transition: baseTransition,
      };
    }

    // Mobile (< 1024px)
    if (allowPageInteraction) {
      return {
        position: "fixed",
        zIndex: 9995,
        left: "50%",
        top: "calc(100dvh - 12px)",
        width: "min(94vw, 460px)",
        transform: "translate3d(-50%, -100%, 0)",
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
  })();

  const ctaLabel = isDominionCardVisible
    ? "Klik Lanjut ke materi di kartu"
    : isAuthSideDock
      ? "Menunggu kamu masuk..."
      : needsAuthOnStep1
        ? "Masuk sekarang"
        : !onTargetRoute && step.routeHint
          ? getRouteLabel(step.routeHint)
          : step.requireUserAction
            ? "Pilih materi di halaman"
            : stepIdx === lastIdx
              ? "Selesai"
              : "Lanjut";

  const ctaDisabled =
    isDominionCardVisible ||
    isAuthSideDock ||
    (onTargetRoute && step.requireUserAction && !needsAuthOnStep1);

  return (
    <>
      <div
        className={`fixed inset-0 z-[9989] transition-colors duration-300 ${allowPageInteraction ? "pointer-events-none" : ""}`}
        style={{
          backgroundColor: rect
            ? "transparent"
            : allowPageInteraction
              ? "rgba(15, 23, 20, 0.25)"
              : "rgba(15, 23, 20, 0.72)",
        }}
        aria-hidden="true"
      />
      {spotlightStyle && (
        <div className="dr-tutorial-spotlight" style={spotlightStyle} aria-hidden="true" />
      )}

      <div style={dialogPositionStyle}>
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Panduan Seya"
          className="dr-tutorial-dialog pointer-events-auto w-full max-h-[42dvh] sm:max-h-[calc(100dvh-2rem)] overflow-y-auto rounded-2xl border p-4 sm:p-5 shadow-2xl"
          style={{
            backgroundColor: "var(--dr-surface)",
            borderColor: "var(--dr-forest)",
            color: "var(--dr-ink)",
          }}
        >
          <div
            className="mb-1.5 flex items-center justify-between text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--dr-forest)" }}
          >
            <span>
              Langkah {stepIdx + 1} dari {BETA_TUTORIAL_STEPS.length}
            </span>
          </div>

          <h3 className="text-base font-bold">
            {isDominionCardVisible ? "Kenalan dengan Dominion-mu!" : step.title}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed">
            {isDominionCardVisible
              ? "Ini Dominion tempat kampusmu bernaung—wilayah belajar bareng sejawat satu region. Cek profil singkatnya, lalu klik Lanjut ke materi untuk mulai."
              : step.body}
          </p>

          {needsAuthOnStep1 && !isDominionCardVisible && (
            <p className="mt-2 text-xs opacity-75">
              {isAuthSideDock
                ? "Silakan masuk atau buat akun dulu ya—begitu selesai, Seya langsung lanjutkan panduannya."
                : "Masuk dulu ya, nanti Seya antar ke halaman masuk."}
            </p>
          )}

          <div className="mt-4 flex items-center justify-end gap-2">
            <button
              type="button"
              disabled={ctaDisabled}
              onClick={handlePrimaryAction}
              className="dr-pressable rounded-xl px-4 py-2 text-sm font-semibold text-white disabled:opacity-65"
              style={{ backgroundColor: "var(--dr-forest)" }}
            >
              {ctaLabel}
            </button>
          </div>
        </div>
      </div>
    </>
  );
}
