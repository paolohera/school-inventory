import type { ReactNode } from 'react'
import { Icon, type IconName } from './icon'

export function StateMessage({
  icon = 'alert',
  title,
  description,
  actions,
  tone = 'neutral',
  role = 'status',
}: {
  icon?: IconName
  title: string
  description?: ReactNode
  actions?: ReactNode
  tone?: 'neutral' | 'danger' | 'warning'
  role?: 'alert' | 'status'
}) {
  return (
    <div className="state-page">
      <section className={`card state-message${tone === 'neutral' ? '' : ` ${tone}`}`} role={role}>
        <span className="state-icon" aria-hidden="true">
          <Icon name={icon} size={26} />
        </span>
        <h1>{title}</h1>
        {description && <p className="state-description">{description}</p>}
        {actions && <div className="state-actions">{actions}</div>}
      </section>
    </div>
  )
}
