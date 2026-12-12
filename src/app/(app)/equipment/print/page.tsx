import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { PrintButton } from '@/components/print-button'
import { statusLabel } from '@/lib/constants'
import { profileFor } from '@/lib/department-profiles'
import type { Department, Equipment } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

export const metadata = { title: 'Print inventory form' }

type SP = {
  dept?: string; school?: string; campus?: string; date?: string; head?: string; building?: string; room?: string
  officer?: string; prepared?: string; preparedTitle?: string; noted?: string; notedTitle?: string; category?: string
}

const SCHOOL = 'FLIGHT DYNAMICS SCHOOL OF AERONAUTICS'
const mdy = (d: string | null) => (d ? `${d.slice(5, 7)}/${d.slice(8, 10)}/${d.slice(0, 4)}` : '')
const headerDate = (iso: string) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: '2-digit' }).replace(/ /g, '-')
// Your forms write "1 PC" but "2 PCS".
const unitLabel = (unit: string, qty: number) => (/^pcs?$/i.test(unit) ? (qty === 1 ? 'PC' : 'PCS') : unit)

export default async function PrintPage({ searchParams }: { searchParams: Promise<SP> }) {
  const sp = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'

  const { data: deptRows } = await supabase.from('departments').select('id, name, code, description').order('name')
  const departments = (deptRows ?? []) as Department[]
  const dept = departments.find((d) => d.id === (isAdmin ? sp.dept : profile.department_id)) ?? null

  if (!dept) {
    return (
      <>
        <PageHeader title="Print inventory form" description={isAdmin ? "Which department's inventory sheet?" : undefined} />
        {isAdmin ? (
          departments.length === 0 ? (
            <div className="card">
              <EmptyState
                icon="building"
                title="No departments yet"
                hint="Create a department before printing an inventory sheet."
                action={<Link className="btn" href="/admin/departments">Add a department</Link>}
              />
            </div>
          ) : (
            <div className="row">
              {departments.map((d) => <Link key={d.id} className="btn" href={`/equipment/print?dept=${d.id}`}>{d.name}</Link>)}
            </div>
          )
        ) : (
          <p className="flash err">Your account has no department yet. Ask the administrator to assign one.</p>
        )}
      </>
    )
  }

  const view = profileFor(dept.code)
  const { data } = await supabase.from('equipment').select('*').eq('department_id', dept.id).eq('archived', false).limit(5000)
  const all = (data ?? []) as Equipment[]
  const categories = [...new Set(all.map((i) => i.category).filter(Boolean) as string[])].sort()
  const buildings = [...new Set(all.map((i) => i.building).filter(Boolean) as string[])]

  const items = all
    .filter((i) => !sp.category || i.category === sp.category)
    .sort((a, b) => a.name.localeCompare(b.name) || (a.description ?? '').localeCompare(b.description ?? ''))
  const totalQty = items.reduce((n, i) => n + i.quantity, 0)

  // Sensible defaults the user can overwrite in the settings box.
  let preparedDefault = profile.role === 'staff' ? profile.full_name : ''
  if (isAdmin) {
    const { data: staff } = await supabase.from('profiles').select('full_name').eq('department_id', dept.id).eq('role', 'staff').eq('active', true).limit(1)
    preparedDefault = staff?.[0]?.full_name ?? ''
  }
  const today = new Date().toLocaleDateString('en-CA')
  const f = {
    school: sp.school ?? SCHOOL,
    campus: sp.campus ?? '',
    date: sp.date || today,
    head: sp.head ?? '',
    building: sp.building ?? (buildings.length === 1 ? buildings[0] : ''),
    room: sp.room ?? '',
    officer: sp.officer ?? '',
    prepared: sp.prepared ?? preparedDefault,
    preparedTitle: sp.preparedTitle ?? 'STAFF IN CHARGE',
    noted: sp.noted ?? '',
    notedTitle: sp.notedTitle ?? 'DEPARTMENT HEAD',
  }

  const clinic = view.key === 'clinic'
  const heads = clinic
    ? ['No.', 'Qty.', 'Unit', 'Name of Item', 'Generic name / Brand / Strength', 'Batch / Lot No.', 'Expiry Date', 'Remarks']
    : ['Asset No.', 'Qty.', 'Unit', 'Name of Item', 'Brand/Model/Description', 'Serial No.', 'Date Acquired', 'Remarks']
  const remarks = (i: Equipment) => i.remarks?.trim() || (clinic ? '' : statusLabel(i.status).toUpperCase())

  return (
    <>
      <div className="no-print">
        <PageHeader
          title="Print inventory form"
          description={`${dept.name} · ${items.length} items. Fill in the boxes, then print (choose "Save as PDF" to keep a copy).`}
          actions={<PrintButton label="Print form" />}
        />
        {items.length === 0 && (
          <div className="card">
            <EmptyState
              icon="printer"
              title="No items to print"
              hint={sp.category ? 'No items match this category. Choose another category or add items first.' : 'Add items to this department to produce an inventory sheet.'}
              action={
                sp.category
                  ? <Link className="btn ghost" href={`/equipment/print?dept=${dept.id}`}>Clear category</Link>
                  : <Link className="btn" href={`/equipment/new?dept=${dept.id}`}>Add item</Link>
              }
            />
          </div>
        )}
        <form method="get" className="card form">
          {isAdmin && <input type="hidden" name="dept" value={dept.id} />}
          <label>School name<input name="school" defaultValue={f.school} /></label>
          <label>Inventory date<input name="date" type="date" defaultValue={f.date} /></label>
          <label>Campus
            <select name="campus" defaultValue={f.campus}>
              <option value="">— none —</option><option>Lapulapu City</option><option>Pampanga</option>
            </select>
          </label>
          <label>Department head<input name="head" defaultValue={f.head} /></label>
          <label>Building name<input name="building" defaultValue={f.building} /></label>
          <label>Room no.<input name="room" defaultValue={f.room} /></label>
          <label>Accountable officer<input name="officer" defaultValue={f.officer} /></label>
          <label>Section / category (optional)
            <select name="category" defaultValue={sp.category ?? ''}>
              <option value="">All items</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <label>Prepared by<input name="prepared" defaultValue={f.prepared} /></label>
          <label>Prepared by (title)<input name="preparedTitle" defaultValue={f.preparedTitle} /></label>
          <label>Noted by<input name="noted" defaultValue={f.noted} /></label>
          <label>Noted by (title)<input name="notedTitle" defaultValue={f.notedTitle} /></label>
          <div className="wide"><button type="submit" className="ghost">Update preview</button></div>
        </form>
      </div>

      <div className="sheet">
        <div className="formno">Asset Inventory Form - 01</div>
        <div className="title">
          <div className="logo" />
          <h2>{f.school}</h2>
          <div>{f.campus || 'Cebu City'}</div>
          <strong>Inventory Sheet for Office Equipments, Furniture, Fixtures &amp; Other Assets (Per Department/Section)</strong>
          <div><strong>(Alphabetical)</strong></div>
        </div>

        <table className="meta">
          <tbody>
            <tr><td>Department</td><td>: <u>{dept.name}</u></td>
                <td>Campus: <span className="chk">{f.campus === 'Lapulapu City' ? 'x' : ''}</span> Lapulapu City <span className="chk">{f.campus === 'Pampanga' ? 'x' : ''}</span> Pampanga</td></tr>
            <tr><td>Dept. Head</td><td>: <u>{f.head}</u></td><td>Inventory Date: <u>{headerDate(f.date)}</u></td></tr>
            <tr><td>Building Name</td><td>: <u>{f.building}</u></td><td></td></tr>
            <tr><td>Room No.</td><td>: <u>{f.room}</u></td><td></td></tr>
            <tr><td>Accountable Officer</td><td>: <u>{f.officer}</u></td><td></td></tr>
          </tbody>
        </table>

        <table className="items">
          <thead>
            <tr>{heads.map((h, i) => <th key={h} colSpan={i === 1 ? 1 : 1}>{h}</th>)}</tr>
          </thead>
          <tbody>
            {items.map((it, i) => (
              <tr key={it.id}>
                <td>{clinic ? i + 1 : it.asset_no}</td>
                <td>{it.quantity}</td>
                <td>{unitLabel(it.unit, it.quantity)}</td>
                <td>{it.name}</td>
                <td>{it.description}</td>
                <td>{clinic ? it.attributes?.batch_no : it.serial_no}</td>
                <td>{mdy(clinic ? it.expiry_date : it.date_acquired)}</td>
                <td>{remarks(it)}</td>
              </tr>
            ))}
            {items.length === 0 && <tr><td colSpan={8}>No items.</td></tr>}
            <tr className="total">
              <td colSpan={3}><strong>TOTAL</strong></td>
              <td colSpan={5} style={{ textAlign: 'left' }}>{items.length} line items · {totalQty} units</td>
            </tr>
          </tbody>
        </table>

        <div className="sign">
          <div>
            <div>PREPARED BY:</div>
            <div className="who"><strong>{f.prepared.toUpperCase()}</strong></div>
            <div>{f.preparedTitle}</div>
          </div>
          <div>
            <div>NOTED BY:</div>
            <div className="who"><strong>{f.noted.toUpperCase()}</strong></div>
            <div>{f.notedTitle}</div>
          </div>
        </div>
      </div>
    </>
  )
}