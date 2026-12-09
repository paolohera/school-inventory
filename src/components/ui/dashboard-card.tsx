import Link from 'next/link'
import type { ReactNode } from 'react'

export function DashboardCard({
  title,
  action,
  className,
  children,
}: {
  title: string
  action?: { label: string; href: string }
  className?: string
  children: ReactNode
}) {
  return (
    <section className={`card dash-card${className ? ` ${className}` : ''}`}>
      <div className="card-head">
        <h2>{title}</h2>
        {action && <Link href={action.href} className="card-link">{action.label} →</Link>}
      </div>
      {children}
    </section>
  )
}