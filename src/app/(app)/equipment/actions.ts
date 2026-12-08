'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin, requireProfile } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { profileFor } from '@/lib/department-profiles'
import { normalizeUnit, str } from '@/lib/utils'

export async function saveEquipment(formData: FormData) {
  const profile = await requireProfile()
  const id = str(formData.get('id'))

  // Staff can only work inside their own department; admins pick one.
  const departmentId = profile.role === 'admin' ? str(formData.get('department_id')) : profile.department_id
  const back = id ? `/equipment/${id}` : `/equipment/new?dept=${departmentId ?? ''}`
  const fail = (msg: string): never => redirect(`${back}${back.includes('?') ? '&' : '?'}error=${encodeURIComponent(msg)}`)
  if (!departmentId) fail('Choose a department.')

  const supabase = await createClient()
  const { data: dept } = await supabase.from('departments').select('code').eq('id', departmentId).single()
  const view = profileFor(dept?.code)

  // Each department has its own set of fields (see department-profiles.tsx).
  const row: Record<string, unknown> = { department_id: departmentId }
  const attrs: Record<string, string> = {}
  for (const f of view.fields) {
    const raw = str(formData.get(f.name))
    if (f.store === 'attr') {
      if (raw) attrs[f.name] = raw
    } else if (f.type === 'number') {
      row[f.name] = raw === '' ? null : Math.max(0, Math.floor(Number(raw) || 0))
    } else {
      row[f.name] = raw || null
    }
  }
  row.attributes = attrs
  if (!row.name) fail('Item name is required.')
  if (row.quantity == null) row.quantity = 0
  row.unit = normalizeUnit(row.unit as string | null) || 'PCS'
  if ('status' in row && !row.status) row.status = 'serviceable'

  const { error } = id
    ? await supabase.from('equipment').update(row).eq('id', id)
    : await supabase.from('equipment').insert({ ...row, created_by: profile.id })
  if (error) fail(error.message)

  revalidatePath('/equipment')
  revalidatePath('/dashboard')
  redirect(`/equipment?msg=${encodeURIComponent(id ? 'Item updated.' : 'Item added.')}`)
}

export async function setArchived(formData: FormData) {
  await requireProfile()
  const id = str(formData.get('id'))
  const archived = str(formData.get('archived')) === 'true'
  const supabase = await createClient()
  const { error } = await supabase.from('equipment').update({ archived }).eq('id', id)
  if (error) redirect(`/equipment/${id}?error=${encodeURIComponent(error.message)}`)
  revalidatePath('/equipment')
  revalidatePath('/dashboard')
  redirect(`/equipment?msg=${encodeURIComponent(archived ? 'Item archived.' : 'Item restored.')}`)
}

export async function deleteEquipment(formData: FormData) {
  await requireAdmin()
  const id = str(formData.get('id'))
  const supabase = await createClient()
  const { error } = await supabase.from('equipment').delete().eq('id', id)
  if (error) redirect(`/equipment/${id}?error=${encodeURIComponent(error.message)}`)
  revalidatePath('/equipment')
  revalidatePath('/dashboard')
  redirect(`/equipment?msg=${encodeURIComponent('Item deleted.')}`)
}