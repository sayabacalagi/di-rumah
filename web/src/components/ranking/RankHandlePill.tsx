import Link from "next/link";
import { Crown } from "lucide-react";

export type TopRank = 1 | 2 | 3;

const RANK_TITLE: Record<TopRank, string> = {
  1: "Peringkat 1 Global",
  2: "Peringkat 2 Global",
  3: "Peringkat 3 Global",
};

const SUBJECT_BADGE_STYLE: Record<
  TopRank,
  { backgroundColor: string; borderColor: string; color: string }
> = {
  1: {
    backgroundColor: "rgba(217, 119, 6, 0.12)",
    borderColor: "rgba(217, 119, 6, 0.35)",
    color: "#b45309",
  },
  2: {
    backgroundColor: "rgba(100, 116, 139, 0.12)",
    borderColor: "rgba(100, 116, 139, 0.35)",
    color: "#475569",
  },
  3: {
    backgroundColor: "rgba(199, 123, 91, 0.14)",
    borderColor: "rgba(199, 123, 91, 0.4)",
    color: "#9a3412",
  },
};

export function SubjectRankBadge({
  code,
  rank,
  label,
}: {
  code: string;
  rank: TopRank;
  label?: string;
}) {
  const palette = SUBJECT_BADGE_STYLE[rank];
  return (
    <span
      title={label ? `Peringkat #${rank} ${label}` : `Peringkat #${rank} ${code}`}
      className="dr-tabular inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-bold tracking-wide uppercase"
      style={palette}
    >
      {code} #{rank}
    </span>
  );
}

export function RankHandlePill({
  handle,
  rank,
  href,
  className = "",
}: {
  handle: string;
  rank?: TopRank | null;
  href?: string | null;
  className?: string;
}) {
  const clean = handle.replace(/^@+/, "");

  if (rank === 1 || rank === 2 || rank === 3) {
    const pillClass = `dr-rank-pill dr-rank-pill-${rank} focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--dr-forest)] ${className}`.trim();
    const content = (
      <>
        <Crown className="h-3 w-3 shrink-0" strokeWidth={1.75} aria-hidden="true" />
        <span className="truncate">@{clean}</span>
      </>
    );

    if (href) {
      return (
        <Link href={href} title={RANK_TITLE[rank]} className={pillClass}>
          {content}
        </Link>
      );
    }

    return (
      <span title={RANK_TITLE[rank]} className={pillClass}>
        {content}
      </span>
    );
  }

  if (href) {
    return (
      <Link href={href} className={`hover:underline ${className}`.trim()}>
        @{clean}
      </Link>
    );
  }

  return <span className={className}>@{clean}</span>;
}
