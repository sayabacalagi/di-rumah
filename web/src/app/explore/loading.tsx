export default function ExploreLoading() {
  return (
    <div className="space-y-6 py-4">
      <div className="space-y-2">
        <div className="h-3 w-20 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-8 w-64 animate-pulse rounded-lg" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div className="h-11 w-full animate-pulse rounded-xl" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[1, 2, 3, 4].map((i) => (
          <div
            key={i}
            className="h-24 animate-pulse rounded-xl border"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        ))}
      </div>
    </div>
  );
}
