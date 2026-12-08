import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { daysUntil } from '@/lib/alerts'
import { returnLoan } from './actions'
import type { Department, Loan } from '@/lib/types'

export const metadata = { title: 'Borrowing' }

type SP = { view?: string; dept?: string; q?: string; msg?: string; error?: string }
const VIEWS: [string, string][] = [['open', 'On loan'], ['overdue', 'Overdue'], ['returned', 'Returned'], ['all', 'All']]
const COND: Record<string, { label: string; cls: string }> = {
  good: { label: 'Good', cls: 'badge-serviceable' },
  damaged: { label: 'Damaged', cls: 'badge-for_repair' },
  lost: { label: 'Lost', cls: 'badge-condemned' },
}
const day = (s: string) => new Date(s).toLocaleDateString('en-PH')

export default async function LoansPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'
  const view = VIEWS.some(([v]) => v === sp.view) ? sp.view! : 'open'

  const { data: deptRows } = await supabase.from('departments').select('id, name, code, description').order('name')
  const departments = (deptRows ?? []) as Department[]
  const active = isAdmin ? (departments.find((d) => d.id === sp.dept) ?? null) : null

  // RLS limits staff to their own department.
  let query = supabase
    .from('loans')
    .select('*, equipment:equipment(name, description, unit, asset_no)')
    .order('borrowed_at', { ascending: false })
    .limit(500)
  if (active) query = query.eq('department_id', active.id)
  if (view === 'open' || view === 'overdue') query = query.is('returned_at', null)
  if (view === 'returned') query = query.not('returned_at', 'is', null)
  const { data } = await query

  let loans = (data ?? []) as Loan[]
  if (view === 'overdue') loans = loans.filter((l) => l.due_date && (daysUntil(l.due_date) ?? 0) < 0)
  if (sp.q) {
    const q = sp.q.toLowerCase()
    loans = loans.filter((l) => `${l.borrower} ${l.equipment?.name ?? ''} ${l.equipment?.asset_no ?? ''}`.toLowerCase().includes(q))
  }

  const qs = (extra: Record<string, string>) => {
    const u = new URLSearchParams()
    if (active) u.set('dept', active.id)
    if (sp.q) u.set('q', sp.q)
    for (const [k, v] of Object.entries(extra)) u.set(k, v)
    return `/loans?${u.toString()}`
  }
  const back = qs({ view })

  return (
    <>
      <h1>Borrowing</h1>
      <p className="sub">Tools and devices lent out. To lend something, open Equipment and click <strong>Borrow</strong> on its row.</p>
      <Flash msg={sp.msg} error={sp.error} />

      {isAdmin && (
        <div className="row">
          <Link className={`btn${active ? ' ghost' : ''}`} href={`/loans?view=${view}`}>All</Link>
          {departments.map((d) => (
            <Link key={d.id} className={`btn${active?.id === d.id ? '' : ' ghost'}`} href={`/loans?dept=${d.id}&view=${view}`}>{d.name}</Link>
          ))}
        </div>
      )}

      <div className="row">
        {VIEWS.map(([v, l]) => (
          <Link key={v} className={`btn${view === v ? '' : ' ghost'}`} href={qs({ view: v })}>{l}</Link>
        ))}
        <form method="get" className="inline right">
          {active && <input type="hidden" name="dept" value={active.id} />}
          <input type="hidden" name="view" value={view} />
          <input name="q" defaultValue={sp.q} placeholder="Search borrower or item" />
          <button type="submit">Search</button>
        </form>
      </div>

      <div className="card scroll" style={{ padding: 0 }}>
        <table>
          <thead><tr><th>Item</th><th>Borrower</th><th>Qty</th><th>Borrowed</th><th>Due</th><th>{view === 'returned' ? 'Returned' : 'Status / return'}</th></tr></thead>
          <tbody>
            {loans.map((l) => {
              const d = daysUntil(l.due_date)
              const overdue = !l.returned_at && d != null && d < 0
              return (
                <tr key={l.id}>
                  <td>
                    <Link href={`/equipment/${l.equipment_id}`}><strong>{l.equipment?.name}</strong></Link>
                    {l.equipment?.description && <div className="muted">{l.equipment.description}</div>}
                    {l.equipment?.asset_no && <div className="muted">Asset {l.equipment.asset_no}</div>}
                  </td>
                  <td>{l.borrower}{l.purpose && <div className="muted">{l.purpose}</div>}</td>
                  <td>{l.quantity} {l.equipment?.unit}</td>
                  <td>{day(l.borrowed_at)}{l.lent_by_name && <div className="muted">by {l.lent_by_name}</div>}</td>
                  <td>
                    {l.due_date ?? '—'}
                    {overdue && <> <span className="badge badge-condemned">{Math.abs(d!)}d overdue</span></>}
                  </td>
                  <td>
                    {l.returned_at ? (
                      <>
                        {day(l.returned_at)} <span className={`badge ${COND[l.return_condition ?? 'good'].cls}`}>{COND[l.return_condition ?? 'good'].label}</span>
                        {l.return_notes && <div className="muted">{l.return_notes}</div>}
                        {l.received_by_name && <div className="muted">received by {l.received_by_name}</div>}
                      </>
                    ) : (
                      <form action={returnLoan} className="inline">
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="back" value={back} />
                        <select name="condition" defaultValue="good">
                          <option value="good">Good condition</option>
                          <option value="damaged">Damaged</option>
                          <option value="lost">Lost</option>
                        </select>
                        <input name="notes" placeholder="Notes" style={{ width: 120 }} />
                        <button type="submit">Return</button>
                      </form>
                    )}
                  </td>
                </tr>
              )
            })}
            {loans.length === 0 && <tr><td colSpan={6} className="muted">Nothing here.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  )
}