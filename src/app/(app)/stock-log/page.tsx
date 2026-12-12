import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs } from '@/components/ui/tabs'
import { SearchField } from '@/components/ui/search-field'
import { TableCard } from '@/components/ui/table-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Pill } from '@/components/ui/status-badge'
import type { Department, StockMovement } from '@/lib/types'

export const metadata = { title: 'Stock log' }

const KIND: Record<string, string> = { received: 'Received', issued: 'Issued', adjustment: 'Count adjustment' }
type SP = { dept?: string; kind?: string; from?: string; to?: string; q?: string }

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
  const q = sp.q?.trim().toLowerCase() ?? ''
  const filteredRows = q
    ? rows.filter((m) =>
        `${m.equipment?.name ?? ''} ${m.equipment?.description ?? ''} ${m.person ?? ''} ${m.reason ?? ''} ${m.user_name ?? ''}`
          .toLowerCase()
          .includes(q),
      )
    : rows
  const clearHref = active ? `/stock-log?dept=${active.id}` : '/stock-log'
  const filtered = !!(sp.q || sp.kind || sp.from || sp.to)
  const tabHref = (deptId?: string) => {
    const u = new URLSearchParams()
    if (deptId) u.set('dept', deptId)
    for (const [key, value] of Object.entries({ kind: sp.kind, from: sp.from, to: sp.to, q: sp.q })) {
      if (value) u.set(key, value)
    }
    const qs = u.toString()
    return qs ? `/stock-log?${qs}` : '/stock-log'
  }

  const KIND_TONE = { received: 'success', issued: 'info', adjustment: 'neutral' } as const

  return (
    <>
      <PageHeader
        title="Stock log"
        description={`Every item received, issued or recounted. Showing ${filteredRows.length.toLocaleString('en-US')}${filtered ? ' matching' : ''} of the latest ${rows.length.toLocaleString('en-US')}.`}
      />

      {isAdmin && (
        <Tabs
          label="Departments"
          items={[
            { label: 'All departments', href: tabHref(), active: !active },
            ...departments.map((d) => ({ label: d.name, href: tabHref(d.id), active: active?.id === d.id })),
          ]}
        />
      )}

      <form className="card toolbar" method="get">
        {active && <input type="hidden" name="dept" value={active.id} />}
        <SearchField name="q" defaultValue={sp.q} placeholder="Search item, person or reason" />
        <select name="kind" defaultValue={sp.kind ?? ''} aria-label="Movement type">
          <option value="">All movements</option>
          {Object.entries(KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="field-inline">From <input type="date" name="from" defaultValue={sp.from} /></label>
        <label className="field-inline">To <input type="date" name="to" defaultValue={sp.to} /></label>
        <button type="submit">Filter</button>
        {filtered && <Link className="btn ghost" href={clearHref}>Clear</Link>}
      </form>

      <TableCard>
        <table>
          <caption className="sr-only">Stock movements</caption>
          <thead><tr><th>When</th><th>Item</th><th>Type</th><th>Qty</th><th>Balance</th><th>Person</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {filteredRows.map((m) => (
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
        {filteredRows.length === 0 && (
          <EmptyState
            icon="clipboard"
            title={q ? 'No movements match your search' : filtered ? 'No movements match these filters' : 'No stock movements yet'}
            hint={
              q
                ? 'Try a different search or clear it.'
                : filtered
                  ? 'Try a wider date range or clear the filters.'
                  : 'Issuing or receiving an item will show up here.'
            }
            action={filtered ? <Link className="btn ghost" href={clearHref}>Clear filters</Link> : undefined}
          />
        )}
      </TableCard>
    </>
  )
}