export function SkeletonBlock({ className = "" }: { className?: string }) {
  return <div className={`animate-pulse bg-slate-200/80 rounded-xl ${className}`} />;
}

export function QuizSkeleton() {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between">
        <SkeletonBlock className="h-4 w-32" />
        <SkeletonBlock className="h-4 w-24" />
      </div>
      <SkeletonBlock className="h-2 w-full" />
      <div className="space-y-3 pt-2">
        <SkeletonBlock className="h-6 w-11/12" />
        <SkeletonBlock className="h-6 w-3/4" />
      </div>
      <div className="space-y-3 pt-2">
        <SkeletonBlock className="h-14 w-full" />
        <SkeletonBlock className="h-14 w-full" />
        <SkeletonBlock className="h-14 w-full" />
        <SkeletonBlock className="h-14 w-full" />
      </div>
    </div>
  );
}

export function StudyPlanSkeleton() {
  return (
    <div className="space-y-4">
      {[1, 2, 3, 4].map((n) => (
        <div key={n} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-4 w-24" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
          <SkeletonBlock className="h-5 w-2/3" />
          <SkeletonBlock className="h-4 w-full" />
          <SkeletonBlock className="h-4 w-5/6" />
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 4 }: { rows?: number; cols?: number }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden shadow-xs">
      <div className="p-4 border-b border-slate-100 flex items-center justify-between gap-4">
        <SkeletonBlock className="h-4 w-36" />
        <SkeletonBlock className="h-4 w-24" />
      </div>
      <div className="p-4 space-y-3.5">
        <div className="grid grid-cols-4 gap-4 pb-2 border-b border-slate-100">
          {Array.from({ length: cols }).map((_, i) => (
            <SkeletonBlock key={i} className="h-3.5 w-4/5" />
          ))}
        </div>
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="grid grid-cols-4 gap-4 py-2 border-b border-slate-50 last:border-0 items-center">
            {Array.from({ length: cols }).map((_, c) => (
              <SkeletonBlock key={c} className={`h-4 ${c === 0 ? "w-5/6" : c === 1 ? "w-2/3" : "w-1/2"}`} />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function CardSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="bg-white border border-slate-200 rounded-2xl p-5 space-y-3 shadow-xs">
          <div className="flex items-center justify-between">
            <SkeletonBlock className="h-3.5 w-28" />
            <SkeletonBlock className="w-8 h-8 rounded-lg" />
          </div>
          <SkeletonBlock className="h-7 w-20" />
          <SkeletonBlock className="h-3 w-32" />
        </div>
      ))}
    </div>
  );
}

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Top Banner Skeleton */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="space-y-2 flex-1">
            <SkeletonBlock className="h-4 w-40" />
            <SkeletonBlock className="h-7 w-72" />
            <SkeletonBlock className="h-4 w-96 max-w-full" />
          </div>
          <SkeletonBlock className="w-12 h-12 rounded-2xl shrink-0" />
        </div>
        <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
          <SkeletonBlock className="h-2 flex-1 max-w-sm" />
          <SkeletonBlock className="h-8 w-28 rounded-xl" />
        </div>
      </div>

      {/* Metrics Strip */}
      <CardSkeleton count={4} />

      {/* Modules Skeleton */}
      <StudyPlanSkeleton />
    </div>
  );
}

export function ProgressSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <SkeletonBlock className="h-6 w-64" />
        <SkeletonBlock className="h-4 w-96 max-w-full" />
      </div>

      {/* 4 Stat Cards */}
      <CardSkeleton count={4} />

      {/* Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <SkeletonBlock className="h-5 w-44" />
          <SkeletonBlock className="h-56 w-full rounded-xl" />
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <SkeletonBlock className="h-5 w-44" />
          <SkeletonBlock className="h-56 w-full rounded-xl" />
        </div>
      </div>

      {/* History Table */}
      <TableSkeleton rows={5} cols={4} />
    </div>
  );
}

export function AdminOverviewSkeleton() {
  return (
    <div className="space-y-6">
      {/* 4 Metric Cards */}
      <CardSkeleton count={4} />

      {/* 2 Analytics Panels */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <SkeletonBlock className="h-5 w-48" />
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <SkeletonBlock className="h-3.5 w-32" />
                  <SkeletonBlock className="h-3.5 w-12" />
                </div>
                <SkeletonBlock className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-4">
          <SkeletonBlock className="h-5 w-48" />
          <div className="space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex justify-between">
                  <SkeletonBlock className="h-3.5 w-32" />
                  <SkeletonBlock className="h-3.5 w-12" />
                </div>
                <SkeletonBlock className="h-2 w-full rounded-full" />
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Database Performance Card */}
      <div className="bg-white border border-slate-200 rounded-2xl p-6 space-y-3">
        <SkeletonBlock className="h-5 w-52" />
        <SkeletonBlock className="h-4 w-3/4" />
      </div>
    </div>
  );
}
