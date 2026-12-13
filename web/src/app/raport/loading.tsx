export default function RaportLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Memuat rapor belajar">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        {Array.from({ length: 3 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse space-y-2.5 rounded-xl border p-5"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="h-3.5 w-28 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-8 w-20 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        ))}
      </div>

      <div
        className="h-60 w-full animate-pulse rounded-xl border"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      />

      <div
        className="divide-y rounded-xl border"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="flex animate-pulse items-center justify-between gap-4 px-5 py-3.5"
            style={{ borderColor: "var(--dr-divider)" }}
          >
            <div className="h-4 w-56 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="flex gap-3">
              <div className="h-4 w-12 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-4 w-12 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
