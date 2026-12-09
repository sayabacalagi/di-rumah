"use client";

import { BrotyPortrait } from "@/components/broty/BrotyPortrait";

export interface FlowStep {
  title: string;
  detail?: string;
  accent?: boolean;
}

export function MermaidDiagram({
  steps,
  caption,
}: {
  steps: FlowStep[];
  caption?: string;
}) {
  return (
    <figure
      className="dr-card my-5 p-4 sm:p-5"
      style={{ backgroundColor: "var(--dr-surface)" }}
    >
      <div className="mb-3 flex items-center justify-between gap-2">
        <span className="dr-eyebrow">Diagram Alur Konsep</span>
        <BrotyPortrait
          emotion="explaining"
          size={36}
          className="border"
          style={{ borderColor: "var(--dr-border)" }}
        />
      </div>

      <div className="flex flex-col items-stretch gap-2 sm:flex-row sm:items-center sm:overflow-x-auto sm:py-1">
        {steps.map((step, idx) => (
          <div
            key={`${step.title}-${idx}`}
            className="flex flex-col items-center sm:shrink-0 sm:flex-row"
          >
            <div
              className="w-full rounded-xl border px-3.5 py-2.5 sm:w-44"
              style={{
                borderColor: step.accent ? "var(--dr-terracotta)" : "var(--dr-border)",
                backgroundColor: step.accent ? "rgba(199,123,91,0.10)" : "var(--dr-paper)",
              }}
            >
              <p className="text-[11px] font-bold" style={{ color: "var(--dr-forest)" }}>
                Langkah {idx + 1}
              </p>
              <p className="mt-0.5 text-xs font-semibold leading-snug">{step.title}</p>
              {step.detail && (
                <p className="mt-1 text-[11px] leading-snug" style={{ color: "var(--dr-muted)" }}>
                  {step.detail}
                </p>
              )}
            </div>

            {idx < steps.length - 1 && (
              <span
                aria-hidden="true"
                className="py-1 text-xs font-bold sm:px-2 sm:py-0"
                style={{ color: "var(--dr-forest)" }}
              >
                ↓ →
              </span>
            )}
          </div>
        ))}
      </div>

      {caption && (
        <figcaption
          className="mt-3 border-t pt-2.5 text-xs leading-relaxed"
          style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
        >
          {caption}
        </figcaption>
      )}
    </figure>
  );
}
