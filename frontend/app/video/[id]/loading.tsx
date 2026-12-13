export default function Loading() {
  return (
    <div className="mx-auto max-w-4xl animate-pulse space-y-4 px-4 py-8" role="status" aria-label="Loading">
      <div className="h-20 rounded-2xl bg-accent" />
      <div className="h-11 w-80 rounded-2xl bg-accent" />
      <div className="h-64 rounded-2xl bg-accent" />
    </div>
  );
}
