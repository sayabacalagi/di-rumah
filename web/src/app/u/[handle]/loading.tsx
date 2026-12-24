export default function ProfileLoading() {
  return (
    <div className="space-y-6 py-4">
      <div
        className="flex flex-col gap-4 rounded-2xl border p-6 sm:flex-row sm:items-center"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="h-20 w-20 shrink-0 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="flex-1 space-y-2.5">
          <div className="h-6 w-48 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-4 w-32 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-4 w-2/3 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
      </div>
      <div className="space-y-3">
        {[1, 2, 3].map((i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          />
        ))}
      </div>
    </div>
  );
}
