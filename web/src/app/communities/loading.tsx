export default function CommunitiesLoading() {
  return (
    <div
      className="mx-auto max-w-5xl space-y-6 pb-8 pt-2 sm:pt-4"
      aria-busy="true"
      aria-label="Memuat komunitas"
    >
      {/* Skeleton Kotak Boards */}
      <div
        className="overflow-hidden rounded-lg border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <div
          className="flex items-center justify-between gap-2 px-4 py-2.5"
          style={{ backgroundColor: "var(--dr-forest)" }}
        >
          <div className="h-4 w-20 animate-pulse rounded bg-white/25" />
          <div className="flex items-center gap-2">
            <div className="h-6 w-36 animate-pulse rounded bg-white/20 sm:w-44" />
            <div className="h-6 w-28 animate-pulse rounded bg-white/20" />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-x-7 gap-y-6 p-5 sm:grid-cols-3 md:grid-cols-4">
          {Array.from({ length: 4 }).map((_, colIdx) => (
            <div key={colIdx} className="space-y-2.5">
              <div
                className="h-4 w-24 animate-pulse rounded border-b pb-1"
                style={{
                  borderColor: "var(--dr-divider)",
                  backgroundColor: "var(--dr-surface-soft)",
                }}
              />
              <div className="space-y-1.5">
                {Array.from({ length: colIdx === 3 ? 2 : 3 }).map((__, rowIdx) => (
                  <div
                    key={rowIdx}
                    className="h-4 w-32 animate-pulse rounded"
                    style={{ backgroundColor: "var(--dr-surface-soft)" }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Skeleton Kotak Thread Populer */}
      <div
        className="overflow-hidden rounded-lg border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-2.5"
          style={{
            backgroundColor: "var(--dr-surface-soft)",
            borderBottom: "1px solid var(--dr-divider)",
          }}
        >
          <div
            className="h-4 w-28 animate-pulse rounded"
            style={{ backgroundColor: "var(--dr-border)" }}
          />
          <div
            className="h-3.5 w-20 animate-pulse rounded"
            style={{ backgroundColor: "var(--dr-border)" }}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div
              key={i}
              className="space-y-2.5 rounded border p-3"
              style={{
                borderColor: "var(--dr-divider)",
                backgroundColor: "var(--dr-paper)",
              }}
            >
              <div
                className="mx-auto h-3.5 w-24 animate-pulse rounded"
                style={{ backgroundColor: "var(--dr-surface-soft)" }}
              />
              <div
                className="space-y-1.5 rounded border p-2.5"
                style={{
                  borderColor: "var(--dr-divider)",
                  backgroundColor: "var(--dr-surface)",
                }}
              >
                <div
                  className="h-3 w-full animate-pulse rounded"
                  style={{ backgroundColor: "var(--dr-surface-soft)" }}
                />
                <div
                  className="h-3 w-4/5 animate-pulse rounded"
                  style={{ backgroundColor: "var(--dr-surface-soft)" }}
                />
              </div>
              <div className="flex items-center justify-between pt-0.5">
                <div
                  className="h-3 w-14 animate-pulse rounded"
                  style={{ backgroundColor: "var(--dr-surface-soft)" }}
                />
                <div
                  className="h-3 w-16 animate-pulse rounded"
                  style={{ backgroundColor: "var(--dr-surface-soft)" }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
