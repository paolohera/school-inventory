import type { ReactNode } from 'react'
import { Icon, type IconName } from './icon'

export function EmptyState({
  icon = 'package',
  title,
  hint,
  action,
}: {
  icon?: IconName
  title: string
  hint?: string
  /** Optional next step, e.g. a "Clear filters" or "Add item" link. */
  action?: ReactNode
}) {
  return (
    <div className="empty">
      <span className="empty-icon" aria-hidden="true"><Icon name={icon} size={20} /></span>
      <div className="empty-title">{title}</div>
      {hint && <div className="empty-hint">{hint}</div>}
      {action && <div className="empty-actions">{action}</div>}
    </div>
  )
}
