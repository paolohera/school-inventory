import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { ConfirmButton } from '@/components/confirm-button'
import { createUser, deleteUser, updateUser } from './actions'
import type { Department } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'

export const metadata = { title: 'Users' }

type U = { id: string; email: string | null; full_name: string; role: string; department_id: string | null; active: boolean }

export default async function UsersPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { msg, error } = await searchParams
  const me = await requireAdmin()
  const supabase = await createClient()
  const [{ data: users }, { data: depts }] = await Promise.all([
    supabase.from('profiles').select('id, email, full_name, role, department_id, active').order('role').order('full_name'),
    supabase.from('departments').select('id, name, code, description').order('name'),
  ])
  const departments = (depts ?? []) as Department[]

  const deptSelect = (value: string | null) => (
    <select name="department_id" defaultValue={value ?? ''}>
      <option value="">— none (admins) —</option>
      {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
    </select>
  )

  return (
    <>
      <PageHeader title="Users" description="Create administrators and staff in charge, and assign each staff member to a department." />
      <Flash msg={msg} error={error} />

      <form action={createUser} className="card form">
        <h2 className="wide">Add user</h2>
        <label>Full name<input name="full_name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Temporary password<input name="password" type="text" minLength={8} required /></label>
        <label>Role
          <select name="role" defaultValue="staff">
            <option value="staff">Staff in charge</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <label>Department{deptSelect(null)}</label>
        <div className="wide"><button type="submit">Create user</button></div>
      </form>

      <div className="card scroll">
        <h2>All users</h2>
        <table>
          <thead><tr><th>Name</th><th>Email</th><th>Role</th><th>Department</th><th>Active</th><th>New password</th><th></th></tr></thead>
          <tbody>
            {((users ?? []) as U[]).map((u) => (
              <tr key={u.id}>
                {/* One form per row; the inputs below belong to it via the form attribute. */}
                <td>
                  <form id={`f-${u.id}`} action={updateUser}><input type="hidden" name="id" value={u.id} /></form>
                  <input form={`f-${u.id}`} name="full_name" defaultValue={u.full_name} />
                </td>
                <td>{u.email}{u.id === me.id && <span className="muted"> (you)</span>}</td>
                <td>
                  <select form={`f-${u.id}`} name="role" defaultValue={u.role}>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </td>
                <td>
                  <select form={`f-${u.id}`} name="department_id" defaultValue={u.department_id ?? ''}>
                    <option value="">—</option>
                    {departments.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                  </select>
                </td>
                <td><input form={`f-${u.id}`} type="checkbox" name="active" defaultChecked={u.active} /></td>
                <td><input form={`f-${u.id}`} name="password" type="text" placeholder="leave blank" minLength={8} style={{ width: 120 }} /></td>
                <td>
                  <div className="inline">
                    <button form={`f-${u.id}`} type="submit">Save</button>
                    {u.id !== me.id && (
                      <ConfirmButton form={`f-${u.id}`} className="danger" message={`Delete ${u.email}? This cannot be undone.`} formAction={deleteUser}>
                        Delete
                      </ConfirmButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  )
}