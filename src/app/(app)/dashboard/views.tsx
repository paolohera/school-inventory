import Link from 'next/link'
import { NEEDS_ATTENTION, STATUSES } from '@/lib/constants'
import { SOON_DAYS, daysUntil } from '@/lib/alerts'
import { profileFor } from '@/lib/department-profiles'
import { StatCard } from '@/components/ui/stat-card'
import { AnimatedNumber } from '@/components/ui/animated-number'
import { DashboardCard } from '@/components/ui/dashboard-card'
import { DonutChart } from '@/components/ui/donut-chart'
import { BarList } from '@/components/ui/bar-list'
import { EmptyState } from '@/components/ui/empty-state'
import { Pill, StatusBadge } from '@/components/ui/status-badge'
import { Icon, type IconName } from '@/components/ui/icon'
import type { Department, Equipment, OpenLoan } from '@/lib/types'

const CONDITION_COLOR: Record<string, string> = {
  serviceable: '#16A36A',
  for_repair: '#E5803A',
  for_calibration: '#E9A23B',
  partial: '#B5651D',
  condemned: '#E05252',
  instructional: '#5585D8',
  display: '#9DB7E8',
}

const countBy = (items: Equipment[], key: (e: Equipment) => string | null | undefined): [string, number][] => {
  const m = new Map<string, number>()
  for (const e of items) {
    const k = key(e) || 'Unspecified'
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1])
}
const sum = (items: Equipment[]) => items.reduce((n, i) => n + i.quantity, 0)
const within = (date: string | null) => { const d = daysUntil(date); return d != null && d <= SOON_DAYS }
const shortDate = (d: string | null) =>
  d ? new Date(d.length === 10 ? `${d}T00:00:00` : d).toLocaleDateString('en-PH', { day: 'numeric', month: 'short', year: 'numeric' }) : '—'

/* ───────── shared cards ───────── */
function ConditionCard({ items }: { items: Equipment[] }) {
  if (items.length === 0) {
    return (
      <DashboardCard title="Inventory condition">
        <EmptyState title="No equipment yet" hint="Add items to see the condition breakdown." />
      </DashboardCard>
    )
  }
  return (
    <DashboardCard title="Inventory condition">
      <DonutChart
        centerLabel="items"
        segments={STATUSES.map(([v, l]) => ({ label: l, value: items.filter((i) => i.status === v).length, color: CONDITION_COLOR[v] }))}
      />
    </DashboardCard>
  )
}

const SEVERITY = ['condemned', 'partial', 'for_repair', 'for_calibration']

function AttentionCard({ items, href }: { items: Equipment[]; href: string }) {
  const rows = items
    .filter((i) => NEEDS_ATTENTION.includes(i.status))
    .sort((a, b) => SEVERITY.indexOf(a.status) - SEVERITY.indexOf(b.status))
  return (
    <DashboardCard title="Needs attention" action={{ label: rows.length ? `View all (${rows.length})` : 'View all', href }}>
      {rows.length === 0 ? (
        <EmptyState title="Nothing needs attention" hint="Every item is in working order." />
      ) : (
        <ul className="list">
          {rows.slice(0, 6).map((e) => (
            <li key={e.id}>
              <div>
                <Link href={`/equipment/${e.id}`}>{e.name}</Link>
                {(e.description || e.category) && <div className="sub-line">{e.description || e.category}</div>}
              </div>
              <StatusBadge status={e.status} />
            </li>
          ))}
        </ul>
      )}
    </DashboardCard>
  )
}

/* ───────── borrowing (Aircraft & Computer labs) ───────── */
const isOverdue = (l: OpenLoan) => !!l.due_date && (daysUntil(l.due_date) ?? 0) < 0

function LoanKpis({ dept, loans }: { dept: Department; loans: OpenLoan[] }) {
  const overdue = loans.filter(isOverdue).length
  return (
    <>
      <StatCard label="Currently borrowed" value={loans.reduce((n, l) => n + l.quantity, 0)} icon="repeat" href={`/loans?dept=${dept.id}`} />
      <StatCard label="Overdue returns" value={overdue} icon="clock" tone={overdue > 0 ? 'bad' : undefined} href={`/loans?dept=${dept.id}&view=overdue`} />
    </>
  )
}

