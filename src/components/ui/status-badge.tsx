import type { ReactNode } from 'react'
import { statusLabel } from '@/lib/constants'

/** Equipment condition badge (serviceable, for repair, ...). */
export function StatusBadge({ status }: { status: string }) {
  return <span className={`badge badge-${status}`}>{statusLabel(status)}</span>
}

/** Generic coloured pill for other states (overdue, low stock, on loan ...). */
export function Pill({
  tone = 'neutral',
  children,
}: {
  tone?: 'success' | 'warning' | 'orange' | 'danger' | 'info' | 'neutral'
  children: ReactNode
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}