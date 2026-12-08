import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { STATUSES } from '@/lib/constants'
import { applyAlert } from '@/lib/alerts'
import { GENERIC_COLUMNS, profileFor } from '@/lib/department-profiles'
import { Flash } from '@/components/flash'
import type { Department, Equipment } from '@/lib/types'

export const metadata = { title: 'Equipment' }
const PAGE_SIZE = 50

type SP = { q?: string; status?: string; dept?: string; alert?: string; archived?: string; page?: string; msg?: string }

export default async function EquipmentPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'

  const { data: deptRows } = await supabase.from('departments').select('id, name, code, description').order('name')
  const departments = (deptRows ?? []) as Department[]
  // Staff are always scoped to their department (RLS enforces it too); admins choose or see all.
  const activeDept = departments.find((d) => d.id === (isAdmin ? sp.dept : profile.department_id)) ?? null
  const view = activeDept ? profileFor(activeDept.code) : null
  const columns = view ? view.columns : GENERIC_COLUMNS
  const hasCondition = !view || view.fields.some((f) => f.name === 'status')

  const page = Math.max(1, Number(sp.page) || 1)
  const from = (page - 1) * PAGE_SIZE
  const showArchived = sp.archived === '1'

  let query = supabase
    .from('equipment')
    .select('*, department:departments(name)', { count: 'exact' })
    .eq('archived', showArchived)
  if (activeDept && isAdmin) query = query.eq('department_id', activeDept.id)
  if (sp.q) {
    const s = sp.q.replace(/[,()%*]/g, ' ').trim()
    if (s) query = query.or(`name.ilike.%${s}%,description.ilike.%${s}%,serial_no.ilike.%${s}%,asset_no.ilike.%${s}%`)
  }
  if (sp.status && hasCondition) query = query.eq('status', sp.status)
  query = applyAlert(query, sp.alert)

  const ordered =
    view?.key === 'clinic'
      ? query.order('expiry_date', { nullsFirst: false }).order('name')
      : view?.key === 'computer'
        ? query.order('item_type', { nullsFirst: false }).order('name')
        : query.order('category', { nullsFirst: false }).order('name')
  const { data, count } = await ordered.range(from, from + PAGE_SIZE - 1)

  const items = (data ?? []) as Equipment[]

  // Units currently out on loan (only departments that lend things).
  if (view?.features.loans && items.length) {
    const { data: out } = await supabase
      .from('loans')
      .select('equipment_id, quantity')
      .is('returned_at', null)
      .in('equipment_id', items.map((i) => i.id))
    const sums = new Map<string, number>()
    for (const l of out ?? []) sums.set(l.equipment_id, (sums.get(l.equipment_id) ?? 0) + l.quantity)
    for (const i of items) i.on_loan = sums.get(i.id) ?? 0
  }
  const total = count ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const link = (p: number) => {
    const u = new URLSearchParams()
    for (const [k, v] of Object.entries(sp)) if (v && k !== 'page' && k !== 'msg') u.set(k, v)
    u.set('page', String(p))
    return `/equipment?${u.toString()}`
  }
  const exportHref = `/equipment/export?${new URLSearchParams(
    Object.entries(sp).filter(([k, v]) => v && ['q', 'status', 'dept', 'alert', 'archived'].includes(k)) as [string, string][],
  ).toString()}`
  const addHref = isAdmin && activeDept ? `/equipment/new?dept=${activeDept.id}` : '/equipment/new'

  return (
    <>
      <div className="row">
        <div>
          <h1>{view ? view.navLabel : 'Equipment'}</h1>
          <p className="sub" style={{ margin: 0 }}>
            {activeDept ? `${activeDept.name} · ` : ''}{total} {showArchived ? 'archived ' : ''}item{total === 1 ? '' : 's'}
          </p>
        </div>
        <div className="right inline">
          <Link className="btn ghost" href={isAdmin && activeDept ? `/equipment/import?dept=${activeDept.id}` : '/equipment/import'}>Import</Link>
          <Link className="btn ghost" href={isAdmin && activeDept ? `/equipment/print?dept=${activeDept.id}` : '/equipment/print'}>Print form</Link>
          <a className="btn ghost" href={exportHref}>Export CSV</a>
          <Link className="btn" href={addHref}>+ Add {view?.itemWord ?? 'item'}</Link>
        </div>
      </div>
      <Flash msg={sp.msg} />

      {isAdmin && (
        <div className="row">
          <Link className={`btn${activeDept ? ' ghost' : ''}`} href="/equipment">All</Link>
          {departments.map((d) => (
            <Link key={d.id} className={`btn${activeDept?.id === d.id ? '' : ' ghost'}`} href={`/equipment?dept=${d.id}`}>{d.name}</Link>
          ))}
        </div>
      )}

      <form className="row" method="get">
        {isAdmin && activeDept && <input type="hidden" name="dept" value={activeDept.id} />}
        <input name="q" defaultValue={sp.q} placeholder="Search name, description, serial, asset no." style={{ minWidth: 280 }} />
        {hasCondition && (
          <select name="status" defaultValue={sp.status ?? ''}>
            <option value="">All conditions</option>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
        {view && view.alerts.length > 0 && (
          <select name="alert" defaultValue={sp.alert ?? ''}>
            <option value="">All items</option>
            {view.alerts.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        )}
        <label className="inline muted">
          <input type="checkbox" name="archived" value="1" defaultChecked={showArchived} /> Archived
        </label>
        <button type="submit">Filter</button>
      </form>

      <div className="card scroll" style={{ padding: 0 }}>
        <table>
          <thead>
            <tr>
              {columns.map((c) => <th key={c.label}>{c.label}</th>)}
              <th></th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                {columns.map((c) => <td key={c.label}>{c.render(it)}</td>)}
                <td>
                  <div className="inline">
                    {view?.features.stock && <Link href={`/equipment/${it.id}/stock`}>Stock</Link>}
                    {view?.features.loans && <Link href={`/equipment/${it.id}/borrow`}>Borrow</Link>}
                    <Link href={`/equipment/${it.id}`}>Edit</Link>
                  </div>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr><td colSpan={columns.length + 1} className="muted">No items found.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {pages > 1 && (
        <div className="row" style={{ marginTop: 12 }}>
          {page > 1 && <Link className="btn ghost" href={link(page - 1)}>← Previous</Link>}
          <span className="muted">Page {page} of {pages}</span>
          {page < pages && <Link className="btn ghost" href={link(page + 1)}>Next →</Link>}
        </div>
      )}
    </>
  )
}