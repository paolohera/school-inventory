import type { CSSProperties, ReactNode } from 'react'

/** A single shimmering placeholder bar. Always hidden from assistive technology. */
export function Skeleton({ width, height, radius, className, style }: {
  width?: number | string
  height?: number | string
  radius?: number | string
  className?: string
  style?: CSSProperties
}) {
  return (
    <span
      aria-hidden="true"
      className={`skeleton${className ? ` ${className}` : ''}`}
      style={{ width, height, borderRadius: radius, ...style }}
    />
  )
}

export function PageHeaderSkeleton() {
  return (
    <div className="page-header" aria-hidden="true">
      <div style={{ width: '100%', maxWidth: 360 }}>
        <Skeleton width="55%" height={26} />
        <Skeleton width="80%" height={13} style={{ marginTop: 9 }} />
      </div>
      <Skeleton width={132} height={40} radius={10} />
    </div>
  )
}

export function KpiSkeletonGrid({ count = 4 }: { count?: number }) {
  return (
    <div className="kpi-grid" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="card kpi">
          <div className="kpi-top">
            <Skeleton width={38} height={38} radius="50%" style={{ flex: 'none' }} />
            <Skeleton width="64%" height={13} />
          </div>
          <div className="kpi-foot">
            <Skeleton width={72} height={32} />
            <Skeleton width={44} height={12} />
          </div>
        </div>
      ))}
    </div>
  )
}

export function TableSkeleton({ rows = 8, cols = 5, toolbar = false }: { rows?: number; cols?: number; toolbar?: boolean }) {
  return (
    <div className="loading-block" aria-hidden="true">
      {toolbar && (
        <div className="card toolbar">
          <Skeleton width={280} height={40} radius={10} />
          <Skeleton width={150} height={40} radius={10} />
          <Skeleton width={90} height={40} radius={10} />
        </div>
      )}
      <div className="card table-card">
        <div className="skeleton-table" style={{ '--skeleton-cols': cols } as CSSProperties}>
          <div className="skeleton-table-row skeleton-table-head">
            {Array.from({ length: cols }, (_, i) => <Skeleton key={i} height={11} width={i === 0 ? '70%' : '55%'} />)}
          </div>
          {Array.from({ length: rows }, (_, r) => (
            <div className="skeleton-table-row" key={r}>
              {Array.from({ length: cols }, (_, c) => (
                <Skeleton key={c} height={13} width={`${45 + ((r + c) % 4) * 15}%`} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

export function FormSkeleton({ fields = 8, columns = 2 }: { fields?: number; columns?: number }) {
  return (
    <div className="card form" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}>
      {Array.from({ length: fields }, (_, i) => (
        <div key={i} style={{ display: 'grid', gap: 7 }}>
          <Skeleton width="35%" height={11} />
          <Skeleton width="100%" height={40} radius={10} />
        </div>
      ))}
      <div className="wide" style={{ display: 'flex', gap: 8 }}>
        <Skeleton width={128} height={40} radius={10} />
        <Skeleton width={96} height={40} radius={10} />
      </div>
    </div>
  )
}

export function PanelSkeleton({ height = 220, lines = 4 }: { height?: number; lines?: number }) {
  return (
    <div className="card" aria-hidden="true">
      <Skeleton width="42%" height={17} />
      <Skeleton width="100%" height={height} radius={12} style={{ marginTop: 16 }} />
      <div style={{ display: 'grid', gap: 9, marginTop: 14 }}>
        {Array.from({ length: lines }, (_, i) => <Skeleton key={i} width={`${82 - i * 9}%`} height={12} />)}
      </div>
    </div>
  )
}

/** Shared wrapper: announces a single loading state for the whole route skeleton. */
export function LoadingRegion({ children, label = 'Loading page…' }: { children: ReactNode; label?: string }) {
  return (
    <div className="loading-page" aria-busy="true" aria-live="polite">
      <span className="sr-only">{label}</span>
      {children}
    </div>
  )
}
