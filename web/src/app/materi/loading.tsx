export default function MateriLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Memuat katalog materi">
      <div
        className="h-11 w-full max-w-md animate-pulse rounded-full border"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        {Array.from({ length: 8 }).map((_, i) => (
          <div
            key={i}
            className="animate-pulse space-y-3 rounded-xl border p-5"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="h-5 w-44 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-4 w-16 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
            <div className="h-3.5 w-5/6 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        ))}
      </div>
    </div>
  );
}
