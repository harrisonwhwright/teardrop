'use client';

export function SkeletonLine({ className = '' }) {
  return <div className={`animate-pulse bg-slate-200 dark:bg-slate-700 rounded ${className}`} />;
}

export function SkeletonCard() {
  return (
    <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <div className="w-9 h-9 rounded-full animate-pulse bg-slate-200 dark:bg-slate-700" />
        <div className="flex-1 space-y-1.5">
          <SkeletonLine className="h-3 w-24" />
          <SkeletonLine className="h-2 w-16" />
        </div>
        <SkeletonLine className="h-4 w-20" />
      </div>
      <SkeletonLine className="h-3 w-full" />
      <SkeletonLine className="h-3 w-3/4" />
      <div className="flex gap-2 pt-2">
        <SkeletonLine className="h-7 w-16 rounded-full" />
        <SkeletonLine className="h-7 w-12 rounded-full" />
      </div>
    </div>
  );
}

export function FeedSkeleton() {
  return (
    <div className="space-y-3">
      <SkeletonCard />
      <SkeletonCard />
      <SkeletonCard />
    </div>
  );
}

export function ProfileSkeleton() {
  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <div className="w-16 h-16 rounded-full animate-pulse bg-slate-200 dark:bg-slate-700" />
        <div className="space-y-2">
          <SkeletonLine className="h-5 w-32" />
          <SkeletonLine className="h-3 w-24" />
          <SkeletonLine className="h-4 w-20" />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[1, 2, 3, 4].map(i => (
          <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700">
            <SkeletonLine className="h-6 w-8 mb-2" />
            <SkeletonLine className="h-7 w-12" />
            <SkeletonLine className="h-2 w-16 mt-1" />
          </div>
        ))}
      </div>
    </div>
  );
}

export function InsightsSkeleton() {
  return (
    <div className="space-y-5">
      <div className="grid grid-cols-3 gap-3">
        {[1, 2, 3].map(i => (
          <div key={i} className="bg-white dark:bg-slate-800 rounded-xl p-3 border border-slate-100 dark:border-slate-700 text-center">
            <SkeletonLine className="h-7 w-10 mx-auto" />
            <SkeletonLine className="h-2 w-14 mx-auto mt-2" />
          </div>
        ))}
      </div>
      {[1, 2].map(i => (
        <div key={i} className="bg-white dark:bg-slate-800 rounded-2xl p-4 border border-slate-100 dark:border-slate-700 space-y-3">
          <SkeletonLine className="h-4 w-32" />
          <SkeletonLine className="h-5 w-full" />
          <SkeletonLine className="h-5 w-3/4" />
          <SkeletonLine className="h-5 w-1/2" />
        </div>
      ))}
    </div>
  );
}
