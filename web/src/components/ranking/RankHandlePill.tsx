import Link from "next/link";
import { Crown } from "lucide-react";

export type TopRank = 1 | 2 | 3;

const RANK_TITLE: Record<TopRank, string> = {
  1: "Peringkat 1 Global",
  2: "Peringkat 2 Global",
  3: "Peringkat 3 Global",
};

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
    const pillClass = `dr-rank-pill dr-rank-pill-${rank} ${className}`.trim();
    const content = (
      <>
        <Crown className="h-3 w-3 shrink-0" aria-hidden="true" />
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
