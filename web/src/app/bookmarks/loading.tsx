export default function RouteLoading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4 py-6">
      <div className="h-7 w-48 rounded-lg" style={{ backgroundColor: "var(--dr-border)" }} />
      <div className="h-4 w-72 rounded" style={{ backgroundColor: "var(--dr-border)" }} />
      <div className="space-y-3 pt-2">
        <div className="h-24 rounded-2xl" style={{ backgroundColor: "var(--dr-surface)" }} />
        <div className="h-24 rounded-2xl" style={{ backgroundColor: "var(--dr-surface)" }} />
        <div className="h-24 rounded-2xl" style={{ backgroundColor: "var(--dr-surface)" }} />
      </div>
    </div>
  );
}
