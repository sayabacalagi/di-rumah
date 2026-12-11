"use client";

import { BrotyPortrait, scoreToBrotyEmotion } from "@/components/broty/BrotyPortrait";

export interface ParsedAchievement {
  title: string;
  block: string;
  postScore: number;
  correct?: number;
  total?: number;
  preScore?: number;
  reflection?: string;
}

export function parseAchievementContent(content: string): ParsedAchievement | null {
  const m = content.match(
    /menuntaskan materi\s+[""“](.+?)[""”]\s+pada blok\s+(.+?)\s+dengan skor Posttest\s+(\d+)%(?:\s*\((\d+)\/(\d+)\s+benar\))?(?:\s*\(Pretest\s+(\d+)%\))?\.? (?:\s*Catatan refleksi:\s*([\s\S]+))?$/i
  );
  if (m) {
    return {
      title: m[1].trim(),
      block: m[2].trim(),
      postScore: Number(m[3]),
      correct: m[4] ? Number(m[4]) : undefined,
      total: m[5] ? Number(m[5]) : undefined,
      preScore: m[6] ? Number(m[6]) : undefined,
      reflection: m[7]?.trim() || undefined,
    };
  }

  const alt = content.match(
    /Skor\s+Posttest:\s*(\d+)%\s*[—–-]\s*[""“](.+?)[""”](?:\s*\((.+?)\))?/i
  );
  if (alt) {
    return {
      title: alt[2].trim(),
      block: (alt[3] || "Umum").trim(),
      postScore: Number(alt[1]),
    };
  }

  return null;
}

export function AchievementCard({ data }: { data: ParsedAchievement }) {
  const score = Math.max(0, Math.min(100, data.postScore));
  const pre =
    data.preScore !== undefined ? Math.max(0, Math.min(100, data.preScore)) : null;
  const delta = pre !== null ? score - pre : null;
  const accentColor = score >= 70 ? "var(--dr-forest)" : "var(--dr-terracotta)";

  return (
    <div
      className="mt-2.5 overflow-hidden rounded-xl border"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-paper)",
      }}
    >
      {/* Header tipis blok & selisih pretest */}
      <div
        className="flex items-center justify-between gap-2 border-b px-3.5 py-2 text-[11px] font-medium"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
          color: "var(--dr-muted)",
        }}
      >
        <span className="truncate">Posttest · {data.block}</span>
        {delta !== null && (
          <span
            className="shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold tabular-nums"
            style={{
              backgroundColor: "var(--dr-surface-soft)",
              color: delta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)",
            }}
          >
            {delta > 0 ? `+${delta}% vs Pretest` : delta === 0 ? "Sama dg Pretest" : `${delta}% vs Pretest`}
          </span>
        )}
      </div>

      {/* Badan kartu */}
      <div className="p-3.5 sm:p-4">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-baseline gap-2">
              <span
                className="font-editorial text-2xl font-bold leading-none tabular-nums"
                style={{ color: accentColor }}
              >
                {score}%
              </span>
              {data.correct !== undefined && data.total !== undefined && (
                <span
                  className="text-xs font-medium tabular-nums"
                  style={{ color: "var(--dr-muted)" }}
                >
                  ({data.correct}/{data.total} benar)
                </span>
              )}
            </div>

            <h3
              className="mt-1.5 text-[15px] font-semibold leading-snug"
              style={{ color: "var(--dr-ink)" }}
            >
              {data.title}
            </h3>
          </div>

          <BrotyPortrait
            emotion={scoreToBrotyEmotion(score)}
            size={44}
            className="shrink-0 rounded-full border"
            style={{ borderColor: "var(--dr-border)" }}
          />
        </div>

        {/* Bar perbandingan Pretest & Posttest bila tersedia */}
        {pre !== null && (
          <div
            className="mt-3 grid grid-cols-2 gap-3 rounded-lg border p-2.5 text-[11px]"
            style={{
              borderColor: "var(--dr-border)",
              backgroundColor: "var(--dr-surface)",
            }}
          >
            <div>
              <div
                className="flex items-center justify-between"
                style={{ color: "var(--dr-muted)" }}
              >
                <span>Pretest</span>
                <span className="font-semibold tabular-nums">{pre}%</span>
              </div>
              <div
                className="mt-1 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--dr-surface-soft)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${pre}%`, backgroundColor: "var(--dr-sage)" }}
                />
              </div>
            </div>

            <div>
              <div
                className="flex items-center justify-between"
                style={{ color: "var(--dr-ink)" }}
              >
                <span>Posttest</span>
                <span className="font-semibold tabular-nums" style={{ color: accentColor }}>
                  {score}%
                </span>
              </div>
              <div
                className="mt-1 h-1.5 w-full overflow-hidden rounded-full"
                style={{ backgroundColor: "var(--dr-surface-soft)" }}
              >
                <div
                  className="h-full rounded-full"
                  style={{ width: `${score}%`, backgroundColor: accentColor }}
                />
              </div>
            </div>
          </div>
        )}

        {/* Catatan refleksi bila ada */}
        {data.reflection && (
          <p
            className="mt-3 border-l-2 pl-2.5 text-xs italic leading-relaxed"
            style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
          >
            “{data.reflection}”
          </p>
        )}
      </div>
    </div>
  );
}
