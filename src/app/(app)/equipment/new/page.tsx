import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { profileFor } from '@/lib/department-profiles'
import { EquipmentForm } from '../equipment-form'
import type { Department } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'
import { EmptyState } from '@/components/ui/empty-state'

export const metadata = { title: 'Add item' }

export default async function NewEquipment({ searchParams }: { searchParams: Promise<{ error?: string; dept?: string }> }) {
  const { error, dept } = await searchParams
  const profile = await requireProfile()
  const supabase = await createClient()
  const isAdmin = profile.role === 'admin'

  const { data } = await supabase.from('departments').select('id, name, code, description').order('name')
  const departments = (data ?? []) as Department[]
  const department = departments.find((d) => d.id === (isAdmin ? dept : profile.department_id)) ?? null

  if (!department) {
    return (
      <>
        <PageHeader title="Add item" description={isAdmin ? 'Which department is this item for?' : undefined} />
        {isAdmin ? (
          departments.length === 0 ? (
            <div className="card">
              <EmptyState
                icon="building"
                title="No departments yet"
                hint="Create a department before adding equipment."
                action={<Link className="btn" href="/admin/departments">Add a department</Link>}
              />
            </div>
          ) : (
            <div className="row">
              {departments.map((d) => (
                <Link key={d.id} className="btn" href={`/equipment/new?dept=${d.id}`}>{d.name}</Link>
              ))}
            </div>
          )
        ) : (
          <p className="flash err">Your account has no department yet. Ask the administrator to assign one.</p>
        )}
      </>
    )
  }

  return (
    <>
      <PageHeader title={`Add ${profileFor(department.code).itemWord}`} description={department.name} />
      <Flash error={error} />
      <EquipmentForm department={department} draftKey={`/equipment/new/${department.id}`} restoreDraft={!!error} />
    </>
  )
}