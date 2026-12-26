export default function NeverendingLoading() {
  return (
    <div className="mx-auto max-w-3xl space-y-6 py-4 animate-pulse" aria-label="Memuat Neverending">
      <div className="space-y-2.5">
        <div className="h-4 w-28 rounded bg-black/10 dark:bg-white/10" />
        <div className="h-9 w-72 max-w-full rounded bg-black/10 dark:bg-white/10" />
        <div className="h-4 w-96 max-w-full rounded bg-black/10 dark:bg-white/10" />
      </div>
      <div
        className="h-48 rounded-2xl border p-6"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        <div className="h-5 w-48 rounded bg-black/10 dark:bg-white/10" />
        <div className="mt-4 h-4 w-full rounded bg-black/10 dark:bg-white/10" />
        <div className="mt-2 h-4 w-2/3 rounded bg-black/10 dark:bg-white/10" />
        <div className="mt-6 h-10 w-36 rounded-full bg-black/10 dark:bg-white/10" />
      </div>
    </div>
  );
}
