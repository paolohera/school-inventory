import { AnimatedNumber } from './animated-number'
import { EmptyState } from './empty-state'

export function BarList({ rows, empty = 'Nothing to show yet.' }: { rows: [string, number][]; empty?: string }) {
  if (rows.length === 0) return <EmptyState title={empty} />
  const max = Math.max(...rows.map((r) => r[1]), 1)
  return (
    <div className="bars">
      {rows.map(([label, value]) => (
        <div key={label} className="bar-row">
          <div className="bar-label">{label}</div>
          <div className="bar-track">
            <div className="bar-fill" style={{ width: `${Math.max((value / max) * 100, 9)}%` }}>
              <span className="bar-val"><AnimatedNumber value={value} id={`bar-${label}`} /></span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}