import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { ConfirmButton } from '@/components/confirm-button'
import { ChangeConfirmButton } from '@/components/ui/change-confirm-button'
import { SubmitButton } from '@/components/ui/submit-button'
import { createDepartment, deleteDepartment, updateDepartment } from './actions'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'
import { ValidatedForm } from '@/components/ui/validated-form'

export const metadata = { title: 'Departments' }

type D = { id: string; name: string; code: string; description: string | null; equipment: { count: number }[] }

export default async function DepartmentsPage({ searchParams }: { searchParams: Promise<{ msg?: string; error?: string }> }) {
  const { msg, error } = await searchParams
  await requireAdmin()
  const supabase = await createClient()
  const { data } = await supabase.from('departments').select('id, name, code, description, equipment(count)').order('name')

  return (
    <>
      <PageHeader title="Departments" description="Each staff member in charge only sees and manages the equipment of their own department." />
      <Flash msg={msg} error={error} />

      <ValidatedForm
        action={createDepartment}
        className="card form"
        id="add-department"
        draftKey="/admin/departments/new"
        restoreDraft={!!error}
      >
        <h2 className="wide">Add department</h2>
        <label>Name<input name="name" required /></label>
        <label>Code<input name="code" placeholder="e.g. LIBRARY" required /></label>
        <label className="wide">Description<input name="description" /></label>
        <div className="wide"><SubmitButton pendingText="Creating…">Create department</SubmitButton></div>
      </ValidatedForm>

      <div className="card scroll">
        <h2>All departments</h2>
        <table>
          <caption className="sr-only">All departments</caption>
          <thead><tr><th>Name</th><th>Code</th><th>Description</th><th>Items</th><th></th></tr></thead>
          <tbody>
            {((data ?? []) as unknown as D[]).map((d) => (
              <tr key={d.id}>
                <td>
                  <form id={`d-${d.id}`} action={updateDepartment}><input type="hidden" name="id" value={d.id} /></form>
                  <input form={`d-${d.id}`} name="name" defaultValue={d.name} />
                </td>
                <td><input form={`d-${d.id}`} name="code" defaultValue={d.code} style={{ width: 110 }} /></td>
                <td><input form={`d-${d.id}`} name="description" defaultValue={d.description ?? ''} style={{ width: '100%' }} /></td>
                <td>{d.equipment?.[0]?.count ?? 0}</td>
                <td>
                  <div className="inline">
                    <ChangeConfirmButton
                      form={`d-${d.id}`}
                      title={`Save changes to ${d.name}?`}
                      sensitive={['code']}
                      watch={[
                        { field: 'name', label: 'Name', original: d.name },
                        { field: 'code', label: 'Code', original: d.code },
                        { field: 'description', label: 'Description', original: d.description ?? '' },
                      ]}
                      notes={[{ field: 'code', text: 'The code decides this department’s dashboard and item forms (AIRCRAFT, CLINIC, COMPLAB). Changing it can switch it to a different layout.' }]}
                    >
                      Save
                    </ChangeConfirmButton>
                    <ConfirmButton
                      form={`d-${d.id}`}
                      className="danger"
                      tone="danger"
                      title="Delete this department?"
                      message="This cannot be undone."
                      details={[
                        { label: 'Department', value: d.name },
                        { label: 'Items', value: String(d.equipment?.[0]?.count ?? 0) },
                      ]}
                      notes={['A department that still has items cannot be deleted.']}
                      confirmLabel="Delete department"
                      formAction={deleteDepartment}
                    >
                      Delete
                    </ConfirmButton>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {((data ?? []) as unknown as D[]).length === 0 && (
          <EmptyState
            icon="building"
            title="No departments yet"
            hint="Create the first department with the form above before adding equipment."
            action={<a className="btn ghost" href="#add-department">Add department</a>}
          />
        )}
      </div>
    </>
  )
}