export default function CommunitiesLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Memuat komunitas">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div
          className="h-10 w-64 animate-pulse rounded-full border"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        />
        <div className="h-9 w-36 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse space-y-3 rounded-xl border p-5"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="flex items-center justify-between gap-2">
              <div className="h-5 w-40 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-6 w-20 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
            <div className="h-3.5 w-full rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-3.5 w-3/4 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
