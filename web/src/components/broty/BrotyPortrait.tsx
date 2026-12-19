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

export const ALL_SEYA_EMOTIONS: readonly BrotyEmotion[] = [
  "calm",
  "happy",
  "thinking",
  "determined",
  "celebrate",
  "encouraging",
  "worried",
  "shocked",
  "sleepy",
  "dizzy",
  "proud",
  "explaining",
] as const;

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

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/**
 * Memilih 1 dari 12 ekspresi Seya secara merata & konsisten (aman untuk SSR/hydration).
 * Gunakan seed berbeda (mis. slug materi + konteks) agar distribusi 12 emosi menyebar rata.
 */
export function pickSeyaEmotion(
  seed: string,
  pool: readonly BrotyEmotion[] = ALL_SEYA_EMOTIONS
): BrotyEmotion {
  const list = pool.length > 0 ? pool : ALL_SEYA_EMOTIONS;
  return list[hashSeed(seed) % list.length];
}

export function avatarTokenToEmotion(token: string): BrotyEmotion {
  switch (token) {
    case "focus":
      return "determined";
    case "koas":
      return "proud";
    case "sleepy":
      return "sleepy";
    case "celebrate":
      return "celebrate";
    case "thinking":
      return "thinking";
    case "happy":
      return "happy";
    case "encouraging":
      return "encouraging";
    case "worried":
      return "worried";
    case "shocked":
      return "shocked";
    case "dizzy":
      return "dizzy";
    case "explaining":
      return "explaining";
    default:
      return "calm";
  }
}

export function scoreToBrotyEmotion(score: number, seed = ""): BrotyEmotion {
  if (score >= 85) return pickSeyaEmotion(`hi:${score}:${seed}`, ["celebrate", "proud", "happy"]);
  if (score >= 70) return pickSeyaEmotion(`mid:${score}:${seed}`, ["happy", "determined", "explaining", "calm"]);
  if (score >= 50) return pickSeyaEmotion(`ok:${score}:${seed}`, ["encouraging", "thinking", "sleepy"]);
  return pickSeyaEmotion(`low:${score}:${seed}`, ["worried", "dizzy", "shocked", "encouraging"]);
}

export function BrotyPortrait({
  emotion,
  randomSeed,
  size = 64,
  className = "",
  style,
}: {
  emotion?: BrotyEmotion;
  randomSeed?: string;
  size?: number;
  className?: string;
  style?: CSSProperties;
}) {
  const resolved: BrotyEmotion =
    emotion ?? (randomSeed ? pickSeyaEmotion(randomSeed) : "calm");
  const cell = EMOTION_GRID[resolved] ?? EMOTION_GRID.calm;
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
          backgroundImage: "url('/images/seya/broty-emotions.jpg')",
          backgroundSize: "400% 300%",
          backgroundPosition: `${x}% ${y}%`,
          backgroundRepeat: "no-repeat",
          imageRendering: "pixelated",
          transform: "scale(1.09)",
          transformOrigin: "center center",
        }}
      />
    </div>
  );
}
