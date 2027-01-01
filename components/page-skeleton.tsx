export function PageSkeleton() {
  return (
    <div className="animate-pulse space-y-4 p-6">
      <div className="h-8 w-48 rounded-lg bg-ulo-line/70" />
      <div className="h-28 rounded-2xl bg-ulo-card" />
      <div className="grid gap-4 md:grid-cols-3">
        <div className="h-36 rounded-2xl bg-ulo-card" />
        <div className="h-36 rounded-2xl bg-ulo-card" />
        <div className="h-36 rounded-2xl bg-ulo-card" />
      </div>
    </div>
  );
}
