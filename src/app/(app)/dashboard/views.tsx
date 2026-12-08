import Link from 'next/link'
import type { ReactNode } from 'react'
import { NEEDS_ATTENTION, STATUSES, statusLabel } from '@/lib/constants'
import { SOON_DAYS, daysUntil } from '@/lib/alerts'
import { profileFor } from '@/lib/department-profiles'
import type { Department, Equipment, OpenLoan } from '@/lib/types'

const PANELS = { gridTemplateColumns: 'repeat(auto-fit,minmax(320px,1fr))' }

function Stat({ n, label, href, tone }: { n: number | string; label: string; href?: string; tone?: 'warn' | 'bad' }) {
  const color = tone === 'bad' ? 'var(--bad)' : tone === 'warn' ? 'var(--warn)' : undefined
  const body = (
    <>
      <div className="n" style={{ color }}>{n}</div>
      <div className="l">{label}</div>
    </>
  )
  return href ? (
    <Link href={href} className="card stat" style={{ display: 'block', color: 'inherit', textDecoration: 'none' }}>{body}</Link>
  ) : (
    <div className="card stat">{body}</div>
  )
}

function Breakdown({ title, rows }: { title: string; rows: [string, number][] }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      <table>
        <tbody>
          {rows.map(([k, n]) => (<tr key={k}><td>{k}</td><td>{n}</td></tr>))}
          {rows.length === 0 && <tr><td className="muted">Nothing yet.</td></tr>}
        </tbody>
      </table>
    </div>
  )
}