function loanStatus(l: OpenLoan) {
  const d = daysUntil(l.due_date)
  if (d != null && d < 0) return <Pill tone="danger">Overdue</Pill>
  if (d != null && d <= 3) return <Pill tone="warning">Due soon</Pill>
  return <Pill tone="info">On loan</Pill>
}

function BorrowedCard({ dept, loans }: { dept: Department; loans: OpenLoan[] }) {
  // soonest due first; loans with no due date last
  const sorted = [...loans].sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
  return (
    <DashboardCard title="Borrowed equipment" action={{ label: 'View all', href: `/loans?dept=${dept.id}` }}>
      {sorted.length === 0 ? (
        <EmptyState icon="repeat" title="No equipment is currently borrowed." />
      ) : (
        <div className="scroll">
          <table className="borrowed-table">
            <thead><tr><th>Equipment</th><th>Borrower</th><th>Borrowed</th><th>Due</th><th>Status</th></tr></thead>
            <tbody>
              {sorted.slice(0, 6).map((l) => (
                <tr key={l.id}>
                  <td><strong>{l.equipment?.name}</strong>{l.quantity > 1 && <div className="sub-line">{l.quantity} units</div>}</td>
                  <td>{l.borrower}</td>
                  <td>{shortDate(l.borrowed_at)}</td>
                  <td>{shortDate(l.due_date)}</td>
                  <td>{loanStatus(l)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </DashboardCard>
  )
}

/* ───────── Aircraft Laboratory ───────── */
function AircraftView({ dept, items, loans }: { dept: Department; items: Equipment[]; loans: OpenLoan[] }) {
  const base = `/equipment?dept=${dept.id}`
  const attention = items.filter((i) => NEEDS_ATTENTION.includes(i.status))
  const calibration = items.filter((i) => i.status === 'for_calibration').length
  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Total items" value={items.length} icon="package" href={base} />
        <StatCard label="Total quantity" value={sum(items)} icon="layers" />
        <StatCard label="Needs attention" value={attention.length} icon="alert" tone={attention.length ? 'warn' : undefined} href={`${base}&alert=attention`} />
        <StatCard label="For calibration" value={calibration} icon="gauge" tone={calibration ? 'warn' : undefined} href={`${base}&status=for_calibration`} />
        <LoanKpis dept={dept} loans={loans} />
      </div>
      <div className="dash-grid">
        <ConditionCard items={items} />
        <DashboardCard title="Inventory by category">
          <BarList rows={countBy(items, (e) => e.category).slice(0, 8)} />
        </DashboardCard>
      </div>
      <div className="dash-grid">
        <BorrowedCard dept={dept} loans={loans} />
        <AttentionCard items={items} href={`${base}&alert=attention`} />
      </div>
    </>
  )
}

/* ───────── Clinic: stock levels and expiry ───────── */
function ClinicView({ dept, items }: { dept: Department; items: Equipment[] }) {
  const base = `/equipment?dept=${dept.id}`
  const out = items.filter((i) => i.quantity === 0)
  const low = items.filter((i) => i.quantity > 0 && i.is_low_stock)
  const expired = items.filter((i) => (daysUntil(i.expiry_date) ?? 1) < 0)
  const soon = items.filter((i) => { const d = daysUntil(i.expiry_date); return d != null && d >= 0 && d <= SOON_DAYS })
  const watch = items
    .filter((i) => within(i.expiry_date))
    .sort((a, b) => (daysUntil(a.expiry_date) ?? 0) - (daysUntil(b.expiry_date) ?? 0))
  const restock = [...out, ...low]
  return (
    <div className="view-stack">
      <div className="kpi-grid">
        <StatCard label="Supply items" value={items.length} icon="package" href={base} />
        <StatCard label="Low stock" value={low.length} icon="alert" tone={low.length ? 'warn' : undefined} href={`${base}&alert=low`} />
        <StatCard label="Out of stock" value={out.length} icon="ban" tone={out.length ? 'bad' : undefined} href={`${base}&alert=out`} />
        <StatCard label={`Expiring in ${SOON_DAYS} days`} value={soon.length} icon="calendar" tone={soon.length ? 'warn' : undefined} href={`${base}&alert=expiring`} />
        <StatCard label="Expired" value={expired.length} icon="calendar" tone={expired.length ? 'bad' : undefined} href={`${base}&alert=expired`} />
      </div>
        <DashboardCard title="Stock levels" className="m-first">
          <DonutChart
            centerLabel="items"
            segments={[
              { label: 'In stock', value: items.length - out.length - low.length, color: '#16A36A' },
              { label: 'Low stock', value: low.length, color: '#E9A23B' },
              { label: 'Out of stock', value: out.length, color: '#E05252' },
            ]}
          />
        </DashboardCard>
        <DashboardCard title="Supplies by type">
          <BarList rows={countBy(items, (e) => e.item_type)} />
        </DashboardCard>
        <DashboardCard title="Needs restocking" action={{ label: restock.length ? `View all (${restock.length})` : 'View all', href: `${base}&alert=low` }}>
          {restock.length === 0 ? (
            <EmptyState title="Everything is stocked" hint="All items are above their reorder level." />
          ) : (
            <ul className="list">
              {restock.slice(0, 6).map((e) => (
                <li key={e.id}>
                  <div>
                    <Link href={`/equipment/${e.id}/stock`}>{e.name}</Link>
                    <div className="sub-line">{e.quantity === 0 ? 'None left' : `${e.quantity} ${e.unit} left · reorder at ${e.reorder_level}`}</div>
                  </div>
                  {e.quantity === 0 ? <Pill tone="danger">Out of stock</Pill> : <Pill tone="warning">Low stock</Pill>}
                </li>
              ))}
            </ul>
          )}
        </DashboardCard>
        <DashboardCard title="Expiry watch" action={{ label: watch.length ? `View all (${watch.length})` : 'View all', href: `${base}&alert=expiring` }}>
          {watch.length === 0 ? (
            <EmptyState icon="calendar" title="Nothing is about to expire" hint={`No items expire in the next ${SOON_DAYS} days.`} />
          ) : (
            <ul className="list">
              {watch.slice(0, 6).map((e) => {
                const d = daysUntil(e.expiry_date)!
                return (
                  <li key={e.id}>
                    <div>
                      <Link href={`/equipment/${e.id}`}>{e.name}</Link>
                      <div className="sub-line">{[e.attributes?.batch_no && `Batch ${e.attributes.batch_no}`, shortDate(e.expiry_date)].filter(Boolean).join(' · ')}</div>
                    </div>
                    {d < 0 ? <Pill tone="danger">Expired</Pill> : <Pill tone="warning">in {d}d</Pill>}
                  </li>
                )
              })}
            </ul>
          )}
        </DashboardCard>
    </div>
  )
}

/* ───────── Computer Laboratory: devices, warranty, rooms ───────── */
function ComputerView({ dept, items, loans }: { dept: Department; items: Equipment[]; loans: OpenLoan[] }) {
  const base = `/equipment?dept=${dept.id}`
  const attention = items.filter((i) => NEEDS_ATTENTION.includes(i.status))
  const wExpired = items.filter((i) => (daysUntil(i.warranty_until) ?? 1) < 0)
  const wSoon = items.filter((i) => { const d = daysUntil(i.warranty_until); return d != null && d >= 0 && d <= SOON_DAYS })
  const watch = items
    .filter((i) => within(i.warranty_until))
    .sort((a, b) => (daysUntil(a.warranty_until) ?? 0) - (daysUntil(b.warranty_until) ?? 0))
  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Device records" value={items.length} icon="monitor" href={base} />
        <StatCard label="Total units" value={sum(items)} icon="layers" />
        <StatCard label="Need repair / attention" value={attention.length} icon="alert" tone={attention.length ? 'warn' : undefined} href={`${base}&alert=attention`} />
        <StatCard label={`Warranty ends in ${SOON_DAYS} days`} value={wSoon.length} icon="shield" tone={wSoon.length ? 'warn' : undefined} href={`${base}&alert=warranty_soon`} />
        <StatCard label="Warranty expired" value={wExpired.length} icon="shield" tone={wExpired.length ? 'bad' : undefined} href={`${base}&alert=warranty_expired`} />
        <LoanKpis dept={dept} loans={loans} />
      </div>
      <div className="dash-grid">
        <ConditionCard items={items} />
        <DashboardCard title="Devices by type">
          <BarList rows={countBy(items, (e) => e.item_type)} />
        </DashboardCard>
      </div>
      <div className="dash-grid">
        <BorrowedCard dept={dept} loans={loans} />
        <AttentionCard items={items} href={`${base}&alert=attention`} />
      </div>
      <div className="dash-grid">
        <DashboardCard title="Devices by lab / room">
          <BarList rows={countBy(items, (e) => e.room).slice(0, 8)} />
        </DashboardCard>
        <DashboardCard title="Warranty watch" action={{ label: watch.length ? `View all (${watch.length})` : 'View all', href: `${base}&alert=warranty_soon` }}>
          {watch.length === 0 ? (
            <EmptyState icon="shield" title="No warranties ending soon" hint={`None end in the next ${SOON_DAYS} days.`} />
          ) : (
            <ul className="list">
              {watch.slice(0, 6).map((e) => {
                const d = daysUntil(e.warranty_until)!
                return (
                  <li key={e.id}>
                    <div>
                      <Link href={`/equipment/${e.id}`}>{e.name}</Link>
                      <div className="sub-line">{shortDate(e.warranty_until)}</div>
                    </div>
                    {d < 0 ? <Pill tone="danger">Expired</Pill> : <Pill tone="warning">in {d}d</Pill>}
                  </li>
                )
              })}
            </ul>
          )}
        </DashboardCard>
      </div>
    </>
  )
}

export function DepartmentView({ dept, items, loans = [] }: { dept: Department; items: Equipment[]; loans?: OpenLoan[] }) {
  const key = profileFor(dept.code).key
  if (key === 'clinic') return <ClinicView dept={dept} items={items} />
  if (key === 'computer') return <ComputerView dept={dept} items={items} loans={loans} />
  return <AircraftView dept={dept} items={items} loans={loans} />
}

/* ───────── Admin overview: every department at a glance ───────── */
function alertCount(code: string, list: Equipment[]) {
  const key = profileFor(code).key
  if (key === 'clinic') return list.filter((i) => i.quantity === 0 || i.is_low_stock || within(i.expiry_date)).length
  if (key === 'computer') return list.filter((i) => NEEDS_ATTENTION.includes(i.status) || within(i.warranty_until)).length
  return list.filter((i) => NEEDS_ATTENTION.includes(i.status)).length
}
const ALERT_HINT: Record<string, string> = {
  clinic: 'low / out of stock / expiring',
  computer: 'repairs / warranty',
  aircraft: 'repair / calibration / condemned',
}
const DEPT_ICON: Record<string, IconName> = { aircraft: 'wrench', clinic: 'package', computer: 'monitor' }

export function Overview({ departments, items }: { departments: Department[]; items: Equipment[] }) {
  const rows = departments.map((d) => {
    const list = items.filter((i) => i.department_id === d.id)
    return { d, count: list.length, qty: sum(list), alerts: alertCount(d.code, list) }
  })
  const attention = rows.reduce((n, r) => n + r.alerts, 0)
  return (
    <>
      <div className="kpi-grid">
        <StatCard label="Total items (all departments)" value={items.length} icon="package" />
        <StatCard label="Total quantity" value={sum(items)} icon="layers" />
        <StatCard label="Items needing attention" value={attention} icon="alert" tone={attention ? 'warn' : undefined} />
      </div>
      <h2 className="section-title">Departments</h2>
      {departments.length === 0 ? (
        <div className="card">
          <EmptyState
            icon="building"
            title="No departments yet"
            hint="Create a department before adding equipment or staff."
            action={<Link className="btn" href="/admin/departments">Add a department</Link>}
          />
        </div>
      ) : (
      <div className="dept-grid">
        {rows.map(({ d, count, qty, alerts }) => {
          const key = profileFor(d.code).key
          return (
            <Link key={d.id} href={`/dashboard?dept=${d.code}`} className="card dept-card">
              <div className="dept-head">
                <span className="kpi-chip"><Icon name={DEPT_ICON[key]} size={18} /></span>
                <div>
                  <div className="dept-name">{d.name}</div>
                  {d.description && <div className="dept-sub">{d.description}</div>}
                </div>
              </div>
              <div className="dept-stats">
                <div><div className="v"><AnimatedNumber value={count} id={`dept-${d.id}-items`} /></div><div className="l">Items</div></div>
                <div><div className="v"><AnimatedNumber value={qty} id={`dept-${d.id}-units`} /></div><div className="l">Units</div></div>
                <div><div className="v" style={alerts ? { color: '#BF5E1F' } : undefined}><AnimatedNumber value={alerts} id={`dept-${d.id}-alerts`} /></div><div className="l">Attention</div></div>
              </div>
              <div className="dept-foot"><span>{ALERT_HINT[key]}</span><span>Open dashboard →</span></div>
            </Link>
          )
        })}
      </div>
      )}
    </>
  )
}