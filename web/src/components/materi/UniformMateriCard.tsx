"use client";

import Link from "next/link";
import { BookOpen, type LucideIcon } from "lucide-react";

interface UniformMateriCardProps {
  href: string;
  title: string;
  icon?: LucideIcon;
  meta?: string;
  actionLabel?: string;
}

export function UniformMateriCard({
  href,
  title,
  icon: Icon = BookOpen,
  meta,
  actionLabel = "Buka modul",
}: UniformMateriCardProps) {
  return (
    <Link
      href={href}
      className="group flex flex-col justify-between rounded-xl border p-5 transition hover:border-[var(--dr-forest)]"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-surface)",
      }}
     data-tutorial="lesson-card-first">
      <div className="flex items-start gap-3.5">
        <span
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border transition-colors"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface-soft)",
            color: "var(--dr-forest)",
          }}
          aria-hidden="true"
        >
          <Icon className="h-5 w-5" strokeWidth={1.6} />
        </span>
        <div className="min-w-0 flex-1 pt-0.5">
          <h2 className="font-editorial text-lg leading-snug group-hover:underline sm:text-xl">
            {title}
          </h2>
          {meta ? (
            <p className="dr-tabular mt-1 text-xs" style={{ color: "var(--dr-muted)" }}>
              {meta}
            </p>
          ) : null}
        </div>
      </div>

      <div
        className="mt-5 flex items-center justify-between border-t pt-3 text-xs font-medium"
        style={{ borderColor: "var(--dr-divider)", color: "var(--dr-muted)" }}
      >
        <span className="transition-colors group-hover:text-[var(--dr-forest)]">{actionLabel}</span>
        <span
          aria-hidden="true"
          className="transition-transform group-hover:translate-x-0.5 group-hover:text-[var(--dr-forest)]"
        >
          →
        </span>
      </div>
    </Link>
  );
}
