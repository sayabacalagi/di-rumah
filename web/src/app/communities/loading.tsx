export default function CommunitiesLoading() {
  return (
    <div
      className="mx-auto max-w-5xl space-y-6 pb-8 pt-2 sm:pt-4"
      aria-busy="true"
      aria-label="Memuat komunitas"
    >
      <div
        className="space-y-4 rounded-2xl border p-5 sm:p-6"
        style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-2">
            <div className="h-3 w-28 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-7 w-72 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-4 w-96 max-w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
          <div className="h-9 w-36 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
        <div className="h-20 w-full animate-pulse rounded-xl" style={{ backgroundColor: "var(--dr-paper)" }} />
      </div>

      <div className="flex flex-wrap gap-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-7 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface)" }} />
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-36 animate-pulse rounded-2xl border"
            style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-surface)" }}
          />
        ))}
      </div>
    </div>
  );
}
