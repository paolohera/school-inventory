import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { ConfirmButton } from '@/components/confirm-button'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs } from '@/components/ui/tabs'
import { SearchField } from '@/components/ui/search-field'
import { TableCard } from '@/components/ui/table-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Pill } from '@/components/ui/status-badge'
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
  const clearSearch = (() => {
    const u = new URLSearchParams()
    if (active) u.set('dept', active.id)
    u.set('view', view)
    return `/loans?${u.toString()}`
  })()
  const deptHref = (deptId?: string) => {
    const u = new URLSearchParams()
    if (deptId) u.set('dept', deptId)
    u.set('view', view)
    if (sp.q) u.set('q', sp.q)
    return `/loans?${u.toString()}`
  }

  return (
    <>
      <PageHeader
        title="Borrowing"
        description="Tools and devices lent out. To lend something, open Equipment and click Borrow on its row."
      />
      <Flash msg={sp.msg} error={sp.error} />

      {isAdmin && (
        <Tabs
          label="Departments"
          items={[
            { label: 'All departments', href: deptHref(), active: !active },
            ...departments.map((d) => ({ label: d.name, href: deptHref(d.id), active: active?.id === d.id })),
          ]}
        />
      )}

      <div className="toolbar-row">
        <Tabs label="Loan status" items={VIEWS.map(([v, l]) => ({ label: l, href: qs({ view: v }), active: view === v }))} />
        <form method="get" className="toolbar-search">
          {active && <input type="hidden" name="dept" value={active.id} />}
          <input type="hidden" name="view" value={view} />
          <SearchField name="q" defaultValue={sp.q} placeholder="Search borrower or item" />
          <button type="submit">Search</button>
        </form>
      </div>

      <TableCard>
        <table>
          <caption className="sr-only">Borrowing records</caption>
          <thead>
            <tr><th>Equipment</th><th>Borrower</th><th>Qty</th><th>Borrowed</th><th>Due</th><th>Status</th><th>{view === 'returned' ? 'Return details' : 'Return'}</th></tr>
          </thead>
          <tbody>
            {loans.map((l) => {
              const d = daysUntil(l.due_date)
              const overdue = !l.returned_at && d != null && d < 0
              const dueSoon = !l.returned_at && d != null && d >= 0 && d <= 3
              return (
                <tr key={l.id} className={overdue ? 'overdue' : undefined}>
                  <td>
                    <Link href={`/equipment/${l.equipment_id}`}><strong>{l.equipment?.name}</strong></Link>
                    {l.equipment?.description && <div className="sub-line">{l.equipment.description}</div>}
                    {l.equipment?.asset_no && <div className="sub-line">Asset {l.equipment.asset_no}</div>}
                  </td>
                  <td>{l.borrower}{l.purpose && <div className="sub-line">{l.purpose}</div>}</td>
                  <td>{l.quantity} {l.equipment?.unit}</td>
                  <td>{day(l.borrowed_at)}{l.lent_by_name && <div className="sub-line">by {l.lent_by_name}</div>}</td>
                  <td>{l.due_date ? day(l.due_date) : <span className="muted">—</span>}</td>
                  <td>
                    {l.returned_at ? <Pill tone="success">Returned</Pill>
                      : overdue ? <Pill tone="danger">Overdue · {Math.abs(d!)}d</Pill>
                      : dueSoon ? <Pill tone="warning">Due soon</Pill>
                      : <Pill tone="info">On loan</Pill>}
                  </td>
                  <td>
                    {l.returned_at ? (
                      <>
                        {day(l.returned_at)} <span className={`badge ${COND[l.return_condition ?? 'good'].cls}`}>{COND[l.return_condition ?? 'good'].label}</span>
                        {l.return_notes && <div className="sub-line">{l.return_notes}</div>}
                        {l.received_by_name && <div className="sub-line">received by {l.received_by_name}</div>}
                      </>
                    ) : (
                      <form action={returnLoan} className="return-form">
                        <input type="hidden" name="id" value={l.id} />
                        <input type="hidden" name="back" value={back} />
                        <select name="condition" defaultValue="good" aria-label="Condition on return">
                          <option value="good">Good condition</option>
                          <option value="damaged">Damaged</option>
                          <option value="lost">Lost</option>
                        </select>
                        <input name="notes" placeholder="Notes" aria-label="Return notes" />
                        <ConfirmButton
                          title="Mark as returned?"
                          message="Check the details. A return is recorded in the history and cannot be undone."
                          details={[
                            { label: 'Equipment', value: l.equipment?.name ?? '—' },
                            { label: 'Borrower', value: l.borrower },
                            { label: 'Quantity', value: `${l.quantity} ${l.equipment?.unit ?? ''}`.trim() },
                            { label: 'Condition', value: '{condition}' },
                            { label: 'Notes', value: '{notes}' },
                          ]}
                          confirmLabel="Mark as returned"
                        >
                          Return
                        </ConfirmButton>
                      </form>
                    )}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
        {loans.length === 0 && (
          <EmptyState
            icon="repeat"
            title={
              sp.q
                ? 'No loans match your search'
                : view === 'open'
                  ? 'No equipment is currently borrowed.'
                  : view === 'overdue'
                    ? 'Nothing is overdue.'
                    : view === 'returned'
                      ? 'No returned loans yet.'
                      : 'No loans recorded yet.'
            }
            hint={
              sp.q
                ? 'Try a different search or clear it.'
                : view === 'returned'
                  ? 'Loans appear here after they are marked as returned.'
                  : undefined
            }
            action={sp.q ? <Link className="btn ghost" href={clearSearch}>Clear search</Link> : undefined}
          />
        )}
      </TableCard>
    </>
  )
}