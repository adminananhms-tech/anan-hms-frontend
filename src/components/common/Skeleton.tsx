import React from 'react';

/**
 * Modern, high-aesthetic shimmer skeleton components
 * Maintains full layout structure during data fetching without full-page blockers.
 */

export function SkeletonCard({ className = '' }: { className?: string }) {
  return (
    <div className={`glass-card p-6 space-y-4 animate-pulse ${className}`}>
      <div className="flex justify-between items-center">
        <div className="h-4 bg-surface-hover rounded-md w-1/3"></div>
        <div className="w-8 h-8 rounded-lg bg-surface-hover"></div>
      </div>
      <div className="h-8 bg-surface-hover rounded-md w-2/3"></div>
      <div className="h-3 bg-surface-hover rounded-md w-1/2"></div>
    </div>
  );
}

export function SkeletonStatsGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
      {Array.from({ length: count }).map((_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export function SkeletonTable({
  rows = 5,
  cols = 5,
  className = '',
}: {
  rows?: number;
  cols?: number;
  className?: string;
}) {
  return (
    <div className={`bg-surface border border-border rounded-2xl overflow-hidden shadow-sm animate-pulse ${className}`}>
      {/* Table Header Placeholder */}
      <div className="p-5 border-b border-border flex justify-between items-center">
        <div className="h-5 bg-surface-hover rounded-md w-48"></div>
        <div className="h-8 bg-surface-hover rounded-lg w-32"></div>
      </div>

      {/* Table Body Placeholder */}
      <div className="p-4 divide-y divide-border/60">
        {Array.from({ length: rows }).map((_, r) => (
          <div key={r} className="py-3.5 flex items-center justify-between gap-4">
            {Array.from({ length: cols }).map((_, c) => (
              <div
                key={c}
                className="h-4 bg-surface-hover rounded-md"
                style={{
                  width: `${c === 0 ? 30 : c === 1 ? 25 : c === cols - 1 ? 15 : 20}%`,
                }}
              ></div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function SkeletonPage() {
  return (
    <div className="space-y-8 animate-pulse">
      {/* Top Banner Placeholder */}
      <div className="p-6 glass-card rounded-2xl flex justify-between items-center">
        <div className="space-y-2 w-1/2">
          <div className="h-6 bg-surface-hover rounded-md w-64"></div>
          <div className="h-3 bg-surface-hover rounded-md w-96"></div>
        </div>
        <div className="h-10 bg-surface-hover rounded-xl w-32"></div>
      </div>

      {/* Stats Grid */}
      <SkeletonStatsGrid count={4} />

      {/* Main Table */}
      <SkeletonTable rows={6} cols={5} />
    </div>
  );
}
