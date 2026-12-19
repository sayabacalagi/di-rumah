export default function RankingLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Memuat papan peringkat">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2">
          <div className="h-9 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-9 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-9 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
        <div
          className="h-9 w-40 animate-pulse rounded-lg border"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        />
      </div>

      <div
        className="divide-y overflow-hidden rounded-xl border"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        {Array.from({ length: 7 }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse items-center justify-between gap-4 px-5 py-4"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <div className="flex items-center gap-3.5">
              <div className="h-7 w-7 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="space-y-1.5">
                <div className="h-4 w-40 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
                <div className="h-3 w-28 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              </div>
            </div>
            <div className="h-5 w-16 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-xl border"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        ))}
      </div>
    </div>
  );
}
