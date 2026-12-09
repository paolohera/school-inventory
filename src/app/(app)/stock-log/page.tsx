import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs } from '@/components/ui/tabs'
import { TableCard } from '@/components/ui/table-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Pill } from '@/components/ui/status-badge'
import type { Department, StockMovement } from '@/lib/types'

export const metadata = { title: 'Stock log' }

const KIND: Record<string, string> = { received: 'Received', issued: 'Issued', adjustment: 'Count adjustment' }
type SP = { dept?: string; kind?: string; from?: string; to?: string }

export default async function StockLog({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'

  const { data: deptRows } = await supabase.from('departments').select('id, name, code, description').order('name')
  const departments = (deptRows ?? []) as Department[]
  const active = isAdmin ? (departments.find((d) => d.id === sp.dept) ?? null) : null

  // RLS limits staff to their own department.
  let query = supabase
    .from('stock_movements')
    .select('*, equipment:equipment(name, description, unit)')
    .order('created_at', { ascending: false })
    .limit(300)
  if (active) query = query.eq('department_id', active.id)
  if (sp.kind) query = query.eq('kind', sp.kind)
  if (sp.from) query = query.gte('created_at', `${sp.from}T00:00:00`)
  if (sp.to) query = query.lte('created_at', `${sp.to}T23:59:59`)
  const { data } = await query
  const rows = (data ?? []) as StockMovement[]

  const KIND_TONE = { received: 'success', issued: 'info', adjustment: 'neutral' } as const

  return (
    <>
      <PageHeader title="Stock log" description={`Every item received, issued or recounted. Showing the latest ${rows.length}.`} />

      {isAdmin && (
        <Tabs
          items={[
            { label: 'All departments', href: '/stock-log', active: !active },
            ...departments.map((d) => ({ label: d.name, href: `/stock-log?dept=${d.id}`, active: active?.id === d.id })),
          ]}
        />
      )}

      <form className="card toolbar" method="get">
        {active && <input type="hidden" name="dept" value={active.id} />}
        <select name="kind" defaultValue={sp.kind ?? ''} aria-label="Movement type">
          <option value="">All movements</option>
          {Object.entries(KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="field-inline">From <input type="date" name="from" defaultValue={sp.from} /></label>
        <label className="field-inline">To <input type="date" name="to" defaultValue={sp.to} /></label>
        <button type="submit">Filter</button>
        {(sp.kind || sp.from || sp.to) && <Link className="btn ghost" href={active ? `/stock-log?dept=${active.id}` : '/stock-log'}>Clear</Link>}
      </form>

      <TableCard>
        <table>
          <thead><tr><th>When</th><th>Item</th><th>Type</th><th>Qty</th><th>Balance</th><th>Person</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.created_at).toLocaleString('en-PH')}</td>
                <td>
                  <Link href={`/equipment/${m.equipment_id}/stock`}><strong>{m.equipment?.name}</strong></Link>
                  {m.equipment?.description && <div className="sub-line">{m.equipment.description}</div>}
                </td>
                <td><Pill tone={KIND_TONE[m.kind]}>{KIND[m.kind]}</Pill></td>
                <td style={{ color: m.quantity < 0 || m.kind === 'issued' ? 'var(--bad)' : 'var(--ok)', fontWeight: 600 }}>
                  {m.kind === 'issued' || m.quantity < 0 ? '−' : m.quantity > 0 ? '+' : ''}{Math.abs(m.quantity)} {m.equipment?.unit}
                </td>
                <td>{m.balance_after}</td>
                <td>{m.person}</td>
                <td>{m.reason}</td>
                <td>{m.user_name}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <EmptyState icon="clipboard" title="No stock movements yet" hint="Issuing or receiving an item will show up here." />}
      </TableCard>
    </>
  )
}