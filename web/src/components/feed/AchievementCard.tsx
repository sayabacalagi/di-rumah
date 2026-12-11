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
  const cleaned = content.trim();
  const m = cleaned.match(
    /menuntaskan\s+materi\s+["“”](.+?)["“”]?\s+pada\s+blok\s+(.+?)\s+dengan\s+skor\s+Posttest\s+(\d+)%(?:\s*\((\d+)\s*\/\s*(\d+)\s+benar\))?(?:\s*\(Pretest\s+(\d+)%\))?\s*\.?\s*(?:Catatan\s+refleksi:\s*([\s\S]+))?$/i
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

  const altQuoted = cleaned.match(
    /^Skor\s+Posttest:\s*(\d+)%\s*[—–-]\s*["“](.+?)["”](?:\s*\(([^()]+)\))?\s*$/i
  );
  if (altQuoted) {
    return {
      title: altQuoted[2].trim(),
      block: (altQuoted[3] || "Umum").replace(/[\")\]]+$/g, "").trim(),
      postScore: Number(altQuoted[1]),
    };
  }

  const alt = cleaned.match(
    /^Skor\s+Posttest:\s*(\d+)%\s*[—–-]\s*(.+?)(?:\s*\(([^()]+)\))?\s*$/i
  );
  if (alt) {
    return {
      title: alt[2].replace(/^["“”]+|["“”]+$/g, "").trim(),
      block: (alt[3] || "Umum").replace(/[\")\]]+$/g, "").trim(),
      postScore: Number(alt[1]),
    };
  }

  return null;
}

export function AchievementCard({ data }: { data: ParsedAchievement }) {
  const score = Math.max(0, Math.min(100, data.postScore));
  const pre = data.preScore !== undefined ? Math.max(0, Math.min(100, data.preScore)) : score;
  const delta = score - pre;

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);
  const accentColor = score >= 70 ? "var(--dr-forest)" : "var(--dr-terracotta)";

  return (
    <div
      className="mt-3 overflow-hidden rounded-xl border"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-paper)",
      }}
    >
      {/* Header pita blok */}
      <div
        className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11px] font-bold tracking-wider uppercase"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface-soft)",
          color: "var(--dr-forest)",
        }}
      >
        <span>Laporan Posttest • Blok {data.block}</span>
        <span
          className="rounded-full px-2 py-0.5 text-[10px] font-bold tracking-normal normal-case"
          style={{
            backgroundColor: "var(--dr-paper)",
            color: delta >= 0 ? "var(--dr-forest)" : "var(--dr-terracotta)",
          }}
        >
          {delta > 0 ? `+${delta}% dari Pretest` : delta === 0 ? "Stabil dari Pretest" : `${delta}% dari Pretest`}
        </span>
      </div>

      {/* Isi utama: Figure skor + Judul materi + Ekspresi Seya */}
      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {/* SVG Score Ring */}
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke="var(--dr-border)"
                  strokeWidth="5"
                />
                <circle
                  cx="32"
                  cy="32"
                  r={radius}
                  fill="none"
                  stroke={accentColor}
                  strokeWidth="5"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                />
              </svg>
              <span
                className="font-editorial absolute text-lg font-bold tabular-nums"
                style={{ color: accentColor }}
              >
                {score}%
              </span>
            </div>

            <div>
              <p className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: "var(--dr-muted)" }}>
                Skor Akhir Posttest
              </p>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="font-editorial text-3xl leading-none tabular-nums" style={{ color: "var(--dr-ink)" }}>
                  {score}%
                </span>
                {data.correct !== undefined && data.total !== undefined && (
                  <span className="text-xs font-semibold tabular-nums" style={{ color: "var(--dr-muted)" }}>
                    ({data.correct}/{data.total} benar)
                  </span>
                )}
              </div>
            </div>
          </div>

          <BrotyPortrait
            emotion={scoreToBrotyEmotion(score)}
            size={56}
            className="border"
            style={{ borderColor: "var(--dr-border)" }}
          />
        </div>

        {/* Judul Materi Editorial */}
        <h3 className="font-editorial mt-4 text-lg leading-snug sm:text-xl" style={{ color: "var(--dr-ink)" }}>
          {data.title}
        </h3>

        {/* Perbandingan Visual Pretest vs Posttest */}
        <div
          className="mt-3.5 grid grid-cols-2 gap-3 rounded-lg border p-3 text-xs"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div>
            <div className="flex items-center justify-between font-medium" style={{ color: "var(--dr-muted)" }}>
              <span>Pretest</span>
              <span className="tabular-nums font-bold">{pre}%</span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--dr-border)" }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${pre}%`, backgroundColor: "var(--dr-sage)" }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center justify-between font-medium" style={{ color: "var(--dr-ink)" }}>
              <span>Posttest</span>
              <span className="tabular-nums font-bold" style={{ color: accentColor }}>
                {score}%
              </span>
            </div>
            <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "var(--dr-border)" }}>
              <div
                className="h-full rounded-full"
                style={{ width: `${score}%`, backgroundColor: accentColor }}
              />
            </div>
          </div>
        </div>

        {/* Catatan Refleksi sebagai Pull-Quote */}
        {data.reflection && (
          <blockquote
            className="mt-3.5 border-l-2 pl-3.5 text-sm italic leading-relaxed"
            style={{ borderColor: "var(--dr-terracotta)", color: "var(--dr-muted)" }}
          >
            <span
              className="mb-0.5 block text-[10px] font-bold not-italic tracking-wider uppercase"
              style={{ color: "var(--dr-terracotta)" }}
            >
              Catatan Refleksi
            </span>
            “{data.reflection}”
          </blockquote>
        )}
      </div>
    </div>
  );
}
