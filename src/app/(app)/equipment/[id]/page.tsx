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
      <EquipmentForm
        department={dept as Department}
        equipment={equipment}
        draftKey={`/equipment/${equipment.id}/edit`}
        restoreDraft={!!error}
      />

      <div className="card inline">
        <form action={setArchived}>
          <input type="hidden" name="id" value={equipment.id} />
          <input type="hidden" name="archived" value={String(!equipment.archived)} />
          <ConfirmButton
            className="ghost"
            title={equipment.archived ? 'Restore this item?' : 'Archive this item?'}
            message={
              equipment.archived
                ? 'It will show up again in lists, dashboards and borrowing.'
                : 'It will be hidden from lists, dashboards and borrowing. You can bring it back later with the Archived filter.'
            }
            details={[
              { label: 'Item', value: equipment.name },
              { label: 'Quantity', value: `${equipment.quantity} ${equipment.unit}` },
            ]}
            confirmLabel={equipment.archived ? 'Restore item' : 'Archive item'}
          >
            {equipment.archived ? 'Restore item' : 'Archive item'}
          </ConfirmButton>
        </form>
        {profile.role === 'admin' && (
          <form action={deleteEquipment}>
            <input type="hidden" name="id" value={equipment.id} />
            <ConfirmButton
              className="danger"
              tone="danger"
              title="Permanently delete this item?"
              message="This cannot be undone."
              details={[
                { label: 'Item', value: equipment.name },
                { label: 'Quantity', value: `${equipment.quantity} ${equipment.unit}` },
              ]}
              notes={['Items with borrowing or stock history cannot be deleted. Archive them instead to keep the records.']}
              confirmLabel="Delete permanently"
            >
              Delete permanently
            </ConfirmButton>
          </form>
        )}
      </div>
    </>
  )
}