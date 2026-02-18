'use client';

export function SkeletonPulse({ className = '' }: { className?: string }) {
  return <div className={`animate-pulse bg-muted rounded ${className}`} />;
}

export default function DashboardSkeleton() {
  return (
    <div className="min-h-screen bg-background">
      {/* Header skeleton */}
      <header className="bg-card border-b border-border sticky top-0 z-40 shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center justify-between">
            <div>
              <SkeletonPulse className="h-7 w-80 mb-2" />
              <SkeletonPulse className="h-4 w-48" />
            </div>
            <div className="flex items-center gap-2">
              <SkeletonPulse className="h-9 w-40 rounded-md" />
              <SkeletonPulse className="h-9 w-9 rounded-md" />
              <SkeletonPulse className="h-9 w-32 rounded-md" />
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-4 py-8">
        {/* KPI skeleton - "Outcome KPIs" row */}
        <div className="mb-4">
          <SkeletonPulse className="h-4 w-32 mb-3" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
            {[1, 2, 3].map(i => (
              <div key={i} className="bg-card border border-border rounded-lg p-5">
                <SkeletonPulse className="h-10 w-10 rounded-lg mb-3" />
                <SkeletonPulse className="h-7 w-20 mb-2" />
                <SkeletonPulse className="h-4 w-36" />
              </div>
            ))}
          </div>
        </div>

        {/* KPI skeleton - "Execution KPIs" row */}
        <div className="mb-8">
          <SkeletonPulse className="h-4 w-36 mb-3" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="bg-card border border-border rounded-lg p-5">
                <SkeletonPulse className="h-10 w-10 rounded-lg mb-3" />
                <SkeletonPulse className="h-7 w-16 mb-2" />
                <SkeletonPulse className="h-4 w-24" />
              </div>
            ))}
          </div>
        </div>

        {/* Filters skeleton */}
        <div className="bg-card border border-border rounded-lg p-6 mb-8">
          <SkeletonPulse className="h-5 w-16 mb-4" />
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3].map(i => (
              <div key={i}>
                <SkeletonPulse className="h-4 w-24 mb-2" />
                <SkeletonPulse className="h-10 w-full rounded-md" />
              </div>
            ))}
          </div>
        </div>

        {/* Charts skeleton */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="bg-card border border-border rounded-lg p-6">
              <SkeletonPulse className="h-5 w-40 mb-4" />
              <SkeletonPulse className="h-64 w-full rounded" />
            </div>
          ))}
        </div>

        {/* Table skeleton */}
        <div className="bg-card border border-border rounded-lg">
          <div className="p-6 border-b border-border">
            <SkeletonPulse className="h-5 w-32 mb-2" />
            <SkeletonPulse className="h-4 w-48" />
          </div>
          <div className="p-4">
            {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
              <div key={i} className="flex items-center gap-4 py-3 border-b border-border last:border-0">
                <SkeletonPulse className="h-4 w-4" />
                <SkeletonPulse className="h-5 w-48" />
                <SkeletonPulse className="h-4 w-24" />
                <div className="flex-1">
                  <SkeletonPulse className="h-2.5 w-full rounded-full" />
                </div>
                <SkeletonPulse className="h-4 w-12" />
                <SkeletonPulse className="h-6 w-16 rounded-full" />
                <SkeletonPulse className="h-4 w-8" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Loading indicator overlay */}
      <div className="fixed bottom-6 right-6 bg-card/90 backdrop-blur border border-border rounded-lg shadow-lg p-4 flex items-center gap-3 z-50">
        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin" />
        <div>
          <p className="text-sm font-medium text-foreground">Loading BEmONC6 Dashboard...</p>
          <p className="text-xs text-muted-foreground">Fetching data from Google Sheet</p>
        </div>
      </div>
    </div>
  );
}
