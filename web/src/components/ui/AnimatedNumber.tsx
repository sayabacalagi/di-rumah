"use client";

import { useEffect, useState } from "react";

interface AnimatedNumberProps {
  value: number;
  durationMs?: number;
  suffix?: string;
}

export function AnimatedNumber({
  value,
  durationMs = 420,
  suffix = "",
}: AnimatedNumberProps) {
  const target = Number.isFinite(value) ? Math.round(value) : 0;
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    const reduced =
      typeof window !== "undefined" &&
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

    let rafId = 0;
    const start = performance.now();

    const step = (now: number) => {
      if (reduced || durationMs <= 0) {
        setDisplay(target);
        return;
      }
      const progress = Math.min(1, (now - start) / durationMs);
      // Ease-out cubic ala kurva deceleration iOS
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(target * eased));
      if (progress < 1) {
        rafId = window.requestAnimationFrame(step);
      }
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [target, durationMs]);

  return (
    <span className="dr-tabular">
      {display}
      {suffix}
    </span>
  );
}
