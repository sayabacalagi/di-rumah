"use client";

import Link from "next/link";
import {
  Award,
  Baby,
  Bell,
  BookOpen,
  Brain,
  ClipboardCheck,
  Coffee,
  Compass,
  Eye,
  Feather,
  Flame,
  HeartPulse,
  Layers,
  Moon,
  Scale,
  Scan,
  Scissors,
  ShieldCheck,
  Smile,
  Stethoscope,
  Sun,
  Timer,
  Wind,
} from "lucide-react";
import type { PersonaBadge, PersonaIconKey } from "@/lib/constants/badges";

function renderBadgeIcon(icon: PersonaIconKey, className: string) {
  switch (icon) {
    case "baby":
      return <Baby className={className} aria-hidden="true" />;
    case "scissors":
      return <Scissors className={className} aria-hidden="true" />;
    case "stethoscope":
      return <Stethoscope className={className} aria-hidden="true" />;
    case "smile":
      return <Smile className={className} aria-hidden="true" />;
    case "heart":
      return <HeartPulse className={className} aria-hidden="true" />;
    case "brain":
      return <Brain className={className} aria-hidden="true" />;
    case "feather":
      return <Feather className={className} aria-hidden="true" />;
    case "sun":
      return <Sun className={className} aria-hidden="true" />;
    case "wind":
      return <Wind className={className} aria-hidden="true" />;
    case "eye":
      return <Eye className={className} aria-hidden="true" />;
    case "scan":
      return <Scan className={className} aria-hidden="true" />;
    case "scale":
      return <Scale className={className} aria-hidden="true" />;
    case "clipboard":
      return <ClipboardCheck className={className} aria-hidden="true" />;
    case "moon":
      return <Moon className={className} aria-hidden="true" />;
    case "coffee":
      return <Coffee className={className} aria-hidden="true" />;
    case "layers":
      return <Layers className={className} aria-hidden="true" />;
    case "timer":
      return <Timer className={className} aria-hidden="true" />;
    case "shield":
      return <ShieldCheck className={className} aria-hidden="true" />;
    case "bell":
      return <Bell className={className} aria-hidden="true" />;
    case "flame":
      return <Flame className={className} aria-hidden="true" />;
    case "compass":
      return <Compass className={className} aria-hidden="true" />;
    case "book":
      return <BookOpen className={className} aria-hidden="true" />;
  }
}

export function PersonaBadgePill({
  badge,
  compact = false,
}: {
  badge: PersonaBadge;
  compact?: boolean;
}) {
  if (badge.group === "interest") {
    return (
      <span
        className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
          compact ? "py-1 pl-1.5 pr-2.5 text-[11px]" : "py-1.5 pl-2 pr-3 text-xs"
        }`}
        style={{
          borderColor: badge.toneBorder,
          backgroundColor: badge.toneBg,
          color: "var(--dr-ink)",
        }}
        title={`Minat Spesialis: ${badge.label}`}
      >
        {badge.code && (
          <span
            className="dr-tabular inline-flex items-center rounded px-1.5 py-0.5 text-[9.5px] font-bold tracking-[0.08em]"
            style={{
              backgroundColor: badge.accent,
              color: "#ffffff",
            }}
          >
            {badge.code}
          </span>
        )}
        <span style={{ color: badge.accent }}>
          {renderBadgeIcon(badge.icon, compact ? "h-3 w-3" : "h-3.5 w-3.5")}
        </span>
        <span className="font-semibold tracking-[-0.01em]">{badge.shortLabel}</span>
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-medium ${
        compact ? "py-1 pl-1 pr-2.5 text-[11px]" : "py-1.5 pl-1.5 pr-3 text-xs"
      }`}
      style={{
        borderColor: badge.toneBorder,
        backgroundColor: badge.toneBg,
        color: badge.accent,
      }}
    >
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full ${
          compact ? "h-4.5 w-4.5" : "h-5 w-5"
        }`}
        style={{
          backgroundColor: "var(--dr-surface)",
          color: badge.accent,
        }}
      >
        {renderBadgeIcon(badge.icon, compact ? "h-2.5 w-2.5" : "h-3 w-3")}
      </span>
      <span className="font-semibold tracking-[-0.01em]">{badge.shortLabel}</span>
    </span>
  );
}

export function ModuleHonorPill({
  href,
  title,
  systemCode,
  systemName,
  score,
  showScore = false,
  compact = false,
}: {
  href?: string;
  title: string;
  systemCode: string;
  systemName: string;
  score: number;
  showScore?: boolean;
  compact?: boolean;
}) {
  const isGold = score >= 90;
  const isDistinction = score >= 75 && score < 90;

  const borderColor = isGold
    ? "rgba(180, 83, 9, 0.34)"
    : isDistinction
      ? "rgba(31, 92, 77, 0.30)"
      : "var(--dr-border)";
  const bg = isGold
    ? "linear-gradient(120deg, rgba(180, 83, 9, 0.08) 0%, var(--dr-surface) 80%)"
    : isDistinction
      ? "linear-gradient(120deg, rgba(31, 92, 77, 0.07) 0%, var(--dr-surface) 80%)"
      : "var(--dr-surface)";
  const accent = isGold ? "#b45309" : isDistinction ? "var(--dr-forest)" : "var(--dr-muted)";

  const inner = (
    <>
      <span
        className={`inline-flex shrink-0 items-center justify-center rounded-full ${
          compact ? "h-5 w-5" : "h-6 w-6"
        }`}
        style={{
          backgroundColor: isGold
            ? "rgba(180, 83, 9, 0.14)"
            : isDistinction
              ? "rgba(31, 92, 77, 0.12)"
              : "var(--dr-surface-soft)",
          color: accent,
        }}
      >
        <Award className={compact ? "h-3 w-3" : "h-3.5 w-3.5"} aria-hidden="true" />
      </span>

      <span className="flex min-w-0 items-center gap-1.5">
        <span
          className="dr-tabular shrink-0 rounded px-1.5 py-0.5 text-[9.5px] font-bold tracking-[0.07em]"
          style={{
            backgroundColor: "var(--dr-paper)",
            color: accent,
            border: "1px solid var(--dr-divider)",
          }}
        >
          {systemCode}
        </span>
        <span
          className={`truncate font-semibold ${compact ? "max-w-[155px]" : "max-w-[230px] sm:max-w-[300px]"}`}
          style={{ color: "var(--dr-ink)" }}
          title={`${title} · ${systemName}`}
        >
          {title}
        </span>
      </span>

      {showScore && (
        <span
          className="dr-tabular shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-bold"
          style={{
            backgroundColor: isGold
              ? "rgba(180, 83, 9, 0.14)"
              : "var(--dr-surface-soft)",
            color: accent,
          }}
        >
          {score}%
        </span>
      )}
    </>
  );

  const cls = `inline-flex max-w-full items-center gap-2 rounded-full border transition-opacity ${
    compact ? "py-1 pl-1 pr-2.5 text-[11px]" : "py-1 pl-1.5 pr-3 text-xs"
  } ${href ? "hover:opacity-85" : ""}`;

  if (href) {
    return (
      <Link href={href} className={cls} style={{ borderColor, background: bg }}>
        {inner}
      </Link>
    );
  }

  return (
    <span className={cls} style={{ borderColor, background: bg }}>
      {inner}
    </span>
  );
}
