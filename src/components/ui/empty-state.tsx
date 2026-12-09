import { Icon, type IconName } from './icon'

export function EmptyState({ icon = 'package', title, hint }: { icon?: IconName; title: string; hint?: string }) {
  return (
    <div className="empty">
      <span className="empty-icon"><Icon name={icon} size={20} /></span>
      <div className="empty-title">{title}</div>
      {hint && <div className="empty-hint">{hint}</div>}
    </div>
  )
}