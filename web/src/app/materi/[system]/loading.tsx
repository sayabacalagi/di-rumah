export default function SystemLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Memuat modul sistem">
      <div className="h-4 w-48 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      <div className="space-y-2.5 border-b pb-5" style={{ borderColor: "var(--dr-divider)" }}>
        <div className="h-9 w-72 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-96 max-w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div className="flex gap-2">
        <div className="h-9 w-32 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-9 w-36 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse space-y-2.5 rounded-xl border p-5"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="h-5 w-48 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-3.5 w-full rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-3.5 w-2/3 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
