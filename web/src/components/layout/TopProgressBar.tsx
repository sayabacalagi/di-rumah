"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";

export function TopProgressBar() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const barRef = useRef<HTMLDivElement | null>(null);
  const activeRef = useRef(false);
  const progressRef = useRef(0);
  const timerRef = useRef<number | null>(null);
  const hideRef = useRef<number | null>(null);
  const resetRef = useRef<number | null>(null);

  useEffect(() => {
    if (timerRef.current) {
      window.clearInterval(timerRef.current);
      timerRef.current = null;
    }
    if (hideRef.current) {
      window.clearTimeout(hideRef.current);
      hideRef.current = null;
    }
    if (resetRef.current) {
      window.clearTimeout(resetRef.current);
      resetRef.current = null;
    }

    if (activeRef.current && barRef.current) {
      activeRef.current = false;
      progressRef.current = 100;
      barRef.current.style.width = "100%";

      hideRef.current = window.setTimeout(() => {
        if (barRef.current) barRef.current.style.opacity = "0";
        resetRef.current = window.setTimeout(() => {
          progressRef.current = 0;
          if (barRef.current) barRef.current.style.width = "0%";
        }, 200);
      }, 220);
    }
  }, [pathname, searchParams]);

  useEffect(() => {
    const onClick = (e: MouseEvent) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
        return;
      }
      const target = e.target as HTMLElement | null;
      const anchor = target?.closest("a");
      if (!anchor || anchor.target === "_blank" || anchor.hasAttribute("download")) return;

      const href = anchor.getAttribute("href");
      if (!href || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) return;

      try {
        const nextUrl = new URL(anchor.href, window.location.href);
        if (nextUrl.origin !== window.location.origin) return;
        if (nextUrl.pathname === window.location.pathname && nextUrl.search === window.location.search) {
          return;
        }
      } catch {
        return;
      }

      if (timerRef.current) window.clearInterval(timerRef.current);
      if (hideRef.current) window.clearTimeout(hideRef.current);
      if (resetRef.current) window.clearTimeout(resetRef.current);

      activeRef.current = true;
      progressRef.current = 22;
      if (barRef.current) {
        barRef.current.style.opacity = "1";
        barRef.current.style.width = "22%";
      }

      timerRef.current = window.setInterval(() => {
        if (progressRef.current < 86) {
          progressRef.current += Math.max(2, (90 - progressRef.current) * 0.12);
          if (barRef.current) {
            barRef.current.style.width = `${progressRef.current}%`;
          }
        }
      }, 180);
    };

    document.addEventListener("click", onClick, true);
    return () => {
      document.removeEventListener("click", onClick, true);
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (hideRef.current) window.clearTimeout(hideRef.current);
      if (resetRef.current) window.clearTimeout(resetRef.current);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-0 z-[80] h-[2px] bg-transparent"
    >
      <div
        ref={barRef}
        className="h-full transition-[width,opacity] duration-200 ease-out"
        style={{
          width: "0%",
          opacity: 0,
          backgroundColor: "var(--dr-forest)",
          boxShadow: "0 0 8px rgba(37, 76, 67, 0.35)",
        }}
      />
    </div>
  );
}