function ConditionCard({ items }: { items: Equipment[] }) {
  return (
    <div className="card">
      <h2>By condition</h2>
      <table>
        <tbody>
          {STATUSES.map(([v, l]) => (
            <tr key={v}>
              <td><span className={`badge badge-${v}`}>{l}</span></td>
              <td>{items.filter((i) => i.status === v).length}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function ItemList({ title, items, right, empty, href }: {
  title: string; items: Equipment[]; right: (e: Equipment) => ReactNode; empty: string; href?: string
}) {
  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        {href && <Link className="right" href={href}>View all →</Link>}
      </div>
      {items.length === 0 ? <p className="muted">{empty}</p> : (
        <table>
          <tbody>
            {items.slice(0, 8).map((e) => (
              <tr key={e.id}>
                <td><Link href={`/equipment/${e.id}`}>{e.name}</Link></td>
                <td>{right(e)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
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

/* ───────── Borrowing (Aircraft & Computer labs) ───────── */
const isOverdue = (l: OpenLoan) => !!l.due_date && (daysUntil(l.due_date) ?? 0) < 0

function LoanStats({ dept, loans }: { dept: Department; loans: OpenLoan[] }) {
  return (
    <>
      <Stat n={loans.reduce((n, l) => n + l.quantity, 0)} label="Units on loan" href={`/loans?dept=${dept.id}`} />
      <Stat n={loans.filter(isOverdue).length} label="Overdue returns" tone="bad" href={`/loans?dept=${dept.id}&view=overdue`} />
    </>
  )
}

function LoanList({ dept, loans }: { dept: Department; loans: OpenLoan[] }) {
  // overdue first, then soonest due, then loans with no due date
  const sorted = [...loans].sort((a, b) => (a.due_date ?? '9999').localeCompare(b.due_date ?? '9999'))
  return (
    <div className="card">
      <div className="row" style={{ marginBottom: 8 }}>
        <h2 style={{ margin: 0 }}>Borrowed now</h2>
        <Link className="right" href={`/loans?dept=${dept.id}`}>View all →</Link>
      </div>
      {sorted.length === 0 ? <p className="muted">Nothing is out on loan.</p> : (
        <table>
          <tbody>
            {sorted.slice(0, 8).map((l) => (
              <tr key={l.id}>
                <td>{l.equipment?.name}<div className="muted">{l.borrower}{l.quantity > 1 ? ` · ${l.quantity} units` : ''}</div></td>
                <td>{l.due_date ? (isOverdue(l) ? <span className="badge badge-condemned">Overdue {l.due_date}</span> : `Due ${l.due_date}`) : <span className="muted">No due date</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}

/* ───────── Aircraft Laboratory: tools, condition, calibration ───────── */
function AircraftView({ dept, items, loans }: { dept: Department; items: Equipment[]; loans: OpenLoan[] }) {
  const base = `/equipment?dept=${dept.id}`
  const attention = items.filter((i) => NEEDS_ATTENTION.includes(i.status))
  return (
    <>
      <div className="grid">
        <Stat n={items.length} label="Line items" href={base} />
        <Stat n={sum(items)} label="Total quantity" />
        <Stat n={attention.length} label="Need attention" tone="warn" href={`${base}&alert=attention`} />
        <Stat n={items.filter((i) => i.status === 'for_calibration').length} label="For calibration" href={`${base}&status=for_calibration`} />
        <LoanStats dept={dept} loans={loans} />
      </div>
      <div className="grid" style={PANELS}>
        <LoanList dept={dept} loans={loans} />
        <ConditionCard items={items} />
        <Breakdown title="By category" rows={countBy(items, (e) => e.category).slice(0, 8)} />
        <ItemList title="Needs attention" items={attention} empty="Every tool is serviceable." href={`${base}&alert=attention`}
          right={(e) => <span className={`badge badge-${e.status}`}>{statusLabel(e.status)}</span>} />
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
  return (
    <>
      <div className="grid">
        <Stat n={items.length} label="Supply items" href={base} />
        <Stat n={low.length} label="Low stock" tone="warn" href={`${base}&alert=low`} />
        <Stat n={out.length} label="Out of stock" tone="bad" href={`${base}&alert=out`} />
        <Stat n={soon.length} label={`Expiring in ${SOON_DAYS} days`} tone="warn" href={`${base}&alert=expiring`} />
        <Stat n={expired.length} label="Expired" tone="bad" href={`${base}&alert=expired`} />
      </div>
      <div className="grid" style={PANELS}>
        <ItemList title="Needs restocking" items={[...out, ...low]} empty="Everything is above its reorder level."
          href={`${base}&alert=low`}
          right={(e) => (e.quantity === 0 ? <span className="badge badge-condemned">Out</span> : `${e.quantity} ${e.unit} left (reorder at ${e.reorder_level})`)} />
        <ItemList title="Expiry watch" items={watch} empty={`Nothing expires in the next ${SOON_DAYS} days.`}
          href={`${base}&alert=expiring`}
          right={(e) => { const d = daysUntil(e.expiry_date)!; return d < 0 ? <span className="badge badge-condemned">Expired {e.expiry_date}</span> : `${e.expiry_date} (${d}d)` }} />
        <Breakdown title="By type" rows={countBy(items, (e) => e.item_type)} />
      </div>
    </>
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
      <div className="grid">
        <Stat n={items.length} label="Device records" href={base} />
        <Stat n={sum(items)} label="Total units" />
        <Stat n={attention.length} label="Need repair / attention" tone="warn" href={`${base}&alert=attention`} />
        <Stat n={wSoon.length} label={`Warranty ends in ${SOON_DAYS} days`} tone="warn" href={`${base}&alert=warranty_soon`} />
        <Stat n={wExpired.length} label="Warranty expired" tone="bad" href={`${base}&alert=warranty_expired`} />
        <LoanStats dept={dept} loans={loans} />
      </div>
      <div className="grid" style={PANELS}>
        <LoanList dept={dept} loans={loans} />
        <Breakdown title="By device type" rows={countBy(items, (e) => e.item_type)} />
        <Breakdown title="By lab / room" rows={countBy(items, (e) => e.room).slice(0, 8)} />
        <ConditionCard items={items} />
        <ItemList title="Needs attention" items={attention} empty="All devices are in working order." href={`${base}&alert=attention`}
          right={(e) => <span className={`badge badge-${e.status}`}>{statusLabel(e.status)}</span>} />
        <ItemList title="Warranty watch" items={watch} empty={`No warranties end in the next ${SOON_DAYS} days.`}
          href={`${base}&alert=warranty_soon`}
          right={(e) => { const d = daysUntil(e.warranty_until)!; return d < 0 ? <span className="badge badge-condemned">Expired</span> : `${e.warranty_until} (${d}d)` }} />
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

export function Overview({ departments, items }: { departments: Department[]; items: Equipment[] }) {
  const rows = departments.map((d) => {
    const list = items.filter((i) => i.department_id === d.id)
    return { d, count: list.length, qty: sum(list), alerts: alertCount(d.code, list) }
  })
  return (
    <>
      <div className="grid">
        <Stat n={items.length} label="Line items (all departments)" />
        <Stat n={sum(items)} label="Total quantity" />
        <Stat n={rows.reduce((n, r) => n + r.alerts, 0)} label="Items needing attention" tone="warn" />
      </div>
      <div className="card scroll">
        <h2>Departments</h2>
        <table>
          <thead><tr><th>Department</th><th>Items</th><th>Qty</th><th>Needs attention</th></tr></thead>
          <tbody>
            {rows.map(({ d, count, qty, alerts }) => (
              <tr key={d.id}>
                <td><Link href={`/dashboard?dept=${d.code}`}>{d.name}</Link></td>
                <td>{count}</td>
                <td>{qty}</td>
                <td>
                  {alerts}
                  <span className="muted"> {ALERT_HINT[profileFor(d.code).key]}</span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}