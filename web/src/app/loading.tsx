export default function Loading() {
  return (
    <div className="space-y-6 py-4" aria-busy="true" aria-label="Memuat halaman">
      <div
        className="h-8 w-56 animate-pulse rounded-md"
        style={{ backgroundColor: "var(--dr-surface-soft)" }}
      />
      <div
        className="h-32 w-full animate-pulse rounded-lg border"
        style={{
          borderColor: "var(--dr-border)",
          backgroundColor: "var(--dr-surface)",
        }}
      />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div
          className="h-28 animate-pulse rounded-lg border"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
          }}
        />
        <div
          className="h-28 animate-pulse rounded-lg border"
          style={{
            borderColor: "var(--dr-border)",
            backgroundColor: "var(--dr-surface)",
          }}
        />
      </div>
    </div>
  );
}
