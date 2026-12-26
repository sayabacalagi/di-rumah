import { BrotyPortrait, scoreToBrotyEmotion } from "@/components/broty/BrotyPortrait";

export interface ParsedAchievement {
  title: string;
  block: string;
  postScore: number;
  correct?: number;
  total?: number;
  preScore?: number;
  reflection?: string;
  hideScore?: boolean;
  growthStatus?: string;
}

function extractScoreMeta(tail: string): {
  correct?: number;
  total?: number;
  preScore?: number;
  reflection?: string;
} {
  const refMatch = tail.match(/Catatan\s+refleksi:\s*([\s\S]+)$/i);
  const reflection = refMatch ? refMatch[1].trim() : undefined;
  const beforeRef = refMatch ? tail.slice(0, refMatch.index) : tail;

  const fracMatch = beforeRef.match(/\(?(\d+)\s*(?:\/|dari)\s*(\d+)\s*benar\)?/i);
  const correct = fracMatch ? Number(fracMatch[1]) : undefined;
  const total = fracMatch ? Number(fracMatch[2]) : undefined;

  const preMatch = beforeRef.match(/\(Pretest\s+(\d+)%\)/i);
  const preScore = preMatch ? Number(preMatch[1]) : undefined;

  return { correct, total, preScore, reflection };
}

export function parseAchievementContent(content: string): ParsedAchievement | null {
  const cleaned = content.trim();

  // Format 1: "... menuntaskan materi "..." pada blok ... dengan skor Posttest 67% (10/15 benar) (Pretest 67%). Catatan refleksi: ..."
  const m = cleaned.match(
    /menuntaskan\s+materi\s+["“”](.+?)["“”]?\s+pada\s+blok\s+(.+?)\s+dengan\s+skor\s+Posttest\s+(\d+)%([\s\S]*)$/i
  );
  if (m) {
    const meta = extractScoreMeta(m[4] || "");
    return {
      title: m[1].trim(),
      block: m[2].trim(),
      postScore: Number(m[3]),
      ...meta,
    };
  }

  // Format 2a (dengan tanda kutip judul, aman walau judul mengandung tanda kurung seperti "(T2D, T2DM, DMT2)"):
  // Skor Posttest: 100% — "Diabetes Mellitus Tipe 2 (T2D, T2DM, DMT2)" (Endokrinologi)
  const altQuoted = cleaned.match(
    /^Skor\s+Posttest:\s*(\d+)%\s*[—–-]\s*["“](.+?)["”](?:\s*\(([^()]+)\))?([\s\S]*)$/i
  );
  if (altQuoted) {
    const tail = altQuoted[4] || "";
    const trailingBlockMatch = tail.match(/^\s*\(([^()]+)\)([\s\S]*)$/);
    const blockName = (
      trailingBlockMatch?.[1] ||
      altQuoted[3] ||
      "Umum"
    ).trim();
    const restTail = trailingBlockMatch ? trailingBlockMatch[2] : tail;
    const meta = extractScoreMeta(restTail);

    return {
      title: altQuoted[2].trim(),
      block: blockName,
      postScore: Number(altQuoted[1]),
      ...meta,
    };
  }

  // Format 2b (tanpa tanda kutip judul):
  const altPlain = cleaned.match(
    /^Skor\s+Posttest:\s*(\d+)%\s*[—–-]\s*([^(]+?)(?:\s*\(([^()]+)\))?([\s\S]*)$/i
  );
  if (altPlain) {
    const meta = extractScoreMeta(altPlain[4] || "");
    return {
      title: altPlain[2].replace(/^["“”]+|["“”]+$/g, "").trim(),
      block: (altPlain[3] || "Umum").trim(),
      postScore: Number(altPlain[1]),
      ...meta,
    };
  }

  // Format 3 (Mode Tanpa Angka Nilai):
  // Menyelesaikan modul "Judul" (Blok). Catatan refleksi: ...
  // atau format lama: Menyelesaikan modul "Judul" (Blok) — Pemahaman meningkat. Catatan refleksi: ...
  const friendlyMatch = cleaned.match(
    /^Menyelesaikan\s+modul\s+["“](.+?)["”]\s*(?:\(([^()]+)\))?(?:\s*[—–-]\s*([^.\n]+))?\.?([\s\S]*)$/i
  );
  if (friendlyMatch) {
    const meta = extractScoreMeta(friendlyMatch[4] || "");
    return {
      title: friendlyMatch[1].trim(),
      block: (friendlyMatch[2] || "Umum").trim(),
      postScore: 100,
      hideScore: true,
      growthStatus: "Menyelesaikan",
      reflection: meta.reflection,
    };
  }

  return null;
}

export function AchievementCard({ data }: { data: ParsedAchievement }) {
  if (data.hideScore) {
    return (
      <div
        className="mt-3 overflow-hidden rounded-xl border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-paper)",
        }}
      >
        <div
          className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-2 text-[11px] font-bold tracking-wider uppercase"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface-soft)",
            color: "var(--dr-forest)",
          }}
        >
          <span>Modul Tuntas • Blok {data.block}</span>
          <span
            className="rounded-full px-2.5 py-0.5 text-[10px] font-bold tracking-normal normal-case"
            style={{
              backgroundColor: "var(--dr-paper)",
              color: "var(--dr-forest)",
            }}
          >
            Menyelesaikan
          </span>
        </div>

        <div className="p-4 sm:p-5">
          <div className="flex items-start justify-between gap-4">
            <div className="space-y-1">
              <p className="text-[11px] font-semibold tracking-wider uppercase" style={{ color: "var(--dr-muted)" }}>
                Menyelesaikan Modul
              </p>
              <h3 className="font-editorial text-lg leading-snug sm:text-xl" style={{ color: "var(--dr-ink)" }}>
                {data.title}
              </h3>
            </div>

            <BrotyPortrait
              emotion="happy"
              size={52}
              className="shrink-0 border"
              style={{ borderColor: "var(--dr-border)" }}
            />
          </div>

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

  const score = Math.max(0, Math.min(100, data.postScore));
  const pre = data.preScore !== undefined ? Math.max(0, Math.min(100, data.preScore)) : score;
  const delta = score - pre;

  const hasExactCount =
    typeof data.correct === "number" &&
    typeof data.total === "number" &&
    data.total > 0;

  const radius = 26;
  const circumference = 2 * Math.PI * radius;
  const dashOffset = circumference * (1 - score / 100);
  const accentColor = score >= 65 ? "var(--dr-forest)" : "var(--dr-terracotta)";

  return (
    <div
      className="mt-3 overflow-hidden rounded-xl border"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-paper)",
      }}
    >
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

      <div className="p-4 sm:p-5">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="relative flex h-16 w-16 shrink-0 items-center justify-center">
              <svg className="h-16 w-16 -rotate-90" viewBox="0 0 64 64" aria-hidden="true">
                <circle cx="32" cy="32" r={radius} fill="none" stroke="var(--dr-border)" strokeWidth="5" />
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
                {hasExactCount && (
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

        <h3 className="font-editorial mt-4 text-lg leading-snug sm:text-xl" style={{ color: "var(--dr-ink)" }}>
          {data.title}
        </h3>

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
              <div className="h-full rounded-full" style={{ width: `${pre}%`, backgroundColor: "var(--dr-sage)" }} />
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
              <div className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: accentColor }} />
            </div>
          </div>
        </div>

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
