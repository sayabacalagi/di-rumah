export default function CommunityDetailLoading() {
  return (
    <div className="space-y-6 py-2" aria-busy="true" aria-label="Memuat ruang komunitas">
      <div className="h-4 w-40 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      <div className="space-y-2.5 border-b pb-5" style={{ borderColor: "var(--dr-divider)" }}>
        <div className="h-8 w-64 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-96 max-w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="h-32 w-full animate-pulse rounded-xl border"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        />
      ))}
    </div>
  );
}
