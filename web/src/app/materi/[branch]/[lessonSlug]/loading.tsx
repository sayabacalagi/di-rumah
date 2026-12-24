export default function LessonLoading() {
  return (
    <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <div className="h-4 w-48 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      <div className="space-y-3">
        <div className="h-9 w-3/4 animate-pulse rounded-lg" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
        <div className="h-4 w-1/3 animate-pulse rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
      </div>
      <div
        className="space-y-4 rounded-2xl border p-6"
        style={{ borderColor: "var(--dr-border)", backgroundColor: "var(--dr-surface)" }}
      >
        {[1, 2, 3, 4, 5].map((i) => (
          <div
            key={i}
            className="h-4 animate-pulse rounded"
            style={{
              width: i === 5 ? "65%" : "100%",
              backgroundColor: "var(--dr-surface-soft)",
            }}
          />
        ))}
      </div>
    </main>
  );
}
