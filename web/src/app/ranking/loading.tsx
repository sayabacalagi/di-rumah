export default function RankingLoading() {
  return (
    <div className="space-y-6 py-4">
      <div className="space-y-2">
        <div className="h-3 w-32 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-8 w-64 animate-pulse rounded-lg" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div className="space-y-2.5">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="h-16 animate-pulse rounded-xl border"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        ))}
      </div>
    </div>
  );
}
