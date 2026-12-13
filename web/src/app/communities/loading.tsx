export default function CommunitiesLoading() {
  return (
    <div className="space-y-7 py-3" aria-busy="true" aria-label="Memuat komunitas">
      <div
        className="flex flex-col gap-4 border-b pb-5 lg:flex-row lg:items-center lg:justify-between"
        style={{ borderColor: "var(--dr-divider)" }}
      >
        <div className="flex flex-wrap gap-2">
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="h-9 w-28 animate-pulse rounded-full"
              style={{ backgroundColor: "var(--dr-surface-soft)" }}
            />
          ))}
        </div>
        <div className="flex gap-3">
          <div
            className="h-9 w-52 animate-pulse rounded-full border"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
          <div
            className="h-9 w-36 animate-pulse rounded-full"
            style={{ backgroundColor: "var(--dr-surface-soft)" }}
          />
        </div>
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 9 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse space-y-5 rounded-xl border p-5"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="flex items-center gap-3.5">
              <div className="h-10 w-10 shrink-0 rounded-lg" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="space-y-1.5">
                <div className="h-5 w-36 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
                <div className="h-3 w-20 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              </div>
            </div>
            <div className="flex items-center justify-between border-t pt-3" style={{ borderColor: "var(--dr-divider)" }}>
              <div className="h-3.5 w-24 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-3.5 w-4 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
