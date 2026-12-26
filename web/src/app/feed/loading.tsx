export default function FeedLoading() {
  return (
    <div className="mx-auto max-w-2xl space-y-5 py-4 animate-pulse" aria-label="Memuat feed">
      <div
        className="h-28 rounded-2xl border p-4"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="h-4 w-40 rounded bg-black/10 dark:bg-white/10" />
        <div className="mt-3 h-10 w-full rounded-xl bg-black/10 dark:bg-white/10" />
      </div>
      {Array.from({ length: 3 }).map((_, i) => (
        <div
          key={i}
          className="space-y-3 rounded-2xl border p-5"
          style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
        >
          <div className="flex items-center gap-3">
            <div className="h-9 w-9 rounded-full bg-black/10 dark:bg-white/10" />
            <div className="space-y-1.5">
              <div className="h-3.5 w-32 rounded bg-black/10 dark:bg-white/10" />
              <div className="h-2.5 w-20 rounded bg-black/10 dark:bg-white/10" />
            </div>
          </div>
          <div className="h-4 w-full rounded bg-black/10 dark:bg-white/10" />
          <div className="h-4 w-4/5 rounded bg-black/10 dark:bg-white/10" />
        </div>
      ))}
    </div>
  );
}
