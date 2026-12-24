export default function TokoLoading() {
  return (
    <div className="space-y-6 py-4">
      <div className="space-y-2">
        <div className="h-3 w-24 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-8 w-56 animate-pulse rounded-lg" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-44 animate-pulse rounded-2xl border"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        ))}
      </div>
    </div>
  );
}
