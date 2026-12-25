export default function CommunityDetailLoading() {
  return (
    <div className="mx-auto max-w-5xl space-y-5 pb-10 pt-2" aria-busy="true" aria-label="Memuat ruang komunitas">
      <div className="flex items-center justify-between">
        <div className="h-4 w-44 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-7 w-28 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div
        className="space-y-3 rounded-2xl border p-6"
        style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="h-4 w-32 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-8 w-64 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-96 max-w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-36 w-full animate-pulse rounded-2xl border"
          style={{ borderColor: "var(--dr-divider)", backgroundColor: "var(--dr-surface)" }}
        />
      ))}
    </div>
  );
}
