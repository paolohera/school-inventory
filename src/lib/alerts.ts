import { NEEDS_ATTENTION } from './constants'

export const SOON_DAYS = 60
const DAY = 86_400_000
const iso = (d: Date) => d.toLocaleDateString('en-CA') // YYYY-MM-DD

/** Whole days from today until a YYYY-MM-DD date (negative = already past). */
export function daysUntil(date: string | null | undefined): number | null {
  if (!date) return null
  const target = new Date(`${date}T00:00:00`)
  const today = new Date()
  today.setHours(0, 0, 0, 0)
  return Math.round((target.getTime() - today.getTime()) / DAY)
}

/** Applies a named alert filter to a Supabase query (used by the list and the CSV export). */
export function applyAlert<T>(query: T, alert?: string | null): T {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const q = query as any
  const today = iso(new Date())
  const soon = iso(new Date(Date.now() + SOON_DAYS * DAY))
  switch (alert) {
    case 'low': return q.eq('is_low_stock', true)
    case 'out': return q.eq('quantity', 0)
    case 'expired': return q.lt('expiry_date', today)
    case 'expiring': return q.gte('expiry_date', today).lte('expiry_date', soon)
    case 'warranty_expired': return q.lt('warranty_until', today)
    case 'warranty_soon': return q.gte('warranty_until', today).lte('warranty_until', soon)
    case 'attention': return q.in('status', NEEDS_ATTENTION)
    default: return query
  }
}