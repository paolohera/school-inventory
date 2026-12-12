import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { ConfirmButton } from '@/components/confirm-button'
import { ChangeConfirmButton } from '@/components/ui/change-confirm-button'
import { PasswordField } from '@/components/ui/password-field'
import { createUser, deleteUser, updateUser } from './actions'
import type { Department } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { ValidatedForm } from '@/components/ui/validated-form'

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

      <ValidatedForm
        action={createUser}
        className="card form"
        id="add-user"
        draftKey="/admin/users/new"
        restoreDraft={!!error}
      >
        <h2 className="wide">Add user</h2>
        <label>Full name<input name="full_name" required /></label>
        <label>Email<input name="email" type="email" required /></label>
        <label>Temporary password<PasswordField name="password" minLength={8} required autoComplete="new-password" /></label>
        <label>Role
          <select name="role" defaultValue="staff">
            <option value="staff">Staff in charge</option>
            <option value="admin">Administrator</option>
          </select>
        </label>
        <label>Department{deptSelect(null)}</label>
        <div className="wide">
          <ConfirmButton
            title="Create this account?"
            message="They can sign in right away with the temporary password you set."
            details={[
              { label: 'Name', value: '{full_name}' },
              { label: 'Email', value: '{email}' },
              { label: 'Role', value: '{role}' },
              { label: 'Department', value: '{department_id}' },
            ]}
            notes={['Administrators can manage everything, including other users.']}
            confirmLabel="Create user"
          >
            Create user
          </ConfirmButton>
        </div>
      </ValidatedForm>

      <div className="card scroll">
        <h2>All users</h2>
        <table>
          <caption className="sr-only">All user accounts</caption>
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
                <td><PasswordField form={`f-${u.id}`} name="password" placeholder="leave blank" minLength={8} autoComplete="new-password" /></td>
                <td>
                  <div className="inline">
                    <ChangeConfirmButton
                      form={`f-${u.id}`}
                      title={`Save changes to ${u.full_name || u.email}?`}
                      sensitive={['role', 'department_id', 'active', 'password']}
                      watch={[
                        { field: 'full_name', label: 'Name', original: u.full_name },
                        { field: 'role', label: 'Role', original: u.role, labels: { staff: 'Staff', admin: 'Administrator' } },
                        { field: 'department_id', label: 'Department', original: u.department_id ?? '' },
                        { field: 'active', label: 'Account', original: u.active ? 'Yes' : 'No', labels: { Yes: 'Active', No: 'Deactivated' } },
                        { field: 'password', label: 'Password', original: '', secret: true },
                      ]}
                      notes={[
                        { field: 'active', equals: 'No', text: 'They will no longer be able to sign in.' },
                        { field: 'role', equals: 'admin', text: 'Administrators can manage everything, including other users.' },
                        { field: 'password', text: 'Their current password stops working immediately.' },
                      ]}
                    >
                      Save
                    </ChangeConfirmButton>
                    {u.id !== me.id && (
                      <ConfirmButton
                        form={`f-${u.id}`}
                        className="danger"
                        tone="danger"
                        title="Delete this account?"
                        message="This permanently removes their login and cannot be undone."
                        details={[
                          { label: 'Name', value: u.full_name || '—' },
                          { label: 'Email', value: u.email ?? '—' },
                          { label: 'Role', value: u.role === 'admin' ? 'Administrator' : 'Staff' },
                        ]}
                        notes={['To keep their history but block access, untick Active and save instead.']}
                        confirmLabel="Delete account"
                        formAction={deleteUser}
                      >
                        Delete
                      </ConfirmButton>
                    )}
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {(users ?? []).length === 0 && (
          <EmptyState
            icon="users"
            title="No users yet"
            hint="Create the first administrator or staff account with the form above."
            action={<a className="btn ghost" href="#add-user">Add user</a>}
          />
        )}
      </div>
    </>
  )
}