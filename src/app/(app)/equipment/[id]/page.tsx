import { notFound } from 'next/navigation'
import { requireAdmin, requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { Flash } from '@/components/flash'
import { ConfirmButton } from '@/components/confirm-button'
import { EquipmentForm } from '../equipment-form'
import { deleteEquipment, setArchived } from '../actions'
import type { Department, Equipment } from '@/lib/types'
import { PageHeader } from '@/components/ui/page-header'

export const metadata = { title: 'Edit equipment' }

export default async function EditEquipment({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const [{ id }, { error }] = await Promise.all([params, searchParams])
  const profile = await requireProfile()
  const supabase = await createClient()

  // RLS hides items from other departments, so staff get a 404 for them.
  const { data: item } = await supabase.from('equipment').select('*').eq('id', id).maybeSingle()
  if (!item) notFound()
  const equipment = item as Equipment
  const { data: dept } = await supabase.from('departments').select('id, name, code, description').eq('id', equipment.department_id).single()
  if (!dept) notFound()

  return (
    <>
      <PageHeader title={equipment.name} description={equipment.archived ? 'This item is archived.' : 'Edit item details'} />
      <Flash error={error} />
      <EquipmentForm department={dept as Department} equipment={equipment} />

      <div className="card inline">
        <form action={setArchived}>
          <input type="hidden" name="id" value={equipment.id} />
          <input type="hidden" name="archived" value={String(!equipment.archived)} />
          <button type="submit" className="ghost">{equipment.archived ? 'Restore item' : 'Archive item'}</button>
        </form>
        {profile.role === 'admin' && (
          <form action={deleteEquipment}>
            <input type="hidden" name="id" value={equipment.id} />
            <ConfirmButton className="danger" message="Permanently delete this item? This cannot be undone.">
              Delete permanently
            </ConfirmButton>
          </form>
        )}
      </div>
    </>
  )
}