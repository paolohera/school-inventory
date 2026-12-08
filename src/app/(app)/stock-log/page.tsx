import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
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

  return (
    <>
      <h1>Stock log</h1>
      <p className="sub">Every item received, issued or recounted. Showing the latest {rows.length}.</p>

      {isAdmin && (
        <div className="row">
          <Link className={`btn${active ? ' ghost' : ''}`} href="/stock-log">All</Link>
          {departments.map((d) => (
            <Link key={d.id} className={`btn${active?.id === d.id ? '' : ' ghost'}`} href={`/stock-log?dept=${d.id}`}>{d.name}</Link>
          ))}
        </div>
      )}

      <form className="row" method="get">
        {active && <input type="hidden" name="dept" value={active.id} />}
        <select name="kind" defaultValue={sp.kind ?? ''}>
          <option value="">All movements</option>
          {Object.entries(KIND).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>
        <label className="inline muted">From <input type="date" name="from" defaultValue={sp.from} /></label>
        <label className="inline muted">To <input type="date" name="to" defaultValue={sp.to} /></label>
        <button type="submit">Filter</button>
      </form>

      <div className="card scroll" style={{ padding: 0 }}>
        <table>
          <thead><tr><th>When</th><th>Item</th><th>Type</th><th>Qty</th><th>Balance</th><th>Person</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {rows.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.created_at).toLocaleString('en-PH')}</td>
                <td>
                  <Link href={`/equipment/${m.equipment_id}/stock`}>{m.equipment?.name}</Link>
                  {m.equipment?.description && <div className="muted">{m.equipment.description}</div>}
                </td>
                <td>{KIND[m.kind]}</td>
                <td style={{ color: m.quantity < 0 || m.kind === 'issued' ? 'var(--bad)' : 'var(--ok)' }}>
                  {m.kind === 'issued' ? '−' : m.quantity > 0 ? '+' : ''}{Math.abs(m.quantity) || 0} {m.equipment?.unit}
                </td>
                <td>{m.balance_after}</td>
                <td>{m.person}</td>
                <td>{m.reason}</td>
                <td>{m.user_name}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={8} className="muted">No stock movements yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}