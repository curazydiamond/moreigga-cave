export function RouteFallback() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading deck">
      <div className="panel h-28 animate-pulse p-5">
        <div className="h-2 w-28 rounded bg-white/10" />
        <div className="mt-4 h-5 w-64 rounded bg-white/10" />
        <div className="mt-3 h-2 w-96 max-w-full rounded bg-white/5" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <div key={index} className="panel h-24 animate-pulse p-4">
            <div className="h-2 w-20 rounded bg-white/10" />
            <div className="mt-3 h-6 w-28 rounded bg-white/10" />
          </div>
        ))}
      </div>
      <div className="panel h-72 animate-pulse" />
    </div>
  )
}
