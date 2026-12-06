'use server'

import { revalidatePath } from 'next/cache'
import { redirect } from 'next/navigation'
import { requireAdmin } from '@/lib/auth'
import { createAdminClient } from '@/lib/supabase/admin'
import { orNull, str } from '@/lib/utils'

const fail = (msg: string): never => redirect(`/admin/users?error=${encodeURIComponent(msg)}`)
const ok = (msg: string): never => redirect(`/admin/users?msg=${encodeURIComponent(msg)}`)

export async function createUser(formData: FormData) {
  await requireAdmin()
  const email = str(formData.get('email')).toLowerCase()
  const password = str(formData.get('password'))
  const full_name = str(formData.get('full_name'))
  const role = str(formData.get('role')) === 'admin' ? 'admin' : 'staff'
  const department_id = orNull(formData.get('department_id'))

  if (!email || !full_name) fail('Name and email are required.')
  if (password.length < 8) fail('Password must be at least 8 characters.')
  if (role === 'staff' && !department_id) fail('Staff in charge must be assigned to a department.')

  const admin = createAdminClient()
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { full_name },
  })
  if (error || !data.user) fail(error?.message ?? 'Could not create user.')

  // The profile row is created by a database trigger; set role and department on it.
  const { error: pErr } = await admin
    .from('profiles')
    .update({ role, department_id: role === 'admin' ? null : department_id, full_name })
    .eq('id', data!.user!.id)
  if (pErr) fail(pErr.message)

  revalidatePath('/admin/users')
  ok(`Created ${email}.`)
}

export async function updateUser(formData: FormData) {
  const me = await requireAdmin()
  const id = str(formData.get('id'))
  const role = str(formData.get('role')) === 'admin' ? 'admin' : 'staff'
  const department_id = orNull(formData.get('department_id'))
  const active = formData.get('active') === 'on'
  const full_name = str(formData.get('full_name'))
  const password = str(formData.get('password'))

  if (id === me.id && (role !== 'admin' || !active)) fail('You cannot demote or deactivate your own account.')
  if (role === 'staff' && !department_id) fail('Staff in charge must be assigned to a department.')
  if (password && password.length < 8) fail('New password must be at least 8 characters.')

  const admin = createAdminClient()
  const { error } = await admin
    .from('profiles')
    .update({ role, active, full_name, department_id: role === 'admin' ? null : department_id })
    .eq('id', id)
  if (error) fail(error.message)

  if (password) {
    const { error: pwErr } = await admin.auth.admin.updateUserById(id, { password })
    if (pwErr) fail(pwErr.message)
  }
  revalidatePath('/admin/users')
  ok('User updated.')
}

export async function deleteUser(formData: FormData) {
  const me = await requireAdmin()
  const id = str(formData.get('id'))
  if (id === me.id) fail('You cannot delete your own account.')
  const { error } = await createAdminClient().auth.admin.deleteUser(id)
  if (error) fail(error.message)
  revalidatePath('/admin/users')
  ok('User deleted.')
}
