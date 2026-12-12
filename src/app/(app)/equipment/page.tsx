import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { STATUSES } from '@/lib/constants'
import { applyAlert } from '@/lib/alerts'
import { GENERIC_COLUMNS, profileFor } from '@/lib/department-profiles'
import { Flash } from '@/components/flash'
import { PageHeader } from '@/components/ui/page-header'
import { Tabs } from '@/components/ui/tabs'
import { SearchField } from '@/components/ui/search-field'
import { TableCard } from '@/components/ui/table-card'
import { EmptyState } from '@/components/ui/empty-state'
import { Pagination } from '@/components/ui/pagination'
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
  const addHref = isAdmin && activeDept ? `/equipment/new?dept=${activeDept.id}` : '/equipment/new'

  const clearHref = isAdmin && activeDept ? `/equipment?dept=${activeDept.id}` : '/equipment'
  const filtered = !!(sp.q || sp.status || sp.alert || showArchived)
  const tabHref = (deptId?: string) => {
    const u = new URLSearchParams()
    if (deptId) u.set('dept', deptId)
    for (const [key, value] of Object.entries({ q: sp.q, status: sp.status, alert: sp.alert, archived: showArchived ? '1' : undefined })) {
      if (value) u.set(key, value)
    }
    const qs = u.toString()
    return qs ? `/equipment?${qs}` : '/equipment'
  }

  return (
    <>
      <PageHeader
        title={view ? view.navLabel : 'Equipment'}
        description={`${activeDept ? `${activeDept.name} · ` : ''}${total.toLocaleString('en-US')} ${showArchived ? 'archived ' : ''}item${total === 1 ? '' : 's'}`}
        actions={<Link className="btn" href={addHref}>+ Add {view?.itemWord ?? 'item'}</Link>}
      />
      <Flash msg={sp.msg} />

      {isAdmin && (
        <Tabs
          label="Departments"
          items={[
            { label: 'All', href: tabHref(), active: !activeDept },
            ...departments.map((d) => ({ label: d.name, href: tabHref(d.id), active: activeDept?.id === d.id })),
          ]}
        />
      )}

      <form className="card toolbar" method="get">
        {isAdmin && activeDept && <input type="hidden" name="dept" value={activeDept.id} />}
        <SearchField name="q" defaultValue={sp.q} placeholder="Search name, description, serial, asset no." />
        {hasCondition && (
          <select name="status" defaultValue={sp.status ?? ''} aria-label="Condition">
            <option value="">All conditions</option>
            {STATUSES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        )}
        {view && view.alerts.length > 0 && (
          <select name="alert" defaultValue={sp.alert ?? ''} aria-label="Quick filter">
            <option value="">All items</option>
            {view.alerts.map((a) => <option key={a.value} value={a.value}>{a.label}</option>)}
          </select>
        )}
        <label className="check">
          <input type="checkbox" name="archived" value="1" defaultChecked={showArchived} /> Archived
        </label>
        <button type="submit">Filter</button>
        {filtered && <Link className="btn ghost" href={clearHref}>Clear</Link>}
      </form>

      <TableCard>
        <table>
          <caption className="sr-only">Equipment in {activeDept ? activeDept.name : 'all departments'}</caption>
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
                  <div className="row-actions">
                    {view?.features.stock && <Link href={`/equipment/${it.id}/stock`}>Stock</Link>}
                    {view?.features.loans && <Link href={`/equipment/${it.id}/borrow`}>Borrow</Link>}
                    <Link href={`/equipment/${it.id}`}>Edit</Link>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {items.length === 0 && (
          <EmptyState
            title={filtered ? 'No items match these filters' : 'No items yet'}
            hint={filtered ? 'Try a different search or clear the filters.' : 'Add an item or import a spreadsheet to get started.'}
            action={
              filtered
                ? <Link className="btn ghost" href={clearHref}>Clear filters</Link>
                : <Link className="btn" href={addHref}>+ Add {view?.itemWord ?? 'item'}</Link>
            }
          />
        )}
      </TableCard>

      <Pagination page={page} pages={pages} total={total} pageSize={PAGE_SIZE} count={items.length} hrefFor={link} />
    </>
  )
}