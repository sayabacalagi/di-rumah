"use client";

import { useEffect, useRef } from "react";
import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

export interface ChartDatum {
  label: string;
  primary: number;
  secondary?: number;
}

export function VisualChartCard({
  title,
  subtitle,
  primaryLabel = "Nilai A",
  secondaryLabel,
  data,
  maxValue = 100,
  unit = "%",
}: {
  title: string;
  subtitle?: string;
  primaryLabel?: string;
  secondaryLabel?: string;
  data: ChartDatum[];
  maxValue?: number;
  unit?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const width = canvas.width;
    const height = canvas.height;
    ctx.clearRect(0, 0, width, height);

    const padLeft = 44;
    const padRight = 18;
    const padTop = 20;
    const padBottom = 38;
    const plotW = Math.max(120, width - padLeft - padRight);
    const plotH = Math.max(80, height - padTop - padBottom);

    ctx.font = "11px sans-serif";
    [0, 0.5, 1].forEach((ratio) => {
      const y = padTop + plotH - ratio * plotH;
      ctx.strokeStyle = "#E5E9E2";
      ctx.beginPath();
      ctx.moveTo(padLeft, y);
      ctx.lineTo(width - padRight, y);
      ctx.stroke();

      ctx.fillStyle = "#5A625D";
      const val = Math.round(maxValue * ratio);
      ctx.fillText(`${val}${unit}`, 4, y + 4);
    });

    if (data.length === 0) return;

    const slotW = plotW / data.length;
    const hasSecondary = Boolean(secondaryLabel);

    data.forEach((item, idx) => {
      const xBase = padLeft + idx * slotW + slotW * 0.18;
      const availW = slotW * 0.64;
      const barW = hasSecondary ? Math.max(8, availW / 2 - 2) : Math.max(12, Math.min(36, availW));

      const pRatio = Math.max(0, Math.min(1, item.primary / maxValue));
      const pH = pRatio * plotH;
      const pY = padTop + plotH - pH;

      ctx.fillStyle = "#254C43";
      ctx.fillRect(xBase, pY, barW, pH);

      if (hasSecondary && typeof item.secondary === "number") {
        const sRatio = Math.max(0, Math.min(1, item.secondary / maxValue));
        const sH = sRatio * plotH;
        const sY = padTop + plotH - sH;
        ctx.fillStyle = "#A7B5A0";
        ctx.fillRect(xBase + barW + 4, sY, barW, sH);
      }

      ctx.fillStyle = "#292E2B";
      const shortLabel = item.label.length > 10 ? `${item.label.slice(0, 9)}…` : item.label;
      ctx.fillText(shortLabel, xBase, height - 12);
    });
  }, [data, maxValue, secondaryLabel, unit]);

  return (
    <section
      className="dr-card my-5 space-y-3 p-4 sm:p-5"
      style={{ backgroundColor: "var(--dr-surface)" }}
    >
      <div className="flex items-start justify-between gap-3">
        <div>
          <span className="dr-eyebrow">Grafik Perbandingan</span>
          <h3 className="font-editorial mt-0.5 text-xl">{title}</h3>
          {subtitle && (
            <p className="text-xs" style={{ color: "var(--dr-muted)" }}>
              {subtitle}
            </p>
          )}
        </div>
        <BrotyPortrait
          emotion="explaining"
          size={44}
          className="border"
          style={{ borderColor: "var(--dr-border)" }}
        />
      </div>

      <div className="flex flex-wrap items-center gap-4 text-xs" style={{ color: "var(--dr-muted)" }}>
        <span className="inline-flex items-center gap-1.5">
          <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: "#254C43" }} />
          {primaryLabel}
        </span>
        {secondaryLabel && (
          <span className="inline-flex items-center gap-1.5">
            <span className="inline-block h-3 w-3 rounded-sm" style={{ backgroundColor: "#A7B5A0" }} />
            {secondaryLabel}
          </span>
        )}
      </div>

      <div className="overflow-x-auto">
        <canvas
          ref={canvasRef}
          width={640}
          height={220}
          className="h-auto w-full max-w-full rounded-xl"
          style={{ backgroundColor: "var(--dr-paper)" }}
        />
      </div>
    </section>
  );
}
