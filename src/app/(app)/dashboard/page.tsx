import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileFor } from '@/lib/department-profiles'
import { DepartmentView, Overview } from './views'
import type { Department, Equipment, OpenLoan } from '@/lib/types'

export const metadata = { title: 'Dashboard' }

type Log = { id: number; equipment_name: string | null; user_name: string | null; action: string; created_at: string }

export default async function Dashboard({ searchParams }: { searchParams: Promise<{ dept?: string }> }) {
  const sp = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'

  const { data: deptRows } = await supabase.from('departments').select('id, name, code, description').order('name')
  const departments = (deptRows ?? []) as Department[]
  // Staff always see their own department; admins pick one (or the overview).
  const selected = isAdmin
    ? (departments.find((d) => d.code === sp.dept) ?? null)
    : (departments.find((d) => d.id === profile.department_id) ?? null)

  // RLS already limits staff to their own department.
  let itemsQuery = supabase.from('equipment').select('*').eq('archived', false).limit(5000)
  let logsQuery = supabase
    .from('activity_log')
    .select('id, equipment_name, user_name, action, created_at')
    .order('created_at', { ascending: false })
    .limit(8)
  if (selected) {
    itemsQuery = itemsQuery.eq('department_id', selected.id)
    logsQuery = logsQuery.eq('department_id', selected.id)
  }
  const [items, logs] = await Promise.all([itemsQuery, logsQuery])
  const equipment = (items.data ?? []) as Equipment[]

  // Open loans, for the departments that lend tools or devices.
  let loans: OpenLoan[] = []
  if (selected && profileFor(selected.code).features.loans) {
    const { data } = await supabase
      .from('loans')
      .select('id, borrower, quantity, due_date, borrowed_at, equipment:equipment(name)')
      .eq('department_id', selected.id)
      .is('returned_at', null)
      .order('borrowed_at', { ascending: false })
      .limit(500)
    loans = (data ?? []) as unknown as OpenLoan[]
  }
  const activity = (logs.data ?? []) as Log[]

  return (
    <>
      <h1>Dashboard</h1>
      <p className="sub">{selected ? selected.name : isAdmin ? 'All departments' : 'No department assigned yet'}</p>

      {isAdmin && (
        <div className="row">
          <Link className={`btn${selected ? ' ghost' : ''}`} href="/dashboard">All</Link>
          {departments.map((d) => (
            <Link key={d.id} className={`btn${selected?.id === d.id ? '' : ' ghost'}`} href={`/dashboard?dept=${d.code}`}>{d.name}</Link>
          ))}
        </div>
      )}

      {selected ? (
        <DepartmentView dept={selected} items={equipment} loans={loans} />
      ) : isAdmin ? (
        <Overview departments={departments} items={equipment} />
      ) : (
        <p className="flash err">Your account has no department yet. Ask the administrator to assign one.</p>
      )}

      <div className="card">
        <h2>Recent activity</h2>
        {activity.length === 0 && <p className="muted">Nothing yet.</p>}
        <table>
          <tbody>
            {activity.map((a) => (
              <tr key={a.id}>
                <td>
                  <strong>{a.user_name || 'Someone'}</strong> {a.action} {a.equipment_name}
                  <div className="muted">{new Date(a.created_at).toLocaleString('en-PH')}</div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}