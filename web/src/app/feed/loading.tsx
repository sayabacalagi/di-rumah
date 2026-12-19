export default function FeedLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 py-2" aria-busy="true" aria-label="Memuat lini masa">
      <div
        className="animate-pulse space-y-4 rounded-xl border p-5"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="flex items-start gap-3">
          <div className="h-10 w-10 shrink-0 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          <div className="h-20 flex-1 rounded-lg" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
        <div className="flex justify-end">
          <div className="h-8 w-24 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        </div>
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="animate-pulse space-y-3.5 rounded-xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="space-y-1.5">
              <div className="h-4 w-36 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-3 w-24 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-full rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-3.5 w-5/6 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
          <div className="flex gap-4 pt-1">
            <div className="h-6 w-14 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            <div className="h-6 w-14 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        </div>
      ))}
    </div>
  );
}
