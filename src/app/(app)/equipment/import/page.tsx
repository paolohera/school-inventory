import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { ImportForm } from './import-form'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

export const metadata = { title: 'Import items' }

export default async function ImportPage({ searchParams }: { searchParams: Promise<{ dept?: string }> }) {
  const { dept } = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'

  if (!isAdmin && !profile.department_id) {
    return (
      <>
        <PageHeader title="Import items" />
        <p className="flash err">Your account has no department yet. Ask the administrator to assign one.</p>
      </>
    )
  }

  const { data } = await supabase.from('departments').select('id, name').order('name')
  const departments = (data ?? []) as { id: string; name: string }[]
  const defaultDept = isAdmin ? (departments.find((d) => d.id === dept)?.id ?? departments[0]?.id ?? '') : profile.department_id!

  if (isAdmin && departments.length === 0) {
    return (
      <>
        <PageHeader title="Import items" />
        <div className="card">
          <EmptyState
            icon="building"
            title="No departments yet"
            hint="Create a department before importing equipment."
            action={<a className="btn" href="/admin/departments">Add a department</a>}
          />
        </div>
      </>
    )
  }

  return (
    <>
      <PageHeader
        title="Import items"
        description={`Upload an Excel (.xlsx) or CSV file. You will see a preview before anything is saved.${!isAdmin ? ` Items are added to ${profile.department?.name}.` : ''}`}
      />
      <div className="card">
        <ol style={{ margin: 0, paddingLeft: 18 }}>
          <li>Download the template for the department (or use your own sheet: matching column names are recognised automatically).</li>
          <li>One row per item. Dates can be 2026-12-31 or normal Excel dates. Leave unknown cells blank.</li>
          <li>Choose the file, click <strong>Preview</strong>, check the result, then click <strong>Import</strong>.</li>
        </ol>
      </div>
      <ImportForm isAdmin={isAdmin} departments={departments} defaultDept={defaultDept} />
    </>
  )
}