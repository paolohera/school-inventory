import Link from 'next/link'
import { Icon, type IconName } from './icon'
import { AnimatedNumber } from './animated-number'

export function StatCard({
  label,
  value,
  icon,
  href,
  tone,
}: {
  label: string
  value: number | string
  icon: IconName
  href?: string
  tone?: 'warn' | 'bad' | 'info'
}) {
  const body = (
    <>
      <div className="kpi-top">
        <span className={`kpi-chip${tone ? ` ${tone}` : ''}`}><Icon name={icon} size={18} /></span>
        <span className="kpi-label">{label}</span>
      </div>
      <div className="kpi-foot">
        <span className="kpi-value">
          {typeof value === 'number' ? <AnimatedNumber value={value} id={`stat-${label}`} /> : value}
        </span>
        {href && <span className="kpi-hint">View →</span>}
      </div>
    </>
  )
  return href ? <Link href={href} className="card kpi">{body}</Link> : <div className="card kpi">{body}</div>
}
