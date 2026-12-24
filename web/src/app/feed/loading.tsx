export default function FeedLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-5 py-6">
      <div className="h-28 animate-pulse rounded-2xl border" style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }} />
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="space-y-1.5">
              <div className="h-3.5 w-32 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-3 w-20 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
          </div>
          <div className="h-4 w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-4 w-4/5 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
      ))}
    </div>
  );
}
