export default function Loading() {
  return (
    <div className="mx-auto max-w-5xl animate-pulse space-y-6 px-4 py-8" role="status" aria-label="Loading">
      <div className="h-10 w-2/3 rounded-lg bg-accent" />
      <div className="h-16 rounded-2xl bg-accent" />
      <div className="grid gap-3 sm:grid-cols-3"><div className="h-20 rounded-2xl bg-accent" /><div className="h-20 rounded-2xl bg-accent sm:col-span-2" /></div>
      <div className="grid gap-4 sm:grid-cols-3">{[0, 1, 2].map((i) => <div key={i} className="h-48 rounded-2xl bg-accent" />)}</div>
    </div>
  );
}
