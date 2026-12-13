import Link from "next/link";
import { BrotyPortrait, pickSeyaEmotion } from "@/components/broty/BrotyPortrait";

const SEYA_LINES = [
  "Maaf ya, Seya dan tim masih membangun bagian ini supaya nanti makin nyaman dipakai.",
  "Mohon maaf, fitur atau halaman ini masih dalam tahap pembangunan untuk fase berikutnya.",
  "Seya minta maaf dulu ya — bagian ini sedang dikerjakan dan disempurnakan di balik layar.",
];

export function ComingSoonSeyaCard({
  title,
  variant = "draft",
  backHref,
  backLabel = "Kembali ke materi",
}: {
  title: string;
  variant?: "draft" | "quiz";
  backHref?: string;
  backLabel?: string;
}) {
  const seed = `${variant}:${title}`;
  const emotion = pickSeyaEmotion(seed);
  const lineIndex =
    Math.abs(seed.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0)) %
    SEYA_LINES.length;

  const badgeText = "Dalam Tahap Pembangunan";
  const headingText = `Maaf, ${title} sedang dalam tahap pembangunan`;
  const bodyText =
    variant === "quiz"
      ? "Maaf ya, paket 15 soal evaluasi untuk topik ini masih dalam tahap pembangunan. Kamu tetap bisa membaca ringkasan materinya dulu."
      : SEYA_LINES[lineIndex];

  return (
    <div
      className="my-6 rounded-xl border p-5 sm:p-6"
      style={{
        borderColor: "var(--dr-border)",
        backgroundColor: "var(--dr-surface)",
      }}
    >
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <BrotyPortrait
          emotion={emotion}
          size={72}
          className="border"
          style={{ borderColor: "var(--dr-border)" }}
        />
        <div className="min-w-0 flex-1 space-y-1.5">
          <span
            className="inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-semibold tracking-wide uppercase"
            style={{
              backgroundColor: "var(--dr-surface-soft)",
              color: "var(--dr-terracotta)",
            }}
          >
            {badgeText}
          </span>
          <h3 className="font-editorial text-lg leading-snug sm:text-xl">
            {headingText}
          </h3>
          <p className="text-sm leading-relaxed" style={{ color: "var(--dr-muted)" }}>
            {bodyText}
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-2">
            {backHref && (
              <Link
                href={backHref}
                className="rounded-md border px-3.5 py-1.5 text-xs font-semibold transition-colors"
                style={{
                  borderColor: "var(--dr-border)",
                  backgroundColor: "var(--dr-paper)",
                  color: "var(--dr-ink)",
                }}
              >
                {backLabel}
              </Link>
            )}
            <Link
              href="/#request-materi"
              className="rounded-md px-3.5 py-1.5 text-xs font-semibold transition-opacity hover:opacity-90"
              style={{
                backgroundColor: "var(--dr-forest)",
                color: "var(--dr-on-primary)",
              }}
            >
              Kirim masukan ke Seya
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
