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
    /menuntaskan materi\s+[""“](.+?)[""”]\s+pada blok\s+(.+?)\s+dengan skor Posttest\s+(\d+)%(?:\s*\((\d+)\/(\d+)\s+benar\))?(?:\s*\(Pretest\s+(\d+)%\))?\.?(?:\s*Catatan refleksi:\s*([\s\S]+))?$/i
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
    <div className="mt-1.5 space-y-2">
      {/* Baris ringkas skor & topik menyatu dengan alur feed */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-1.5 text-xs">
            <span
              className="inline-flex items-center rounded-full px-2 py-0.5 font-semibold tabular-nums"
              style={{
                backgroundColor: "var(--dr-surface-soft)",
                color: accentColor,
              }}
            >
              Posttest {score}%
              {data.correct !== undefined && data.total !== undefined
                ? ` · ${data.correct}/${data.total}`
                : ""}
            </span>

            {delta !== null && (
              <span
                className="text-[11px] font-medium tabular-nums"
                style={{
                  color: delta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)",
                }}
              >
                {delta > 0 ? `(+${delta}% vs Pretest)` : delta === 0 ? "(sama dg Pretest)" : `(${delta}% vs Pretest)`}
              </span>
            )}

            <span className="truncate text-[11px]" style={{ color: "var(--dr-muted)" }}>
              · Blok {data.block}
            </span>
          </div>

          <p
            className="text-[15px] font-semibold leading-snug"
            style={{ color: "var(--dr-ink)" }}
          >
            {data.title}
          </p>
        </div>

        <BrotyPortrait
          emotion={scoreToBrotyEmotion(score)}
          size={36}
          className="mt-0.5 shrink-0"
        />
      </div>

      {/* Perbandingan Pretest vs Posttest tipis tanpa kotak laporan */}
      {pre !== null && (
        <div className="grid grid-cols-2 gap-3 pt-0.5 text-[11px]">
          <div>
            <div
              className="flex items-center justify-between"
              style={{ color: "var(--dr-muted)" }}
            >
              <span>Pretest</span>
              <span className="tabular-nums font-semibold">{pre}%</span>
            </div>
            <div
              className="mt-1 h-1 w-full overflow-hidden rounded-full"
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
              <span className="tabular-nums font-semibold" style={{ color: accentColor }}>
                {score}%
              </span>
            </div>
            <div
              className="mt-1 h-1 w-full overflow-hidden rounded-full"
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

      {/* Catatan refleksi singkat */}
      {data.reflection && (
        <p
          className="border-l-2 pl-2.5 text-xs italic leading-relaxed"
          style={{ borderColor: "var(--dr-border)", color: "var(--dr-muted)" }}
        >
          “{data.reflection}”
        </p>
      )}
    </div>
  );
}
