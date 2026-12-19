export default function LessonLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-7 py-2" aria-busy="true" aria-label="Memuat submateri">
      <div className="h-4 w-64 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      <div className="space-y-3 border-b pb-6" style={{ borderColor: "var(--dr-divider)" }}>
        <div className="h-3.5 w-32 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-9 w-4/5 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="flex gap-2 pt-2">
          <div className="h-7 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-7 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-7 w-24 animate-pulse rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
      </div>
      <div className="space-y-4">
        <div className="h-4 w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-11/12 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-5/6 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div
          className="h-28 w-full animate-pulse rounded-xl border"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        />
        <div className="h-4 w-full animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-3/4 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
    </div>
  );
}
