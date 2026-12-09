import { DashboardCard } from '@/components/ui/dashboard-card'
import { EmptyState } from '@/components/ui/empty-state'

export type Log = { id: number; equipment_name: string | null; user_name: string | null; action: string; created_at: string }

const initials = (name: string) =>
  name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]?.toUpperCase()).join('') || '?'

function ago(iso: string) {
  const mins = Math.floor((Date.now() - new Date(iso).getTime()) / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins} min ago`
  const hrs = Math.floor(mins / 60)
  if (hrs < 24) return `${hrs} h ago`
  const days = Math.floor(hrs / 24)
  if (days < 7) return `${days} d ago`
  return new Date(iso).toLocaleDateString('en-PH', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function ActivityCard({ logs }: { logs: Log[] }) {
  return (
    <DashboardCard title="Recent activity">
      {logs.length === 0 ? (
        <EmptyState icon="clock" title="No activity yet" hint="Changes to items, stock and loans will show up here." />
      ) : (
        <ul className="list activity">
          {logs.map((a) => (
            <li key={a.id}>
              <span className="avatar sm">{initials(a.user_name || 'Someone')}</span>
              <div className="activity-text">
                <strong>{a.user_name || 'Someone'}</strong> {a.action} <strong>{a.equipment_name}</strong>
              </div>
              <time className="activity-time" dateTime={a.created_at} title={new Date(a.created_at).toLocaleString('en-PH')}>
                {ago(a.created_at)}
              </time>
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}