import type { CSSProperties } from "react";

export type BrotyEmotion =
  | "calm"
  | "happy"
  | "thinking"
  | "determined"
  | "celebrate"
  | "encouraging"
  | "worried"
  | "shocked"
  | "sleepy"
  | "dizzy"
  | "proud"
  | "explaining";

const EMOTION_GRID: Record<BrotyEmotion, { col: number; row: number; label: string }> = {
  calm: { col: 0, row: 0, label: "Seya ramah" },
  happy: { col: 1, row: 0, label: "Seya senang" },
  thinking: { col: 2, row: 0, label: "Seya berpikir" },
  determined: { col: 3, row: 0, label: "Seya fokus blok" },
  celebrate: { col: 0, row: 1, label: "Seya selebrasi" },
  encouraging: { col: 1, row: 1, label: "Seya menyemangati" },
  worried: { col: 2, row: 1, label: "Seya gugup" },
  shocked: { col: 3, row: 1, label: "Seya terkejut" },
  sleepy: { col: 0, row: 2, label: "Seya jaga malam" },
  dizzy: { col: 1, row: 2, label: "Seya pusing" },
  proud: { col: 2, row: 2, label: "Seya percaya diri" },
  explaining: { col: 3, row: 2, label: "Seya menjelaskan" },
};

export function avatarTokenToEmotion(token: string): BrotyEmotion {
  const clean = token.replace(/^broty_/, "").trim().toLowerCase();
  switch (clean) {
    case "happy":
      return "happy";
    case "thinking":
      return "thinking";
    case "focus":
    case "determined":
      return "determined";
    case "celebrate":
      return "celebrate";
    case "encouraging":
      return "encouraging";
    case "worried":
      return "worried";
    case "shocked":
      return "shocked";
    case "sleepy":
      return "sleepy";
    case "dizzy":
      return "dizzy";
    case "koas":
    case "proud":
      return "proud";
    case "explaining":
      return "explaining";
    default:
      return "calm";
  }
}

export function scoreToBrotyEmotion(score: number): BrotyEmotion {
  if (score >= 90) return "celebrate";
  if (score >= 75) return "proud";
  if (score >= 65) return "happy";
  if (score >= 45) return "encouraging";
  return "worried";
}

export function BrotyPortrait({
  emotion = "calm",
  size = 64,
  className = "",
  style,
}: {
  emotion?: BrotyEmotion;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const cell = EMOTION_GRID[emotion] ?? EMOTION_GRID.calm;
  const x = (cell.col / 3) * 100;
  const y = (cell.row / 2) * 100;

  return (
    <div
      role="img"
      aria-label={cell.label}
      className={`relative shrink-0 overflow-hidden rounded-xl ${className}`}
      style={{
        width: size,
        height: size,
        ...style,
      }}
    >
      <div
        aria-hidden="true"
        className="h-full w-full"
        style={{
          backgroundImage: "url('/images/broty-emotions.jpg')",
          backgroundSize: "400% 300%",
          backgroundPosition: `${x}% ${y}%`,
          backgroundRepeat: "no-repeat",
          imageRendering: "pixelated",
          transform: "scale(1.08)",
        }}
      />
    </div>
  );
}
