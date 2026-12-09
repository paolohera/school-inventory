import Link from 'next/link'
import { notFound } from 'next/navigation'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { daysUntil } from '@/lib/alerts'
import { recordStock } from './actions'
import type { Equipment, StockMovement } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'

export const metadata = { title: 'Stock' }

const KIND_LABEL: Record<string, string> = { received: 'Received', issued: 'Issued', adjustment: 'Count adjustment' }

export default async function StockPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ msg?: string; error?: string }>
}) {
  const [{ id }, { msg, error }] = await Promise.all([params, searchParams])
  await requireProfile()
  const supabase = await createClient()

  const { data: item } = await supabase.from('equipment').select('*').eq('id', id).maybeSingle()
  if (!item) notFound()
  const e = item as Equipment
  const { data: moves } = await supabase
    .from('stock_movements')
    .select('*')
    .eq('equipment_id', id)
    .order('created_at', { ascending: false })
    .limit(50)
  const history = (moves ?? []) as StockMovement[]

  const days = daysUntil(e.expiry_date)
  const state = e.quantity === 0 ? 'Out of stock' : e.is_low_stock ? 'Low stock' : 'OK'

  return (
    <>
      <PageHeader
        title={e.name}
        description={[e.item_type, e.description].filter(Boolean).join(' · ') || undefined}
        actions={
          <>
            <Link className="btn ghost" href={`/equipment/${e.id}`}>Edit details</Link>
            <Link className="btn ghost" href="/equipment">← Back</Link>
          </>
        }
      />
      <Flash msg={msg} error={error} />

      <div className="grid">
        <div className="card stat"><div className="n">{e.quantity}</div><div className="l">On hand ({e.unit})</div></div>
        <div className="card stat"><div className="n">{e.reorder_level ?? '—'}</div><div className="l">Reorder level · {state}</div></div>
        <div className="card stat">
          <div className="n" style={{ fontSize: 20 }}>{e.expiry_date ?? '—'}</div>
          <div className="l">Expiry{days != null ? (days < 0 ? ' · expired' : ` · in ${days} days`) : ''}</div>
        </div>
      </div>

      <form action={recordStock} className="card form">
        <h2 className="wide">Record stock movement</h2>
        <input type="hidden" name="id" value={e.id} />
        <label>What happened
          <select name="kind" defaultValue="issued">
            <option value="issued">Issued (stock goes out)</option>
            <option value="received">Received (stock comes in)</option>
            <option value="adjustment">Count adjustment (set to the quantity counted)</option>
          </select>
        </label>
        <label>Quantity ({e.unit})<input name="quantity" type="number" min={0} required /></label>
        <label>Issued to / received from<input name="person" placeholder="e.g. student name, supplier" /></label>
        <label>Reason / notes<input name="reason" placeholder="e.g. headache, restock, monthly count" /></label>
        <div className="wide"><button type="submit">Save</button></div>
      </form>

      <div className="card scroll">
        <h2>History</h2>
        <table>
          <thead><tr><th>When</th><th>Type</th><th>Qty</th><th>Balance</th><th>Person</th><th>Reason</th><th>By</th></tr></thead>
          <tbody>
            {history.map((m) => (
              <tr key={m.id}>
                <td>{new Date(m.created_at).toLocaleString('en-PH')}</td>
                <td>{KIND_LABEL[m.kind]}</td>
                <td style={{ color: m.quantity < 0 || m.kind === 'issued' ? 'var(--bad)' : 'var(--ok)' }}>
                  {m.kind === 'issued' || m.quantity < 0 ? '−' : m.quantity > 0 ? '+' : ''}{Math.abs(m.quantity)}
                </td>
                <td>{m.balance_after}</td>
                <td>{m.person}</td>
                <td>{m.reason}</td>
                <td>{m.user_name}</td>
              </tr>
            ))}
            {history.length === 0 && <tr><td colSpan={7} className="muted">No movements recorded yet.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}