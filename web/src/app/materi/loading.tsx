export default function MateriLoading() {
  return (
    <div className="space-y-8 py-4 animate-pulse" aria-label="Memuat katalog materi">
      <div className="space-y-3">
        <div className="h-4 w-32 rounded bg-black/10 dark:bg-white/10" />
        <div className="h-9 w-64 rounded bg-black/10 dark:bg-white/10" />
        <div className="h-4 w-80 max-w-full rounded bg-black/10 dark:bg-white/10" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-36 rounded-2xl border p-5"
            style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
          >
            <div className="h-3 w-20 rounded bg-black/10 dark:bg-white/10" />
            <div className="mt-3 h-5 w-3/4 rounded bg-black/10 dark:bg-white/10" />
            <div className="mt-4 h-3 w-1/2 rounded bg-black/10 dark:bg-white/10" />
          </div>
        ))}
      </div>
    </div>
  );
}
