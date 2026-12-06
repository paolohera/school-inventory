import Link from 'next/link'
import { requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { profileFor } from '@/lib/department-profiles'
import { EquipmentForm } from '../equipment-form'
import type { Department } from '@/lib/types'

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
        <h1>Add item</h1>
        {isAdmin ? (
          <>
            <p className="sub">Which department is this item for?</p>
            <div className="row">
              {departments.map((d) => (
                <Link key={d.id} className="btn" href={`/equipment/new?dept=${d.id}`}>{d.name}</Link>
              ))}
            </div>
          </>
        ) : (
          <p className="flash err">Your account has no department yet. Ask the administrator to assign one.</p>
        )}
      </>
    )
  }

  return (
    <>
      <h1>Add {profileFor(department.code).itemWord}</h1>
      <p className="sub">{department.name}</p>
      <Flash error={error} />
      <EquipmentForm department={department} />
    </>
  )
}