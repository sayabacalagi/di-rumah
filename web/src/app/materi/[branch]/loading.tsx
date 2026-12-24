export default function MateriLoading() {
  return (
    <main className="mx-auto max-w-6xl space-y-8 px-6 py-10">
      <div
        className="flex flex-wrap items-center justify-between gap-4 pb-5"
        style={{ borderBottom: "1px solid var(--dr-border)" }}
      >
        <div className="flex flex-wrap gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="h-9 w-28 animate-pulse rounded-full"
              style={{ backgroundColor: "var(--dr-surface-soft)" }}
            />
          ))}
        </div>
        <div
          className="h-10 w-full animate-pulse rounded-full sm:w-72"
          style={{ backgroundColor: "var(--dr-surface-soft)" }}
        />
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div
            key={i}
            className="flex min-h-[124px] animate-pulse flex-col justify-between p-6"
            style={{
              borderRadius: "var(--dr-radius-card)",
              backgroundColor: "var(--dr-surface)",
              border: "1px solid var(--dr-border)",
            }}
          >
            <div className="flex items-center justify-between">
              <div className="h-3 w-6 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
              <div className="h-8 w-8 rounded-full" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
            </div>
            <div className="mt-5 h-6 w-3/4 rounded" style={{ backgroundColor: "var(--dr-surface-soft)" }} />
          </div>
        ))}
      </section>
    </main>
  );
}
