import React from 'react';
import { cx } from '../../lib/hooks';

export const SkeletonBlock: React.FC<{
  className?: string;
  style?: React.CSSProperties;
}> = ({ className, style }) => (
  <div
    aria-hidden="true"
    style={style}
    className={cx('skeleton-shimmer rounded-[var(--radius-sm)]', className)}
  />
);

export const SkeletonCardGrid: React.FC<{
  count?: number;
  columnsClassName?: string;
  aspectClassName?: string;
}> = ({
  count = 6,
  columnsClassName = 'grid gap-6 sm:grid-cols-2 lg:grid-cols-3',
  aspectClassName = 'aspect-[4/3]',
}) => (
  <div className={columnsClassName} aria-busy="true" aria-label="Loading content">
    {Array.from({ length: count }).map((_, idx) => (
      <div
        key={idx}
        className="overflow-hidden rounded-[var(--radius-card)] border border-latte bg-white p-0 shadow-[var(--shadow-card)]"
      >
        <div className={cx('skeleton-shimmer w-full', aspectClassName)} />
        <div className="space-y-3 p-5">
          <div className="flex items-center justify-between gap-3">
            <SkeletonBlock className="h-5 w-3/5" />
            <SkeletonBlock className="h-5 w-16 rounded-full" />
          </div>
          <SkeletonBlock className="h-3.5 w-full" />
          <SkeletonBlock className="h-3.5 w-4/5" />
        </div>
      </div>
    ))}
  </div>
);

export const SkeletonDocument: React.FC = () => (
  <div className="space-y-4 py-2" aria-busy="true" aria-label="Loading document">
    <SkeletonBlock className="h-7 w-56" />
    <SkeletonBlock className="h-4 w-full" />
    <SkeletonBlock className="h-4 w-11/12" />
    <SkeletonBlock className="h-4 w-4/5" />
    <SkeletonBlock className="mt-6 h-6 w-44" />
    <SkeletonBlock className="h-4 w-full" />
    <SkeletonBlock className="h-4 w-10/12" />
    <SkeletonBlock className="h-4 w-9/12" />
  </div>
);

export const PageSuspenseFallback: React.FC<{ isAdmin?: boolean }> = ({ isAdmin = false }) => {
  if (isAdmin) {
    return (
      <div
        style={{
          minHeight: '100vh',
          backgroundColor: '#FCFCFD',
          padding: '20px 24px',
        }}
        aria-busy="true"
        aria-label="Loading Admin Portal"
      >
        <div
          style={{
            height: 52,
            borderRadius: 10,
            marginBottom: 24,
          }}
          className="admin-skeleton"
        />
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: 16, marginBottom: 24 }}>
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="admin-skeleton" style={{ height: 112, borderRadius: 10 }} />
          ))}
        </div>
        <div className="admin-skeleton" style={{ height: 300, borderRadius: 10 }} />
      </div>
    );
  }

  return (
    <div className="min-h-[70vh] bg-cream py-24" aria-busy="true" aria-label="Loading page">
      <div className="container-page space-y-8">
        <div className="space-y-3">
          <SkeletonBlock className="h-5 w-32 rounded-full" />
          <SkeletonBlock className="h-11 w-72 sm:w-96" />
          <SkeletonBlock className="h-4 w-full max-w-[520px]" />
        </div>
        <SkeletonCardGrid count={3} />
      </div>
    </div>
  );
};
