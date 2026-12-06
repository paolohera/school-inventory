'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { createClient } from '@/lib/supabase/server'
import { orNull, str } from '@/lib/utils'

const fail = (msg: string): never => redirect(`/admin/departments?error=${encodeURIComponent(msg)}`)
const ok = (msg: string): never => redirect(`/admin/departments?msg=${encodeURIComponent(msg)}`)

export async function createDepartment(formData: FormData) {
  await requireAdmin()
  const name = str(formData.get('name'))
  const code = str(formData.get('code')).toUpperCase().replace(/\s+/g, '')
  if (!name || !code) fail('Name and code are required.')
  const supabase = await createClient()
  const { error } = await supabase.from('departments').insert({ name, code, description: orNull(formData.get('description')) })
  if (error) fail(error.message)
  revalidatePath('/admin/departments')
  ok('Department created.')
}

export async function updateDepartment(formData: FormData) {
  await requireAdmin()
  const id = str(formData.get('id'))
  const name = str(formData.get('name'))
  const code = str(formData.get('code')).toUpperCase().replace(/\s+/g, '')
  if (!name || !code) fail('Name and code are required.')
  const supabase = await createClient()
  const { error } = await supabase
    .from('departments')
    .update({ name, code, description: orNull(formData.get('description')) })
    .eq('id', id)
  if (error) fail(error.message)
  revalidatePath('/admin/departments')
  ok('Department updated.')
}

export async function deleteDepartment(formData: FormData) {
  await requireAdmin()
  const id = str(formData.get('id'))
  const supabase = await createClient()
  const { error } = await supabase.from('departments').delete().eq('id', id)
  if (error) {
    fail(error.code === '23503'
      ? 'This department still has equipment. Move or delete its items first.'
      : error.message)
  }
  revalidatePath('/admin/departments')
  ok('Department deleted.')
}
